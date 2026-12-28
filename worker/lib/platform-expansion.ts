import { questionTopicVideos } from './question-topic-videos';
import { isLearnerRole, publishedForLearnersSql } from './exam-schedule';
import {BANDS,BAND_SQL,bandShortage,bandTargets,parseDifficultyMix,MAX_OUTCOMES,joinSteps,narrowingMessage,outcomeWhere,parseAcademicYear,parseOutcomeCodes,selectionSteps,type SelectionInput} from './studio-selection';
import {examOutcomePayloadSql} from './exam-outcome-history';
import {loadScreening} from './question-screening';
import type { AuthUser, Env } from '../types';
import { all, audit, badRequest, forbidden, json, notFound, one, uuid, sanitizeAuditDetails } from './db';
import { legacyDifficulty, normalizeDifficultyLevel } from './question-bank';
import { hydrateQuestionMedia } from './question-content';
import { normalizeQuestionOrigin,isAiQuestionOrigin,validMultipleChoiceQuestion } from './question-review';
import { recordAssessmentRun } from './assessment-ledger';
import { counselorCanAccess } from './guidance-assessments';
import { submitHomeworkAnswers } from './homework';
import { decideBooklet, decideReplace, evaluateSheet } from './studio-optical-submit';
import { bookletOrder, bookletUsable, checkGroupIntegrity, stemGroupsInstalled, USABLE_BOOKLETS, type OrderedQuestion } from './studio-booklets';
import { layoutStudioBooklet, renderStudioAnswerKey, renderStudioPdf, STUDIO_OPTICAL_CAPACITY, StudioPrintError, type StudioBranding } from './studio-pdf';
import { documentLayoutSettings, studioPrintCheck, studioRevision } from './studio-print-check';
import { normalizeLayoutSettings } from './print-layout';
import { nextSnapshotVersion, reportSnapshotStatements } from './report-snapshot';
import { withExamOperationLock, listExamOperationLocks, recoverExamOperationLock } from './exam-operation-lock';
import { examCorrectionOpen } from './exam-publication-guard';

const NEXT_FEATURES = new Set([
  'LEARNING_GRAPH','QUESTION_BANK','RECOVERY','RBA','MEMBERSHIP','LIVE','STUDIO','PHYSICAL_BRIDGE','GAMES','CAMPUS','ENTERPRISE','PUBLISHER','ADMISSIONS','GUIDANCE_TESTS','BOARD','MOBILE_API','VIDEO_LIBRARY',
]);

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value) return fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

async function requestBody(request: Request): Promise<any> {
  return request.json().catch(() => ({}));
}

function safeFileName(value: string) {
  return value.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/-+/g, '-').slice(0, 120) || 'question-media';
}

function normalizeQuestionOptions(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((option: any, index) => {
    const label = String(option?.label || option?.letter || String.fromCharCode(65 + index)).trim().toUpperCase();
    const text = typeof option === 'string' ? option.trim() : String(option?.text ?? option?.content ?? '').trim();
    return { label, text };
  }).filter(option => option.label && option.text);
}

function normalizeContentMode(value: unknown) {
  const mode = String(value || 'TEXT').trim().toUpperCase();
  return ['TEXT', 'IMAGE', 'MIXED'].includes(mode) ? mode : null;
}

async function teacherHasSubject(env: Env, user: AuthUser, subjectId: string | null | undefined) {
  if (user.role !== 'TEACHER') return true;
  if (!user.institution_id || !subjectId) return false;
  const row = await one<any>(env.DB.prepare(`SELECT 1 ok FROM teacher_assignments
    WHERE user_id=? AND institution_id=? AND active=1 AND assignment_type='SUBJECT' AND subject_id=? LIMIT 1`)
    .bind(user.id, user.institution_id, subjectId));
  return !!row;
}

function mediaInputList(body: any) {
  return Array.isArray(body.assets) ? body.assets.filter((asset: any) => asset && typeof asset === 'object') : [];
}

function optionalProbability(value: unknown) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 1 ? parsed : undefined;
}

async function questionAsset(request: Request, env: Env, user: AuthUser, questionId: string, assetId: string): Promise<Response> {
  const row = await one<any>(env.DB.prepare(`SELECT a.*,q.review_status,q.copyright_status,q.owner_type,q.owner_id
    FROM question_assets a JOIN question_bank q ON q.id=a.question_id
    WHERE a.id=? AND a.question_id=?`).bind(assetId,questionId));
  if(!row || !row.r2_key) return notFound('Soru medyası bulunamadı.');
  // A079: a school's own question media stays inside that school; learners see only approved media of approved
  // questions (never a draft); a personal question stays with its owner; platform media needs unrestricted rights.
  const learner=user.role==='STUDENT'||user.role==='PARENT';
  const sameSchool=Boolean(user.institution_id)&&row.owner_type==='INSTITUTION'&&row.owner_id===user.institution_id;
  const published=row.review_status==='APPROVED'&&Number(row.approved)===1;
  const allowed = user.role==='SUPER_ADMIN'||(sameSchool&&!learner)||
    (published&&(row.owner_type==='INSTITUTION'?sameSchool:row.owner_type==='USER'?row.owner_id===user.id:row.copyright_status!=='RESTRICTED'));
  if(!allowed)return forbidden();
  const object=await env.FILES.get(row.r2_key);if(!object)return notFound('Soru medyası depolamada bulunamadı.');
  const headers=new Headers({'content-type':object.httpMetadata?.contentType||row.mime_type||'application/octet-stream','cache-control':row.review_status==='APPROVED'?'private, max-age=3600':'private, no-store','x-content-type-options':'nosniff'});
  return new Response(object.body,{headers});
}

function userInstitution(user: AuthUser, requested?: string | null): string | null {
  if (user.role === 'SUPER_ADMIN') return requested || user.institution_id || null;
  return user.institution_id;
}

async function featureEnabled(env: Env, user: AuthUser, key: string): Promise<boolean> {
  if (user.role === 'SUPER_ADMIN') return true;
  if (!NEXT_FEATURES.has(key)) return true;
  if (!user.institution_id) return false;
  const row = await one<any>(env.DB.prepare(`SELECT COALESCE(o.enabled,f.enabled_default) enabled
    FROM platform_features f LEFT JOIN institution_feature_overrides o
      ON o.feature_key=f.feature_key AND o.institution_id=? WHERE f.feature_key=?`).bind(user.institution_id,key));
  return Number(row?.enabled || 0) === 1;
}

async function requireFeature(env: Env, user: AuthUser, key: string): Promise<Response | null> {
  return await featureEnabled(env,user,key) ? null : json({ok:false,error:{code:'FEATURE_DISABLED',message:'Bu özellik kurumunuz için henüz etkin değil.',feature:key}},403);
}

async function canManageInstitution(env: Env, user: AuthUser, institutionId: string): Promise<boolean> {
  if (user.role === 'SUPER_ADMIN') return true;
  return user.role === 'INSTITUTION_MANAGER' && user.institution_id === institutionId;
}

async function canManageNetwork(env: Env, user: AuthUser, networkId: string): Promise<boolean> {
  return (await networkAccess(env, user, networkId)) === 'ADMIN';
}
/** A044: upper management of a chain = an institution manager of a member institution holding an active network role. */
async function networkAccess(env: Env, user: AuthUser, networkId: string): Promise<'ADMIN'|'VIEWER'|null> {
  if (user.role === 'SUPER_ADMIN') return 'ADMIN';
  if (user.role !== 'INSTITUTION_MANAGER' || !user.institution_id) return null;
  const row = await one<any>(env.DB.prepare(`SELECT r.role FROM network_user_roles r JOIN institution_networks n ON n.id=r.network_id AND n.active=1
    WHERE r.network_id=? AND r.user_id=? AND r.active=1 AND (n.headquarters_institution_id=? OR EXISTS(SELECT 1 FROM institution_network_members m WHERE m.network_id=r.network_id AND m.institution_id=? AND m.active=1))`).bind(networkId,user.id,user.institution_id,user.institution_id));
  return row?.role==='NETWORK_ADMIN'?'ADMIN':row?.role==='NETWORK_VIEWER'?'VIEWER':null;
}

async function scopedStudentId(env: Env, user: AuthUser, requested?: string | null): Promise<string | null> {
  if (user.role === 'STUDENT') return user.student_id;
  if (user.role === 'PARENT') {
    if (!requested) return null;
    const row = await one<any>(env.DB.prepare(`SELECT 1 ok FROM parent_student_links WHERE parent_user_id=? AND student_id=? AND active=1`).bind(user.id,requested));
    return row ? requested : null;
  }
  if (!requested) return null;
  if (user.role === 'SUPER_ADMIN') return requested;
  if (!user.institution_id) return null;
  const row = user.role === 'TEACHER' || user.role === 'GUIDANCE_TEACHER'
    ? await one<any>(env.DB.prepare(`SELECT 1 ok FROM student_enrollments e WHERE e.student_id=? AND e.institution_id=? AND e.status='ACTIVE'
        AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.user_id=? AND ta.institution_id=? AND ta.active=1
          AND (ta.class_id IS NULL OR ta.class_id=e.class_id)) ORDER BY e.created_at DESC LIMIT 1`).bind(requested,user.institution_id,user.id,user.institution_id))
    : await one<any>(env.DB.prepare(`SELECT 1 ok FROM student_enrollments WHERE student_id=? AND institution_id=? AND status='ACTIVE' ORDER BY created_at DESC LIMIT 1`).bind(requested,user.institution_id));
  return row ? requested : null;
}

async function examProfile(env: Env, examId: string) {
  return one<any>(env.DB.prepare(`SELECT p.*,e.title,e.exam_type,e.grade_level,e.academic_year,e.institution_id,e.status exam_status,pub.name publisher_name,n.name network_name
    FROM exams e LEFT JOIN exam_delivery_profiles p ON p.exam_id=e.id
    LEFT JOIN publishers pub ON pub.id=p.publisher_id LEFT JOIN institution_networks n ON n.id=p.network_id
    WHERE e.id=?`).bind(examId));
}

async function canManageExam(env: Env,user:AuthUser,profile:any):Promise<boolean>{
  if(user.role==='SUPER_ADMIN')return true;
  if(!profile)return false;
  if(profile.scope==='NETWORK'&&profile.network_id)return canManageNetwork(env,user,profile.network_id);
  return user.role==='INSTITUTION_MANAGER'&&!!user.institution_id&&profile.institution_id===user.institution_id;
}

async function listExamCatalog(request: Request, env: Env, user: AuthUser): Promise<Response> {
  // A030: the exam catalog (drafts, participant counts, freeze state) is a staff screen.
  if(isLearnerRole(user.role))return forbidden();
  const url=new URL(request.url); const q=(url.searchParams.get('q')||'').trim(); const scope=url.searchParams.get('scope');
  // Sınav Ekle yeni kaydı önce DRAFT oluşturur. Sınav Yükle ekranı,
  // yapılandırması tamamlanmadan önce de bu sınava veri bağlayabilmelidir;
  // arşivlenen kayıtlar seçimden çıkarılır.
  // A032: archived exams are kept; they are listed only when asked for (Arşiv filtresi).
  const archived=url.searchParams.get('archived')==='1';
  const params:any[]=[]; const where=[archived?`e.status='ARCHIVED'`:`e.status IN ('DRAFT','ACTIVE','CLOSED')`, `NOT EXISTS(SELECT 1 FROM exam_revision_state tr WHERE tr.exam_id=e.id AND tr.app_trashed_at IS NOT NULL)`];
  // A032: an exam whose app channel was taken down is hidden from the institutions it was offered to, but
  // not from the Super Admin or the institution that owns it: otherwise a restored exam vanished for good.
  if(user.role!=='SUPER_ADMIN'&&!archived){where.push(`(e.status='DRAFT' OR (e.owner_type='INSTITUTION' AND e.institution_id=?) OR NOT EXISTS(SELECT 1 FROM exam_channel_publications cp WHERE cp.exam_id=e.id AND cp.channel='LICENSED' AND cp.status<>'ACTIVE'))`);params.push(user.institution_id);}
  if(scope){where.push(`COALESCE(p.scope,CASE WHEN e.owner_type='CENTRAL' THEN 'CENTRAL' ELSE 'INSTITUTION' END)=?`);params.push(scope);}
  if(q){where.push(`(e.title LIKE ? OR p.catalog_code LIKE ? OR pub.name LIKE ?)`); const s=`%${q}%`;params.push(s,s,s);}
  if(user.role!=='SUPER_ADMIN'){
    where.push(`(p.scope='CENTRAL' OR e.institution_id=? OR e.id IN (SELECT exam_id FROM exam_institutions WHERE institution_id=? AND enabled=1) OR p.network_id IN (SELECT network_id FROM institution_network_members WHERE institution_id=? AND active=1))`);
    params.push(user.institution_id,user.institution_id,user.institution_id);
  }
  // A032: a manager sees their own institution's participants, not every institution's.
  const countScope=user.role==='SUPER_ADMIN'?null:user.institution_id;
  const rows=await all<any>(env.DB.prepare(`SELECT e.id,e.title,e.exam_type,e.grade_level,e.academic_year,e.exam_date,e.status,e.owner_type,
    COALESCE(p.scope,CASE WHEN e.owner_type='CENTRAL' THEN 'CENTRAL' ELSE 'INSTITUTION' END) scope,p.catalog_code,p.verified_catalog,p.result_freeze_status,p.snapshot_version,p.published_at,
    COALESCE(pub.name,e.publisher_name) publisher_name,n.name network_name,
    (SELECT COUNT(*) FROM exam_participants ep WHERE ep.exam_id=e.id AND (? IS NULL OR ep.institution_id=?)) participant_count,
    (SELECT GROUP_CONCAT(code) FROM exam_booklets b WHERE b.exam_id=e.id AND b.active=1) booklet_codes,
    (SELECT cp.status FROM exam_channel_publications cp WHERE cp.exam_id=e.id AND cp.channel='LICENSED') app_channel_status
    FROM exams e LEFT JOIN exam_delivery_profiles p ON p.exam_id=e.id LEFT JOIN publishers pub ON pub.id=p.publisher_id LEFT JOIN institution_networks n ON n.id=p.network_id
    WHERE ${where.join(' AND ')} ORDER BY e.exam_date DESC,e.created_at DESC LIMIT 250`).bind(countScope,countScope,...params));
  return json({ok:true,exams:rows});
}

async function createCatalogExam(request:Request,env:Env,user:AuthUser):Promise<Response>{
  if(user.role!=='SUPER_ADMIN')return forbidden();
  const b=await requestBody(request); const title=String(b.title||'').trim(); const scope=String(b.scope||'CENTRAL').toUpperCase();
  if(!title||!['CENTRAL','NETWORK','INSTITUTION'].includes(scope))return badRequest('Sınav adı ve geçerli kapsam gereklidir.');
  const examId=uuid('exam');
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO exams(id,owner_type,institution_id,academic_year,title,exam_type,grade_level,exam_date,status,scoring_rule_version_id,sponsor_mode,created_by)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).bind(examId,scope==='INSTITUTION'?'INSTITUTION':'CENTRAL',b.institutionId||null,b.academicYear||'2026-2027',title,b.examType||'OTHER',b.gradeLevel||null,b.examDate||null,'DRAFT',b.scoringRuleVersionId||null,scope==='CENTRAL'?'ADMIN_SPONSORED':'INSTITUTION',user.id),
    env.DB.prepare(`INSERT INTO exam_delivery_profiles(exam_id,scope,publisher_id,network_id,catalog_code,verified_catalog) VALUES(?,?,?,?,?,?)`)
      .bind(examId,scope,b.publisherId||null,b.networkId||null,b.catalogCode||null,b.verifiedCatalog?1:0),
  ]);
  await audit(env.DB,user.id,b.institutionId||null,'EXAM_CATALOG_CREATED','exam',examId,{scope,catalogCode:b.catalogCode||null});
  return json({ok:true,id:examId},201);
}

async function updateExamProfile(request:Request,env:Env,user:AuthUser,examId:string):Promise<Response>{
  if(user.role!=='SUPER_ADMIN')return forbidden(); const b=await requestBody(request); const scope=String(b.scope||'INSTITUTION').toUpperCase();
  if(!['INSTITUTION','NETWORK','CENTRAL'].includes(scope))return badRequest('Geçersiz sınav kapsamı.');
  await env.DB.prepare(`INSERT INTO exam_delivery_profiles(exam_id,scope,publisher_id,network_id,catalog_code,verified_catalog,updated_at)
    VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(exam_id) DO UPDATE SET scope=excluded.scope,publisher_id=excluded.publisher_id,network_id=excluded.network_id,catalog_code=excluded.catalog_code,verified_catalog=excluded.verified_catalog,updated_at=CURRENT_TIMESTAMP`)
    .bind(examId,scope,b.publisherId||null,b.networkId||null,b.catalogCode||null,b.verifiedCatalog?1:0).run();
  return json({ok:true,profile:await examProfile(env,examId)});
}

async function examTrashed(env:Env,examId:string):Promise<boolean>{
  return !!await one<any>(env.DB.prepare('SELECT 1 ok FROM exam_revision_state WHERE exam_id=? AND app_trashed_at IS NOT NULL').bind(examId));
}

export async function freezeExam(env:Env,user:AuthUser,examId:string):Promise<Response>{
  let p=await examProfile(env,examId); if(!p)return notFound('Sınav bulunamadı.'); if(!await canManageExam(env,user,p))return forbidden();
  if(p.scope==='CENTRAL'&&user.role!=='SUPER_ADMIN')return forbidden('Merkezi sınav sıralamasını yalnız Süper Admin dondurabilir.');
  if(await examTrashed(env,examId))return badRequest('Çöp kutusundaki sınavın sonucu dondurulamaz. Önce sınavı geri alın.','EXAM_TRASHED');
  return withExamOperationLock(env,examId,'FREEZE',async(env)=>{
    p=await examProfile(env,examId);if(!p)return notFound('Sınav bulunamadı.');
    return writeAppSnapshot(env,p,examId,user.id,false);
  });
}

/** The app's result snapshot: ranks over every evaluated participant, report snapshot and counts (run inside the lock). */
async function writeAppSnapshot(env:Env,p:any,examId:string,actorId:string|null,live:boolean):Promise<Response>{
  const incomplete=await one<{c:number}>(env.DB.prepare(`SELECT count(*) c FROM scan_batches sb WHERE sb.exam_id=? AND sb.status<>'COMMITTED' AND EXISTS (SELECT 1 FROM scan_evaluation_progress progress WHERE progress.batch_id=sb.id)`).bind(examId));
  if(Number(incomplete?.c||0))return badRequest('Başlamış değerlendirme tamamlanmadan sonuçlar dondurulamaz.','EVALUATION_INCOMPLETE');
  const version=await nextSnapshotVersion(env,examId,Number(p.snapshot_version||0)); const networkId=p.scope==='NETWORK'?p.network_id:null;
  const participantCountRow=await one<any>(env.DB.prepare(`SELECT COUNT(*) count FROM exam_results er JOIN exam_participants ep ON ep.id=er.participant_id WHERE ep.exam_id=?`).bind(examId));
  if(!Number(participantCountRow?.count||0))return badRequest('Sonuçlandırılmış katılımcı bulunmuyor.','NO_RESULTS');
  const snapshotStatements=await reportSnapshotStatements(env,examId,version);
  await env.DB.batch([
    // A029.1: exams made in the exam-definition flow have no delivery profile yet. Without this row the
    // freeze wrote snapshots but never became FROZEN, so the result could not be published.
    env.DB.prepare(`INSERT INTO exam_delivery_profiles(exam_id,scope) SELECT id,CASE WHEN owner_type='CENTRAL' THEN 'CENTRAL' ELSE 'INSTITUTION' END FROM exams WHERE id=? ON CONFLICT(exam_id) DO NOTHING`).bind(examId),
    env.DB.prepare(`DELETE FROM exam_result_snapshots WHERE exam_id=? AND snapshot_version=?`).bind(examId,version),
    env.DB.prepare(`INSERT INTO exam_result_snapshots(
    id,exam_id,participant_id,snapshot_version,student_id,institution_id,network_id,city,district,grade_level,class_snapshot,score,net,
    national_rank,national_count,city_rank,city_count,district_rank,district_count,network_rank,network_count,institution_rank,institution_count,grade_rank,grade_count,class_rank,class_count)
    SELECT 'snap_'||lower(hex(randomblob(16))), ep.exam_id,ep.id,?,ep.student_id,ep.institution_id,?,i.city,i.district,
      COALESCE(se.grade_level,e.grade_level),ep.class_snapshot,er.score,er.net,
      RANK() OVER(ORDER BY COALESCE(er.score,er.net) DESC),COUNT(*) OVER(),
      RANK() OVER(PARTITION BY COALESCE(i.city,'') ORDER BY COALESCE(er.score,er.net) DESC),COUNT(*) OVER(PARTITION BY COALESCE(i.city,'')),
      RANK() OVER(PARTITION BY COALESCE(i.city,''),COALESCE(i.district,'') ORDER BY COALESCE(er.score,er.net) DESC),COUNT(*) OVER(PARTITION BY COALESCE(i.city,''),COALESCE(i.district,'')),
      CASE WHEN ? IS NOT NULL THEN RANK() OVER(ORDER BY COALESCE(er.score,er.net) DESC) END,
      CASE WHEN ? IS NOT NULL THEN COUNT(*) OVER() END,
      RANK() OVER(PARTITION BY ep.institution_id ORDER BY COALESCE(er.score,er.net) DESC),COUNT(*) OVER(PARTITION BY ep.institution_id),
      RANK() OVER(PARTITION BY ep.institution_id,COALESCE(se.grade_level,e.grade_level) ORDER BY COALESCE(er.score,er.net) DESC),COUNT(*) OVER(PARTITION BY ep.institution_id,COALESCE(se.grade_level,e.grade_level)),
      RANK() OVER(PARTITION BY ep.institution_id,COALESCE(ep.class_snapshot,'') ORDER BY COALESCE(er.score,er.net) DESC),COUNT(*) OVER(PARTITION BY ep.institution_id,COALESCE(ep.class_snapshot,''))
    FROM exam_results er JOIN exam_participants ep ON ep.id=er.participant_id JOIN exams e ON e.id=ep.exam_id JOIN institutions i ON i.id=ep.institution_id
    LEFT JOIN student_enrollments se ON se.id=(SELECT historical.id FROM student_enrollments historical WHERE historical.student_id=ep.student_id AND historical.institution_id=ep.institution_id AND historical.season_id=ep.season_id ORDER BY historical.created_at DESC,historical.id LIMIT 1)
    WHERE ep.exam_id=?`).bind(version,networkId,networkId,networkId,examId),
    ...snapshotStatements,
    env.DB.prepare(`INSERT INTO exam_publication_stats(exam_id,snapshot_version,institution_count,participant_count,city_count,payload_json)
      SELECT ?,?,COUNT(DISTINCT institution_id),COUNT(*),COUNT(DISTINCT city),? FROM exam_result_snapshots WHERE exam_id=? AND snapshot_version=?`)
      .bind(examId,version,JSON.stringify({scope:p.scope,networkId}),examId,version),
    live
      // Live refresh (owner, 2 Nov): a new upload joins the already frozen/published results; the state stays as it is.
      ? env.DB.prepare(`UPDATE exam_delivery_profiles SET snapshot_version=?,updated_at=CURRENT_TIMESTAMP WHERE exam_id=? AND result_freeze_status IN ('FROZEN','PUBLISHED')`).bind(version,examId)
      : env.DB.prepare(`UPDATE exam_delivery_profiles SET result_freeze_status='FROZEN',freeze_at=CURRENT_TIMESTAMP,snapshot_version=?,updated_at=CURRENT_TIMESTAMP WHERE exam_id=?`).bind(version,examId),
    env.DB.prepare(`INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,'exam',?,?)`)
      .bind(uuid('aud'),actorId,p.institution_id,live?'EXAM_RESULTS_LIVE_REFRESHED':'EXAM_RESULTS_FROZEN',examId,JSON.stringify({version,participants:Number(participantCountRow?.count||0)})),
  ]);
  const stats=await one<any>(env.DB.prepare(`SELECT COUNT(*) participant_count,COUNT(DISTINCT institution_id) institution_count,COUNT(DISTINCT city) city_count FROM exam_result_snapshots WHERE exam_id=? AND snapshot_version=?`).bind(examId,version));
  return json({ok:true,examId,version,stats});
}

/**
 * Owner decision (2 Nov): an exam stays open after its results are published — a new upload is evaluated at once and
 * its students join the published results (new snapshot version, ranks recomputed); nothing freezes on its own.
 * Changing results already published (answer key, scoring profile, re-evaluating an evaluated upload) still needs
 * "Düzeltmeye aç". Best effort: when the exam is busy the next upload or a manual freeze writes the snapshot.
 */
/**
 * Tek "Sonuçları aç" (owner, 3 Nov): when an exam's result time comes and its results were never frozen, the schedule
 * freezes them itself (no person to act for; the audit row has no actor), so the scheduled publication can open them.
 */
export async function freezeDueAppResults(env:Env,limit=20):Promise<number>{
  const due=await all<any>(env.DB.prepare(`SELECT p.exam_id FROM exam_delivery_profiles p WHERE COALESCE(p.result_freeze_status,'OPEN')='OPEN' AND p.result_publish_at IS NOT NULL AND datetime(p.result_publish_at)<=CURRENT_TIMESTAMP
    AND EXISTS(SELECT 1 FROM exam_participants ep JOIN exam_results er ON er.participant_id=ep.id WHERE ep.exam_id=p.exam_id)
    AND NOT EXISTS(SELECT 1 FROM exam_revision_state r WHERE r.exam_id=p.exam_id AND r.app_trashed_at IS NOT NULL) LIMIT ?`).bind(limit));
  let n=0;
  for(const d of due){
    if(await examCorrectionOpen(env,d.exam_id))continue;
    const r=await withExamOperationLock(env,d.exam_id,'FREEZE_SCHEDULED',async(env)=>{const p=await examProfile(env,d.exam_id);return p?writeAppSnapshot(env,p,d.exam_id,null,false):notFound()});
    if(r.ok)n++;else console.warn('SCHEDULED_FREEZE_SKIPPED',d.exam_id,await r.clone().text());
  }
  return n;
}
/**
 * Owner (4 Nov): a normal exam's results open by themselves as soon as they are evaluated (no time, no button); a
 * Türkiye geneli exam keeps its schedule. Freezes when needed and publishes, with no actor (system). Returns true when
 * the app results are open afterwards.
 */
export async function openAppResultsNow(env:Env,examId:string):Promise<boolean>{
  const r=await withExamOperationLock(env,examId,'AUTO_OPEN',async(env)=>{
    let p=await examProfile(env,examId);if(!p)return notFound('Sınav bulunamadı.');
    if(await examTrashed(env,examId))return badRequest('Sınav silinmiş.','EXAM_TRASHED');
    if(p.result_freeze_status==='PUBLISHED')return json({ok:true,published:true});
    if(p.result_freeze_status!=='FROZEN'){const f=await writeAppSnapshot(env,p,examId,null,false);if(!f.ok)return f;p=await examProfile(env,examId);}
    const writes=await env.DB.batch([
      env.DB.prepare(`INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json)
        SELECT ?,NULL,?,'EXAM_RESULTS_AUTO_OPENED','exam',?,? WHERE EXISTS (SELECT 1 FROM exam_delivery_profiles WHERE exam_id=? AND snapshot_version=? AND result_freeze_status='FROZEN')`)
        .bind(uuid('aud'),p.institution_id,examId,JSON.stringify({version:p.snapshot_version}),examId,p.snapshot_version),
      env.DB.prepare(`UPDATE exam_delivery_profiles SET result_freeze_status='PUBLISHED',published_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE exam_id=? AND snapshot_version=? AND result_freeze_status='FROZEN'`).bind(examId,p.snapshot_version),
    ]);
    return json({ok:true,published:Number(writes[1].meta?.changes||0)>0});
  });
  if(!r.ok)console.warn('APP_AUTO_OPEN_SKIPPED',examId,r.status);
  return r.ok;
}

/**
 * Owner (4 Nov): after an upload is deleted, moved or evaluated elsewhere (sonuc), the app's open results must show
 * exactly the students that have results. With results left: the snapshot is written again (live refresh). With none
 * left: the app publication goes back to OPEN, so a stale empty publication never stays "open".
 */
export async function syncAppResults(env:Env,examId:string,actorId:string|null):Promise<'REFRESHED'|'WITHDRAWN'|'NOT_NEEDED'>{
  const p=await one<any>(env.DB.prepare(`SELECT result_freeze_status s FROM exam_delivery_profiles WHERE exam_id=?`).bind(examId));
  if(!p||!['FROZEN','PUBLISHED'].includes(p.s))return 'NOT_NEEDED';
  const left=await one<any>(env.DB.prepare(`SELECT 1 x FROM exam_participants ep JOIN exam_results er ON er.participant_id=ep.id WHERE ep.exam_id=? LIMIT 1`).bind(examId));
  if(left)return (await refreshAppLivePublication(env,examId,actorId))?'REFRESHED':'NOT_NEEDED';
  await env.DB.batch([
    env.DB.prepare(`UPDATE exam_delivery_profiles SET result_freeze_status='OPEN',published_at=NULL,updated_at=CURRENT_TIMESTAMP WHERE exam_id=? AND result_freeze_status IN ('FROZEN','PUBLISHED')`).bind(examId),
    env.DB.prepare(`INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,NULL,'EXAM_RESULTS_WITHDRAWN_EMPTY','exam',?,?)`).bind(uuid('aud'),actorId,examId,JSON.stringify({reason:'Sonucu olan öğrenci kalmadı.'})),
  ]);
  return 'WITHDRAWN';
}

export async function refreshAppLivePublication(env:Env,examId:string,actorId:string|null):Promise<boolean>{
  const state=await one<any>(env.DB.prepare(`SELECT result_freeze_status FROM exam_delivery_profiles WHERE exam_id=?`).bind(examId));
  if(!state||!['FROZEN','PUBLISHED'].includes(state.result_freeze_status))return false;
  const r=await withExamOperationLock(env,examId,'APP_RESULTS_REFRESH',async(env)=>{
    const p=await examProfile(env,examId);if(!p||!['FROZEN','PUBLISHED'].includes(p.result_freeze_status))return json({ok:true,skipped:true});
    return writeAppSnapshot(env,p,examId,actorId,true);
  });
  if(!r.ok)console.warn('APP_RESULTS_LIVE_REFRESH_SKIPPED',examId,r.status);
  return r.ok;
}

export async function publishExam(env:Env,user:AuthUser,examId:string):Promise<Response>{
  let p=await examProfile(env,examId); if(!p)return notFound('Sınav bulunamadı.'); if(!await canManageExam(env,user,p))return forbidden();
  return withExamOperationLock(env,examId,'PUBLISH',async(env)=>{
    p=await examProfile(env,examId);if(!p)return notFound('Sınav bulunamadı.');
  if(await examTrashed(env,examId))return badRequest('Çöp kutusundaki sınavın sonucu yayınlanamaz. Önce sınavı geri alın.','EXAM_TRASHED');
  if(p.result_freeze_status!=='FROZEN')return badRequest('Önce sıralama snapshotını dondurun.','NOT_FROZEN');
  const writes=await env.DB.batch([
    env.DB.prepare(`INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json)
      SELECT ?,?,?,'EXAM_RESULTS_PUBLISHED','exam',?,? WHERE EXISTS (SELECT 1 FROM exam_delivery_profiles WHERE exam_id=? AND snapshot_version=? AND result_freeze_status='FROZEN')`)
      .bind(uuid('aud'),user.id,p.institution_id,examId,JSON.stringify({version:p.snapshot_version}),examId,p.snapshot_version),
    env.DB.prepare(`UPDATE exam_delivery_profiles SET result_freeze_status='PUBLISHED',published_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE exam_id=? AND snapshot_version=? AND result_freeze_status='FROZEN'`).bind(examId,p.snapshot_version),
  ]);
  const published=writes[1];
  if(!published.meta?.changes)return json({ok:false,error:{code:'SNAPSHOT_STATE_CHANGED',message:'Sonuç durumu değişti. Sayfayı yenileyin.'}},409);
  return json({ok:true,published:true,version:p.snapshot_version});
  });
}

export async function reopenExamResults(request:Request,env:Env,user:AuthUser,examId:string):Promise<Response>{
  let p=await examProfile(env,examId);if(!p)return notFound('Sınav bulunamadı.');
  if(!await canManageExam(env,user,p)||p.scope==='CENTRAL'&&user.role!=='SUPER_ADMIN')return forbidden();
  return withExamOperationLock(env,examId,'REOPEN',async(env)=>{
    p=await examProfile(env,examId);if(!p)return notFound('Sınav bulunamadı.');
  const body=await requestBody(request);const reason=typeof body.reason==='string'?body.reason.trim():'';
  const version=body.expectedSnapshotVersion;
  if(reason.length<10||reason.length>1000)return badRequest('10–1000 karakter uzunluğunda düzeltme gerekçesi girin.','CORRECTION_REASON_REQUIRED');
  if(!Number.isSafeInteger(version)||version<1)return badRequest('Güncel sonuç sürümü gereklidir.','SNAPSHOT_VERSION_REQUIRED');
  if(!['FROZEN','PUBLISHED'].includes(p.result_freeze_status)||Number(p.snapshot_version)!==version)return json({ok:false,error:{code:'SNAPSHOT_STATE_CHANGED',message:'Sonuç durumu değişti. Sayfayı yenileyin.'}},409);
  const guard=`EXISTS (SELECT 1 FROM exam_delivery_profiles WHERE exam_id=? AND snapshot_version=? AND result_freeze_status=?)`;
  const details=JSON.stringify(sanitizeAuditDetails({reason,previousVersion:version,previousState:p.result_freeze_status,publicationWithdrawn:p.result_freeze_status==='PUBLISHED'}));
  const changes=await env.DB.batch([
    env.DB.prepare(`INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json)
      SELECT ?,?,?,'EXAM_RESULTS_REOPENED','exam',?,? WHERE ${guard}`).bind(uuid('aud'),user.id,p.institution_id,examId,details,examId,version,p.result_freeze_status),
    env.DB.prepare(`DELETE FROM scan_evaluation_progress WHERE batch_id IN (SELECT id FROM scan_batches WHERE exam_id=?) AND ${guard}`).bind(examId,examId,version,p.result_freeze_status),
    env.DB.prepare(`UPDATE scan_batches SET status='READY' WHERE exam_id=? AND status='COMMITTED' AND ${guard}`).bind(examId,examId,version,p.result_freeze_status),
    env.DB.prepare(`UPDATE exam_delivery_profiles SET result_freeze_status='OPEN',published_at=NULL,result_publish_at=NULL,freeze_at=NULL,updated_at=CURRENT_TIMESTAMP
      WHERE exam_id=? AND snapshot_version=? AND result_freeze_status=?`).bind(examId,version,p.result_freeze_status),
  ]);
  const changed=changes[3];
  if(!changed.meta?.changes)return json({ok:false,error:{code:'SNAPSHOT_STATE_CHANGED',message:'Sonuç durumu değişti. Sayfayı yenileyin.'}},409);
  return json({ok:true,examId,previousVersion:version,state:'OPEN',publicationWithdrawn:p.result_freeze_status==='PUBLISHED',requiresFreezeAndPublish:true});
  });
}

async function examStats(env:Env,user:AuthUser,examId:string):Promise<Response>{
  // A030: exam-wide statistics are staff analytics; students and parents see their own published result only.
  if(isLearnerRole(user.role))return forbidden();
  const p=await examProfile(env,examId); if(!p)return notFound();
  const institutionScope=user.role==='SUPER_ADMIN'?null:user.institution_id;
  const can=await canManageExam(env,user,p);
  const catalogAccess=institutionScope?await one<any>(env.DB.prepare(`SELECT 1 ok FROM exams e LEFT JOIN exam_delivery_profiles p ON p.exam_id=e.id
    WHERE e.id=? AND (p.scope='CENTRAL' OR e.institution_id=? OR e.id IN (SELECT exam_id FROM exam_institutions WHERE institution_id=? AND enabled=1)
      OR p.network_id IN (SELECT network_id FROM institution_network_members WHERE institution_id=? AND active=1))`).bind(examId,institutionScope,institutionScope,institutionScope)):null;
  if(!can&&!catalogAccess&&user.role!=='TEACHER'&&user.role!=='GUIDANCE_TEACHER')return forbidden();
  const version=Number(p.snapshot_version||0);
  const stats=version?institutionScope
    ?await one<any>(env.DB.prepare(`SELECT COUNT(*) participant_count,COUNT(DISTINCT institution_id) institution_count,COUNT(DISTINCT city) city_count FROM exam_result_snapshots WHERE exam_id=? AND snapshot_version=? AND institution_id=?`).bind(examId,version,institutionScope))
    :await one<any>(env.DB.prepare(`SELECT * FROM exam_publication_stats WHERE exam_id=? AND snapshot_version=?`).bind(examId,version))
    :await one<any>(env.DB.prepare(`SELECT COUNT(*) participant_count,COUNT(DISTINCT ep.institution_id) institution_count,COUNT(DISTINCT i.city) city_count
      FROM exam_results er JOIN exam_participants ep ON ep.id=er.participant_id JOIN institutions i ON i.id=ep.institution_id
      WHERE ep.exam_id=? AND (? IS NULL OR ep.institution_id=?)`).bind(examId,institutionScope,institutionScope));
  const cities=institutionScope?[]:version
    ?await all<any>(env.DB.prepare(`SELECT COALESCE(city,'Belirtilmemiş') city,COUNT(*) participant_count,AVG(net) avg_net,AVG(score) avg_score FROM exam_result_snapshots WHERE exam_id=? AND snapshot_version=? GROUP BY city ORDER BY participant_count DESC LIMIT 100`).bind(examId,version))
    :await all<any>(env.DB.prepare(`SELECT COALESCE(i.city,'Belirtilmemiş') city,COUNT(*) participant_count,AVG(er.net) avg_net,AVG(er.score) avg_score FROM exam_results er JOIN exam_participants ep ON ep.id=er.participant_id JOIN institutions i ON i.id=ep.institution_id WHERE ep.exam_id=? GROUP BY i.city ORDER BY participant_count DESC LIMIT 100`).bind(examId));
  const institutions=institutionScope?[]:version
    ?await all<any>(env.DB.prepare(`SELECT i.id,i.name,i.city,i.district,COUNT(*) participant_count,AVG(s.net) avg_net,AVG(s.score) avg_score FROM exam_result_snapshots s JOIN institutions i ON i.id=s.institution_id WHERE s.exam_id=? AND s.snapshot_version=? GROUP BY i.id,i.name,i.city,i.district ORDER BY participant_count DESC LIMIT 500`).bind(examId,version))
    :await all<any>(env.DB.prepare(`SELECT i.id,i.name,i.city,i.district,COUNT(*) participant_count,AVG(er.net) avg_net,AVG(er.score) avg_score FROM exam_results er JOIN exam_participants ep ON ep.id=er.participant_id JOIN institutions i ON i.id=ep.institution_id WHERE ep.exam_id=? GROUP BY i.id,i.name,i.city,i.district ORDER BY participant_count DESC LIMIT 500`).bind(examId));
  const students=institutionScope?await all<any>(env.DB.prepare(`WITH live AS (SELECT ep.id participant_id,ep.student_number_snapshot,ep.name_snapshot,ep.class_snapshot,
      er.correct_count,er.wrong_count,er.blank_count,er.net,er.score,er.institution_rank,
      COUNT(*) OVER() live_institution_count,
      RANK() OVER(PARTITION BY COALESCE(ep.class_snapshot,'') ORDER BY COALESCE(er.score,-1e9) DESC,er.net DESC,er.correct_count DESC) live_class_rank,
      COUNT(*) OVER(PARTITION BY COALESCE(ep.class_snapshot,'')) live_class_count
      FROM exam_participants ep JOIN exam_results er ON er.participant_id=ep.id WHERE ep.exam_id=? AND ep.institution_id=?)
    SELECT live.*,COALESCE(s.institution_rank,live.institution_rank) institution_rank,COALESCE(s.institution_count,live.live_institution_count) institution_count,s.grade_rank,s.grade_count,
      COALESCE(s.class_rank,live.live_class_rank) class_rank,COALESCE(s.class_count,live.live_class_count) class_count,
    CASE WHEN p.scope='CENTRAL' THEN s.national_rank END national_rank,CASE WHEN p.scope='CENTRAL' THEN s.national_count END national_count
    FROM live LEFT JOIN exam_result_snapshots s ON s.participant_id=live.participant_id AND s.snapshot_version=?
    LEFT JOIN exam_delivery_profiles p ON p.exam_id=?
    ORDER BY live.net DESC,live.correct_count DESC,live.name_snapshot LIMIT 5000`).bind(examId,institutionScope,version,examId)):[];
  return json({ok:true,profile:p,stats,cities,institutions,students});
}

async function studentExamResult(request:Request,env:Env,user:AuthUser,examId:string):Promise<Response>{
  const url=new URL(request.url); const requested=url.searchParams.get('studentId'); const studentId=await scopedStudentId(env,user,requested);
  if(!studentId)return forbidden('Bu öğrenci sonucuna erişemezsiniz.');
  const p=await examProfile(env,examId); if(!p)return notFound();
  if(p.result_freeze_status!=='PUBLISHED'&&user.role!=='SUPER_ADMIN'&&user.role!=='INSTITUTION_MANAGER')return badRequest('Sonuçlar henüz yayınlanmadı.','RESULTS_NOT_PUBLISHED');
  const snap=await one<any>(env.DB.prepare(`SELECT s.*,${examOutcomePayloadSql('s')} payload_json,i.name institution_name,e.title exam_title,e.exam_type FROM exam_result_snapshots s JOIN institutions i ON i.id=s.institution_id JOIN exams e ON e.id=s.exam_id WHERE s.exam_id=? AND s.student_id=? AND s.snapshot_version=? LIMIT 1`).bind(examId,studentId,p.snapshot_version));
  if(!snap)return notFound('Öğrencinin bu sınav için yayınlanmış sonucu yok.');
  const subjects=await all<any>(env.DB.prepare(`SELECT sub.name subject,sr.correct_count,sr.wrong_count,sr.blank_count,sr.net,sr.success_percent FROM subject_results sr JOIN subjects sub ON sub.id=sr.subject_id WHERE sr.participant_id=? ORDER BY sub.name`).bind(snap.participant_id));
  const questionInsights=await all<any>(env.DB.prepare(`SELECT sub.name subject,q.question_no,sa.status student_status,
    a.participant_count,a.correct_count,a.wrong_count,a.blank_count,a.success_percent
    FROM student_answers sa JOIN exam_questions q ON q.id=sa.exam_question_id JOIN subjects sub ON sub.id=q.subject_id
    JOIN publisher_question_analytics a ON a.exam_question_id=q.id AND a.exam_id=? AND a.snapshot_version=?
    WHERE sa.participant_id=? AND a.participant_count>=10
    ORDER BY a.success_percent ASC,q.global_no,q.question_no LIMIT 10`).bind(examId,p.snapshot_version,snap.participant_id));
  const scopedSnap=p.scope==='CENTRAL'?snap:p.scope==='NETWORK'
    ?{...snap,national_rank:null,national_count:null,city_rank:null,city_count:null,district_rank:null,district_count:null}
    :{...snap,national_rank:null,national_count:null,city_rank:null,city_count:null,district_rank:null,district_count:null,network_rank:null,network_count:null};
  return json({ok:true,profile:p,result:{...scopedSnap,outcomes:parseJson<any>(snap.payload_json,{}).outcomes||[],outcomeAnalysisRevision:parseJson<any>(snap.payload_json,{}).outcomeAnalysisRevision||null,subjects,questionInsights,rankingLabel:p.scope==='CENTRAL'?'Türkiye geneli sınav katılımcıları arasında':p.scope==='NETWORK'?'Kurum ağı katılımcıları arasında':'Kurum katılımcıları arasında'}});
}

async function listNetworks(env:Env,user:AuthUser):Promise<Response>{
  const where=user.role==='SUPER_ADMIN'?'1=1':`n.id IN (SELECT network_id FROM network_user_roles WHERE user_id=? AND active=1 UNION SELECT network_id FROM institution_network_members WHERE institution_id=? AND active=1)`;
  const stmt=env.DB.prepare(`SELECT n.*,(SELECT COUNT(*) FROM institution_network_members m WHERE m.network_id=n.id AND m.active=1) institution_count FROM institution_networks n WHERE n.active=1 AND ${where} ORDER BY n.name`);
  const rows=user.role==='SUPER_ADMIN'?await all<any>(stmt):await all<any>(stmt.bind(user.id,user.institution_id));
  return json({ok:true,networks:rows});
}

async function createNetwork(request:Request,env:Env,user:AuthUser):Promise<Response>{
  if(user.role!=='SUPER_ADMIN')return forbidden(); const b=await requestBody(request); if(!b.name||!b.code)return badRequest('Ağ adı ve kodu gereklidir.'); const id=uuid('net');
  await env.DB.prepare(`INSERT INTO institution_networks(id,name,code,headquarters_institution_id) VALUES(?,?,?,?)`).bind(id,String(b.name).trim(),String(b.code).trim().toUpperCase(),b.headquartersInstitutionId||null).run();
  return json({ok:true,id},201);
}

async function addNetworkMember(request:Request,env:Env,user:AuthUser,networkId:string):Promise<Response>{
  // A044: which institutions belong to a chain is the Super Admin's decision; a chain admin cannot widen their own view
  if(user.role!=='SUPER_ADMIN')return forbidden('Zincire kurum ekleme ve çıkarma yalnız Süper Admin yetkisindedir.'); const b=await requestBody(request); if(!b.institutionId)return badRequest('Kurum seçin.');
  if(!await one<any>(env.DB.prepare(`SELECT 1 FROM institution_networks WHERE id=?`).bind(networkId)))return notFound();
  if(!await one<any>(env.DB.prepare(`SELECT 1 FROM institutions WHERE id=?`).bind(b.institutionId)))return badRequest('Kurum bulunamadı.');
  await audit(env.DB,user.id,b.institutionId,'NETWORK_MEMBER_ADDED','institution_network',networkId,{institutionId:b.institutionId,regionLabel:b.regionLabel||null});
  await env.DB.prepare(`INSERT INTO institution_network_members(network_id,institution_id,region_label,active) VALUES(?,?,?,1) ON CONFLICT(network_id,institution_id) DO UPDATE SET region_label=excluded.region_label,active=1`).bind(networkId,b.institutionId,b.regionLabel||null).run();
  return json({ok:true});
}

async function networkDashboard(env:Env,user:AuthUser,networkId:string):Promise<Response>{
  // A044: only the chain's upper management (and the Super Admin); a member school's staff, students and parents do not see the other schools
  if(!await networkAccess(env,user,networkId))return forbidden('Zincir görünümü yalnız zincir üst yönetimine açıktır.');
  const network=await one<any>(env.DB.prepare(`SELECT * FROM institution_networks WHERE id=?`).bind(networkId)); if(!network)return notFound();
  const institutions=await all<any>(env.DB.prepare(`SELECT i.id,i.name,i.code,i.city,i.district,i.status,m.region_label FROM institution_network_members m JOIN institutions i ON i.id=m.institution_id WHERE m.network_id=? AND m.active=1 ORDER BY i.city,i.district,i.name`).bind(networkId));
  const exams=await all<any>(env.DB.prepare(`SELECT e.id,e.title,e.exam_type,p.result_freeze_status,p.snapshot_version,p.published_at,(SELECT COUNT(*) FROM exam_result_snapshots s WHERE s.exam_id=e.id AND s.snapshot_version=p.snapshot_version) participant_count FROM exam_delivery_profiles p JOIN exams e ON e.id=p.exam_id WHERE p.network_id=? ORDER BY e.exam_date DESC,e.created_at DESC LIMIT 100`).bind(networkId));
  return json({ok:true,network,institutions,exams});
}

async function removeNetworkMember(env:Env,user:AuthUser,networkId:string,institutionId:string):Promise<Response>{
  if(user.role!=='SUPER_ADMIN')return forbidden('Zincire kurum ekleme ve çıkarma yalnız Süper Admin yetkisindedir.');
  const r=await env.DB.prepare(`UPDATE institution_network_members SET active=0 WHERE network_id=? AND institution_id=? AND active=1`).bind(networkId,institutionId).run();
  if(Number(r.meta?.changes||0)<1)return notFound();
  await audit(env.DB,user.id,institutionId,'NETWORK_MEMBER_REMOVED','institution_network',networkId,{institutionId});
  return json({ok:true});
}

/** A044: grant/revoke chain management; only to an institution manager of the headquarters or a member school. */
async function setNetworkRole(request:Request,env:Env,user:AuthUser,networkId:string):Promise<Response>{
  if(user.role!=='SUPER_ADMIN')return forbidden('Zincir yönetim yetkisini yalnız Süper Admin verir.');
  const b=await requestBody(request); const role=String(b.role||'NETWORK_VIEWER').toUpperCase(); const active=b.active===false?0:1;
  if(!['NETWORK_ADMIN','NETWORK_VIEWER'].includes(role))return badRequest('Rol NETWORK_ADMIN veya NETWORK_VIEWER olmalıdır.');
  const target=await one<any>(env.DB.prepare(`SELECT u.id,u.role,u.institution_id FROM users u WHERE u.id=?`).bind(String(b.userId||'')));
  const network=await one<any>(env.DB.prepare(`SELECT * FROM institution_networks WHERE id=?`).bind(networkId)); if(!network)return notFound();
  const inChain=target&&target.role==='INSTITUTION_MANAGER'&&(target.institution_id===network.headquarters_institution_id||!!await one<any>(env.DB.prepare(`SELECT 1 FROM institution_network_members WHERE network_id=? AND institution_id=? AND active=1`).bind(networkId,target.institution_id)));
  if(active&&!inChain)return badRequest('Zincir yetkisi yalnız merkezin veya üye kurumun kurum yöneticisine verilir.');
  await env.DB.prepare(`INSERT INTO network_user_roles(network_id,user_id,role,active) VALUES(?,?,?,?) ON CONFLICT(network_id,user_id) DO UPDATE SET role=excluded.role,active=excluded.active`).bind(networkId,String(b.userId),role,active).run();
  await audit(env.DB,user.id,target?.institution_id||null,active?'NETWORK_ROLE_GRANTED':'NETWORK_ROLE_REVOKED','institution_network',networkId,{userId:b.userId,role});
  return json({ok:true});
}

/** A044: institution-by-institution comparison of a chain exam from the frozen snapshot; only member schools, totals add up. */
async function networkComparison(request:Request,env:Env,user:AuthUser,networkId:string):Promise<Response>{
  if(!await networkAccess(env,user,networkId))return forbidden('Zincir karşılaştırması yalnız zincir üst yönetimine açıktır.');
  const examId=new URL(request.url).searchParams.get('examId')||'';
  const profile=await one<any>(env.DB.prepare(`SELECT p.exam_id,p.snapshot_version,p.result_freeze_status,e.title FROM exam_delivery_profiles p JOIN exams e ON e.id=p.exam_id WHERE p.exam_id=? AND p.network_id=?`).bind(examId,networkId));
  if(!profile)return notFound('Bu sınav zincirin sınavı değil.');
  // A052: the same published snapshot as the institution report; the chain office does not see a school's results before the school does
  if(profile.result_freeze_status!=='PUBLISHED')return json({ok:false,error:{code:'RESULTS_NOT_PUBLISHED',message:'Karşılaştırma, sonuçlar yayımlandıktan sonra yapılır (kurum karnesiyle aynı veri).'}},409);
  const rows=await all<any>(env.DB.prepare(`SELECT i.id,i.name,i.city,i.district,m.region_label,count(s.id) participants,round(avg(s.score),2) average_score,round(avg(s.net),2) average_net
    FROM institution_network_members m JOIN institutions i ON i.id=m.institution_id LEFT JOIN exam_result_snapshots s ON s.institution_id=i.id AND s.exam_id=? AND s.snapshot_version=?
    WHERE m.network_id=? AND m.active=1 GROUP BY i.id ORDER BY i.city,i.district,i.name`).bind(examId,profile.snapshot_version,networkId));
  const total=await one<any>(env.DB.prepare(`SELECT count(*) n,round(avg(score),2) average_score,round(avg(net),2) average_net FROM exam_result_snapshots s WHERE s.exam_id=? AND s.snapshot_version=? AND s.institution_id IN (SELECT institution_id FROM institution_network_members WHERE network_id=? AND active=1)`).bind(examId,profile.snapshot_version,networkId));
  return json({ok:true,exam:{id:examId,title:profile.title,snapshotVersion:profile.snapshot_version},institutions:rows,network:{participants:Number(total?.n||0),averageScore:total?.average_score??null,averageNet:total?.average_net??null}});
}

async function listFeatures(env:Env,user:AuthUser):Promise<Response>{
  const rows=user.role==='SUPER_ADMIN'
    ? await all<any>(env.DB.prepare(`SELECT f.*,NULL override_enabled FROM platform_features f ORDER BY stage,feature_key`))
    : await all<any>(env.DB.prepare(`SELECT f.*,o.enabled override_enabled,COALESCE(o.enabled,f.enabled_default) effective_enabled FROM platform_features f LEFT JOIN institution_feature_overrides o ON o.feature_key=f.feature_key AND o.institution_id=? ORDER BY f.stage,f.feature_key`).bind(user.institution_id));
  return json({ok:true,features:rows});
}

async function setFeature(request:Request,env:Env,user:AuthUser):Promise<Response>{
  if(user.role!=='SUPER_ADMIN')return forbidden(); const b=await requestBody(request); if(!b.institutionId||!b.featureKey)return badRequest('Kurum ve özellik gereklidir.');
  await env.DB.prepare(`INSERT INTO institution_feature_overrides(institution_id,feature_key,enabled,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(institution_id,feature_key) DO UPDATE SET enabled=excluded.enabled,updated_at=CURRENT_TIMESTAMP`).bind(b.institutionId,b.featureKey,b.enabled?1:0).run();
  return json({ok:true});
}

async function listQuestions(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'QUESTION_BANK'); if(gate)return gate;
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER'].includes(user.role))return forbidden('Öğrenci soru havuzunun yönetim görünümüne erişemez.');
  const u=new URL(request.url); const grade=u.searchParams.get('gradeLevel'); const subject=u.searchParams.get('subjectId'); const q=u.searchParams.get('q'); const difficulty=u.searchParams.get('difficultyLevel'); const reviewStatus=u.searchParams.get('reviewStatus');
  const questionId=u.searchParams.get('questionId');if(questionId&&questionId.length>100)return badRequest('Geçersiz soru kimliği.','INVALID_QUESTION_ID');
  const wh=[reviewStatus==='ARCHIVED'?`q.review_status='ARCHIVED'`:`q.review_status<>'ARCHIVED'`],ps:any[]=[]; if(grade){wh.push('q.grade_level=?');ps.push(Number(grade));} if(subject){wh.push('q.subject_id=?');ps.push(subject);} if(q){wh.push('(q.stem_text LIKE ? OR q.topic LIKE ? OR q.subtopic LIKE ?)');const s=`%${q}%`;ps.push(s,s,s);}
  if(questionId){wh.push('q.id=?');ps.push(questionId);}
  // Toplu onay (7 Dec 2026): one learning outcome's questions on one page.
  const outcomeId=u.searchParams.get('outcomeId');if(outcomeId!==null){if(!outcomeId.trim()||outcomeId.length>100)return badRequest('Geçersiz kazanım kimliği.','INVALID_OUTCOME_ID');wh.push(`EXISTS(SELECT 1 FROM question_learning_links ol WHERE ol.question_id=q.id AND ol.node_id=?)`);ps.push('ln_'+outcomeId.trim());}
  // Onay önerisi listesi: one group (≤50) of the owner's recommended questions at a time.
  const questionIds=u.searchParams.get('questionIds');if(questionIds!==null){const list=questionIds.split(',').map(x=>x.trim()).filter(Boolean);if(!list.length||list.length>50||list.some(x=>x.length>100)||new Set(list).size!==list.length)return badRequest('Bir grupta 1–50 soru olabilir.','INVALID_QUESTION_IDS');wh.push(`q.id IN (${list.map(()=>'?').join(',')})`);ps.push(...list);}
  if(difficulty){const level=normalizeDifficultyLevel(difficulty);if(!level)return badRequest('Zorluk seviyesi 1 ile 6 arasında olmalıdır.','INVALID_DIFFICULTY');wh.push('COALESCE(q.difficulty_level,q.difficulty,3)=?');ps.push(level);}
  if(reviewStatus){if(!['DRAFT','REVIEW','APPROVED','REJECTED','ARCHIVED'].includes(reviewStatus))return badRequest('Geçersiz inceleme durumu.','INVALID_STATUS');wh.push('q.review_status=?');ps.push(reviewStatus);}
  if(user.role!=='SUPER_ADMIN') { wh.push(`(q.owner_type='PLATFORM' OR (q.owner_type='INSTITUTION' AND q.owner_id=?))`); ps.push(user.institution_id); }
  // karma sınav 2 (1 Dec 2026): a teacher's own written questions stay private, out of the pool lists and review queues
  wh.push(`NOT (q.owner_type='USER' AND COALESCE(q.origin_kind,'')='TEACHER_WRITTEN')`);
  if(user.role==='TEACHER') wh.push(`q.subject_id IN (SELECT ta.subject_id FROM teacher_assignments ta WHERE ta.user_id=? AND ta.institution_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT')`),ps.push(user.id,user.institution_id);
  let rows:any[];
  try{
    rows=await all<any>(env.DB.prepare(`SELECT q.*,COALESCE(q.difficulty_level,q.difficulty,3) difficulty_level,s.name subject_name,
      EXISTS(SELECT 1 FROM question_learning_links ql WHERE ql.question_id=q.id) has_learning_link,
      (SELECT COUNT(*) FROM question_assets qa WHERE qa.question_id=q.id) asset_count
      FROM question_bank q LEFT JOIN subjects s ON s.id=q.subject_id WHERE ${wh.join(' AND ')} ORDER BY q.created_at DESC LIMIT 300`).bind(...ps));
  }catch{
    // The core bank predates the optional learning/media relations. Read the
    // questions without those enrichments until the pending migration lands.
    const fallbackWhere=wh.map(condition=>condition.replace(/COALESCE\(q\.difficulty_level,q\.difficulty,3\)/g,'q.difficulty'));
    rows=await all<any>(env.DB.prepare(`SELECT q.*,q.difficulty difficulty_level,s.name subject_name,
      0 has_learning_link,0 asset_count
      FROM question_bank q LEFT JOIN subjects s ON s.id=q.subject_id WHERE ${fallbackWhere.join(' AND ')} ORDER BY q.created_at DESC LIMIT 300`).bind(...ps));
  }
  const hydrated=await hydrateQuestionMedia(env,rows);
  const aiIds=rows.filter(r=>isAiQuestionOrigin(r.origin_kind)).map(r=>r.id);
  const contextChunks=Array.from({length:Math.ceil(aiIds.length/80)},(_,index)=>aiIds.slice(index*80,index*80+80));
  const contexts=(await Promise.all(contextChunks.map(ids=>all<any>(env.DB.prepare(`SELECT l.question_id,o.id,o.code,o.title,o.subject_id,o.grade_level,cv.id curriculumVersionId,cv.academic_year academicYear,cv.program_version programVersion,cv.verified,
    CASE WHEN o.active=1 AND cv.verified=1 AND o.grade_level=q.grade_level AND cv.grade_level=q.grade_level AND cv.academic_year=q.academic_year AND o.subject_id=q.subject_id THEN 1 ELSE 0 END matchesQuestion
    FROM question_learning_links l JOIN question_bank q ON q.id=l.question_id LEFT JOIN outcomes o ON o.id=substr(l.node_id,4) LEFT JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE l.question_id IN (${ids.map(()=>'?').join(',')}) ORDER BY o.code,o.id`).bind(...ids))))).flat();
  const screening=user.role==='SUPER_ADMIN'?await loadScreening(env,rows.filter(r=>isAiQuestionOrigin(r.origin_kind))):new Map();
  // A038: written items carry their analytic rubric for review.
  const openIds=rows.filter(r=>r.question_type==='OPEN_ENDED').map(r=>r.id);
  const rubrics=openIds.length?(await Promise.all(Array.from({length:Math.ceil(openIds.length/80)},(_,i)=>openIds.slice(i*80,i*80+80)).map(ids=>all<any>(env.DB.prepare(`SELECT question_id,sort_order,criterion,descriptor,points FROM question_rubric_items WHERE question_id IN (${ids.map(()=>'?').join(',')}) ORDER BY question_id,sort_order`).bind(...ids)).catch(()=>[])))).flat():[];
  return json({ok:true,questions:hydrated.map(r=>({...r,options:parseJson(r.options_json,[]),options_json:undefined,...(r.question_type==='OPEN_ENDED'?{rubric:rubrics.filter((x:any)=>x.question_id===r.id).map(({question_id,...x}:any)=>x)}:{}),...(isAiQuestionOrigin(r.origin_kind)?{reviewContext:contexts.filter(c=>c.question_id===r.id).map(({question_id,...c})=>c),screening:screening.get(r.id)??null}:{})}))});
}

async function createQuestion(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'QUESTION_BANK');if(gate)return gate;
  if(user.role!=='SUPER_ADMIN')return forbidden('Soru havuzuna içerik yükleme yetkisi yalnız Süper Admin hesabındadır.');
  let b:any={};let file:File|null=null;
  if((request.headers.get('content-type')||'').toLowerCase().includes('multipart/form-data')){
    const form=await request.formData();const raw=String(form.get('payload')||'{}');
    try{b=JSON.parse(raw)}catch{return badRequest('Soru paketi JSON olarak okunamadı.','INVALID_CONTENT_PACKAGE');}
    const candidate=form.get('file');if(candidate instanceof File)file=candidate;
  }else b=await requestBody(request);
  const originKind=normalizeQuestionOrigin(b.originKind);if(!originKind)return badRequest('Geçersiz soru kaynağı.','INVALID_QUESTION_ORIGIN');
  const contentMode=normalizeContentMode(b.contentMode);if(!contentMode)return badRequest('İçerik türü TEXT, IMAGE veya MIXED olmalıdır.','INVALID_CONTENT_MODE');
  const options=normalizeQuestionOptions(b.options);const questionType=String(b.questionType||'MULTIPLE_CHOICE').toUpperCase();
  const optionCount=Number(b.optionCount||options.length||4);
  if(questionType==='MULTIPLE_CHOICE'&&(![4,5].includes(optionCount)||options.length!==optionCount))return badRequest('Çoktan seçmeli soru 4 veya 5 dolu seçenek içermelidir.','INVALID_OPTION_COUNT');
  if(questionType==='MULTIPLE_CHOICE'&&options.some((option:any,index:number)=>option.label!==String.fromCharCode(65+index)))return badRequest('Seçenek etiketleri A-B-C-D veya A-B-C-D-E sırasına uygun olmalıdır.','INVALID_OPTION_LABELS');
  const assets=mediaInputList(b);if(file&&file.size>15*1024*1024)return badRequest('Soru görseli 15 MB sınırını aşamaz.','QUESTION_MEDIA_TOO_LARGE');
  if(file&&!/^image\/(png|jpeg|webp|gif)$/i.test(file.type||''))return badRequest('Soru görseli PNG, JPEG, WEBP veya GIF olmalıdır.','QUESTION_MEDIA_TYPE');
  const hasMedia=Boolean(file||assets.length||(Array.isArray(b.blocks)&&b.blocks.some((block:any)=>block?.blockType&&block.blockType!=='TEXT')));
  const stemText=String(b.stemText||'').trim();
  const lgsProbability=optionalProbability(b.lgsProbability),yksProbability=optionalProbability(b.yksProbability);if(lgsProbability===undefined||yksProbability===undefined)return badRequest('LGS/YKS olasılığı 0 ile 1 arasında olmalıdır.','INVALID_EXAM_PROBABILITY');
  const priorGradeRefs=Array.isArray(b.priorGradeRefs)?b.priorGradeRefs.map((x:any)=>String(x).trim()).filter(Boolean):String(b.priorGradeRefs||'').split(',').map((x:string)=>x.trim()).filter(Boolean);const exam5yCount=b.exam5yCount===undefined||b.exam5yCount===''?null:Number(b.exam5yCount);if(exam5yCount!==null&&(!Number.isFinite(exam5yCount)||exam5yCount<0))return badRequest('Son 5 yıl çıkma sayısı geçersiz.','INVALID_EXAM_COUNT');
  if(!stemText&&contentMode==='TEXT')return badRequest('Metin türündeki soru için soru metni gereklidir.','QUESTION_TEXT_REQUIRED');
  if(!hasMedia&&contentMode==='IMAGE')return badRequest('Görsel türündeki soru için en az bir görsel yüklenmelidir.','QUESTION_MEDIA_REQUIRED');
  if(!await teacherHasSubject(env,user,b.subjectId||null))return forbidden('Bu ders için branş yetkiniz bulunmuyor.');
  const normalizedNodeIds:string[]=[];for(const raw of Array.isArray(b.nodeIds)?b.nodeIds:String(b.nodeIds||'').split(',').map((x:string)=>x.trim()).filter(Boolean)){const direct=await one<any>(env.DB.prepare(`SELECT id FROM learning_nodes WHERE id=? AND active=1`).bind(String(raw)));if(direct)normalizedNodeIds.push(direct.id);else{const outcome=await one<any>(env.DB.prepare(`SELECT id FROM outcomes WHERE active=1 AND (id=? OR code=?) LIMIT 1`).bind(String(raw),String(raw)));if(!outcome)return badRequest(`Kazanım bulunamadı: ${String(raw)}`,'OUTCOME_NOT_FOUND');normalizedNodeIds.push(`ln_${outcome.id}`);}}
  const difficultyLevel=normalizeDifficultyLevel(b.difficultyLevel??b.difficulty,3);if(!difficultyLevel)return badRequest('Zorluk seviyesi 1 ile 6 arasında olmalıdır.','INVALID_DIFFICULTY');
  const id=uuid('q');const copyright=String(b.copyrightStatus||'OWNED').toUpperCase();
  if(questionType==='MULTIPLE_CHOICE'&&!validMultipleChoiceQuestion({options_json:JSON.stringify(options),option_count:optionCount,correct_answer:b.correctAnswer}))return badRequest('Cevap anahtarı mevcut bir seçenek etiketi olmalıdır.','INVALID_QUESTION_CONTENT');
  const reviewStatus=isAiQuestionOrigin(originKind)||['LICENSED','PUBLIC_DOMAIN','RESTRICTED'].includes(copyright)?'REVIEW':'APPROVED';
  const storedAssets:any[]=[];const mediaStatements:D1PreparedStatement[]=[];
  if(file){const assetId=uuid('qa');const key=`question-media/${b.academicYear||'2026-2027'}/${id}/${Date.now()}-${safeFileName(file.name)}`;await env.FILES.put(key,file.stream(),{httpMetadata:{contentType:file.type||'image/*'}});storedAssets.push({id:assetId,assetType:'IMAGE',r2Key:key,placement:'STEM',sortOrder:0,altText:String(b.imageAlt||'Soru görseli').trim()});mediaStatements.push(env.DB.prepare(`INSERT INTO question_assets(id,question_id,asset_type,r2_key,external_url,title,approved,placement,option_label,sort_order,alt_text,mime_type,rights_status) VALUES(?,?,?,?,?,?,1,?,?,?,?,?,?)`).bind(assetId,id,'IMAGE',key,null,b.imageTitle||null,'STEM',null,0,String(b.imageAlt||'Soru görseli').trim(),file.type||null,copyright==='RESTRICTED'?'DECLARED':'VERIFIED'));}
  for(const asset of assets){const assetType=String(asset.assetType||'IMAGE').toUpperCase();if(!['IMAGE','PDF','AUDIO','VIDEO','SOLUTION_VIDEO'].includes(assetType))return badRequest('Geçersiz soru medya türü.','INVALID_MEDIA_TYPE');if(!asset.r2Key&&!asset.externalUrl)return badRequest('Her medya için R2 anahtarı veya HTTPS URL gereklidir.','MEDIA_SOURCE_REQUIRED');if(asset.externalUrl&&!/^https:\/\//i.test(String(asset.externalUrl)))return badRequest('Dış medya bağlantısı HTTPS olmalıdır.','MEDIA_URL_REQUIRED');const assetId=uuid('qa');storedAssets.push({id:assetId,assetType,r2Key:asset.r2Key||null,externalUrl:asset.externalUrl||null,placement:String(asset.placement||'STEM').toUpperCase(),optionLabel:asset.optionLabel||null,sortOrder:Number(asset.sortOrder||0),altText:asset.altText||null});mediaStatements.push(env.DB.prepare(`INSERT INTO question_assets(id,question_id,asset_type,r2_key,external_url,title,approved,placement,option_label,sort_order,alt_text,mime_type,rights_status) VALUES(?,?,?,?,?,?,1,?,?,?,?,?,?)`).bind(assetId,id,assetType,asset.r2Key||null,asset.externalUrl||null,asset.title||null,storedAssets.at(-1).placement,storedAssets.at(-1).optionLabel,storedAssets.at(-1).sortOrder,storedAssets.at(-1).altText,asset.mimeType||null,copyright==='RESTRICTED'?'DECLARED':'VERIFIED'));}
  const blockInput=Array.isArray(b.blocks)?b.blocks:[];const blocks:any[]=blockInput.length?blockInput:storedAssets.filter((asset:any)=>asset.assetType==='IMAGE').map((asset:any,index:number)=>({blockType:'IMAGE',placement:asset.placement,optionLabel:asset.optionLabel,sortOrder:index,assetIndex:storedAssets.indexOf(asset),altText:asset.altText}));
  for(const block of blocks){const blockType=String(block.blockType||'TEXT').toUpperCase();if(!['TEXT','IMAGE','TABLE','FORMULA','DIAGRAM','AUDIO','VIDEO'].includes(blockType))return badRequest('Geçersiz soru içerik bloğu.','INVALID_CONTENT_BLOCK');const asset=Number.isInteger(Number(block.assetIndex))?storedAssets[Number(block.assetIndex)]:null;if(blockType==='TEXT'&&!String(block.textContent||'').trim())continue;mediaStatements.push(env.DB.prepare(`INSERT INTO question_content_blocks(id,question_id,block_type,placement,option_label,sort_order,text_content,asset_id,payload_json,alt_text) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(uuid('qcb'),id,blockType,String(block.placement||'STEM').toUpperCase(),block.optionLabel||null,Number(block.sortOrder||0),block.textContent||null,asset?.id||block.assetId||null,JSON.stringify(block.payload||{}),block.altText||asset?.altText||null));}
  const questionStmt=env.DB.prepare(`INSERT INTO question_bank(id,owner_type,owner_id,academic_year,grade_level,subject_id,topic,subtopic,question_type,difficulty,difficulty_level,content_mode,option_count,prior_grade_refs_json,lgs_probability,yks_probability,exam_5y_count,stem_text,options_json,correct_answer,solution_text,source_label,copyright_status,review_status,created_by,origin_kind)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id,'PLATFORM',null,b.academicYear||'2026-2027',b.gradeLevel||null,b.subjectId||null,b.topic||null,b.subtopic||null,questionType,legacyDifficulty(difficultyLevel),difficultyLevel,contentMode,optionCount,JSON.stringify(priorGradeRefs),lgsProbability,yksProbability,exam5yCount===null?null:Math.round(exam5yCount),stemText||'',JSON.stringify(options),b.correctAnswer||null,b.solutionText||null,b.sourceLabel||null,copyright,reviewStatus,user.id,originKind);
  const statements:D1PreparedStatement[]=[questionStmt,...mediaStatements];
  if(normalizedNodeIds.length)for(const nodeId of new Set(normalizedNodeIds))statements.push(env.DB.prepare(`INSERT OR IGNORE INTO question_learning_links(question_id,node_id) VALUES(?,?)`).bind(id,nodeId));
  await env.DB.batch(statements);await audit(env.DB,user.id,user.institution_id,'QUESTION_UPLOADED','question_bank',id,{contentMode,optionCount,assetCount:storedAssets.length,reviewStatus});
  return json({ok:true,id,contentMode,optionCount,assetCount:storedAssets.length,reviewStatus},201);
}

function normalizedPracticeAnswer(value:unknown){return String(value??'').trim().toLocaleUpperCase('tr-TR');}

// Opaque MAC: the answer key and content digest never leave the server.
export async function practiceContentToken(env:Env,user:AuthUser,enrollment:any,q:any,expires=Date.now()+30*60*1000){
  if(!env.SESSION_SECRET)throw new Error('Practice signing configuration unavailable');
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const payload=JSON.stringify(['PRACTICE_CONTENT_V1',user.student_id,user.institution_id,enrollment.enrollment_id,enrollment.season_id,enrollment.academic_year,enrollment.grade_level,expires,q.id,q.stem_text,q.options_json,q.correct_answer,q.updated_at,q.subject_id,q.grade_level,q.academic_year,q.assets||[],q.contentBlocks||[]]);
  const mac=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(payload)))).map(x=>x.toString(16).padStart(2,'0')).join('');
  return `${expires}.${mac}`;
}

export async function studentPracticeQuestions(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'QUESTION_BANK');if(gate)return gate;
  if(user.role!=='STUDENT'||!user.student_id)return forbidden('Bu akış yalnızca öğrenci hesabına açıktır.');
  const u=new URL(request.url);const enrollment=await one<any>(env.DB.prepare(`SELECT e.id enrollment_id,e.institution_id,e.season_id,e.grade_level,s.academic_year FROM student_enrollments e LEFT JOIN institution_seasons s ON s.id=e.season_id AND s.institution_id=e.institution_id WHERE e.student_id=? AND e.institution_id=? AND e.status='ACTIVE' ORDER BY e.created_at DESC,e.id DESC LIMIT 1`).bind(user.student_id,user.institution_id));
  if(!enrollment)return forbidden('Bu kurumda aktif öğrenci kaydınız bulunmuyor.');
  if(!env.SESSION_SECRET)return json({ok:false,error:{code:'PRACTICE_SIGNING_UNAVAILABLE',message:'Soru doğrulama yapılandırması hazır değil.'}},503);
  // owner (10 Nov 2026): a student practises only their own grade; a gradeLevel in the address is ignored
  const gradeValue=enrollment?.grade_level;if(!gradeValue)return badRequest('Öğrencinin aktif sınıf bilgisi bulunamadı.','ENROLLMENT_REQUIRED');
  const grade=Number(gradeValue);if(!Number.isInteger(grade)||grade<1||grade>12)return badRequest('Geçersiz sınıf seviyesi.','INVALID_GRADE');
  const subject=u.searchParams.get('subjectId');const nodeId=u.searchParams.get('nodeId');const difficulty=u.searchParams.get('difficultyLevel');const limit=Math.max(1,Math.min(20,Number(u.searchParams.get('limit')||10)));
  const wh=[`q.review_status='APPROVED'`,`q.copyright_status IN ('OWNED','LICENSED','PUBLIC_DOMAIN')`,`q.grade_level=?`,`(q.owner_type='PLATFORM' OR (q.owner_type='INSTITUTION' AND q.owner_id=?))`,`q.correct_answer IS NOT NULL`,`q.options_json IS NOT NULL`];const ps:any[]=[grade,enrollment?.institution_id||user.institution_id||null];
  if(subject){wh.push('q.subject_id=?');ps.push(subject);}if(nodeId){wh.push('EXISTS(SELECT 1 FROM question_learning_links ql WHERE ql.question_id=q.id AND ql.node_id=?)');ps.push(nodeId);}
  if(difficulty){const level=normalizeDifficultyLevel(difficulty);if(!level)return badRequest('Zorluk seviyesi 1 ile 6 arasında olmalıdır.','INVALID_DIFFICULTY');wh.push('COALESCE(q.difficulty_level,q.difficulty,3)=?');ps.push(level);}
  const rows=await all<any>(env.DB.prepare(`SELECT q.id,q.grade_level,q.subject_id,q.topic,q.subtopic,q.question_type,q.content_mode,q.option_count,
    COALESCE(q.difficulty_level,q.difficulty,3) difficulty_level,q.stem_text,q.options_json,q.correct_answer,q.updated_at,q.academic_year,s.name subject_name
    FROM question_bank q LEFT JOIN subjects s ON s.id=q.subject_id WHERE ${wh.join(' AND ')}
    ORDER BY COALESCE(q.difficulty_level,q.difficulty,3),q.created_at DESC LIMIT ?`).bind(...ps,limit));
  const today=await one<any>(env.DB.prepare(`SELECT COUNT(*) count FROM question_practice_attempts WHERE student_id=? AND created_at>=date('now')`).bind(user.student_id));
  const hydrated=await hydrateQuestionMedia(env,rows);
  if(hydrated.length)await env.DB.batch(hydrated.map(q=>env.DB.prepare('INSERT OR IGNORE INTO coach_question_exposures(student_id,question_id) VALUES(?,?)').bind(user.student_id,q.id)));
  return json({ok:true,questions:await Promise.all(hydrated.map(async r=>({...r,practiceToken:await practiceContentToken(env,user,enrollment,r),options:parseJson(r.options_json,[]),options_json:undefined,correct_answer:undefined}))),progress:{completedToday:Number(today?.count||0)}});
}

export async function submitStudentPractice(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'QUESTION_BANK');if(gate)return gate;
  if(user.role!=='STUDENT'||!user.student_id)return forbidden('Bu akış yalnızca öğrenci hesabına açıktır.');
  const b=await requestBody(request);const questionId=String(b.questionId||'').trim();if(!questionId)return badRequest('Soru gereklidir.','QUESTION_REQUIRED');
  const enrollment=await one<any>(env.DB.prepare(`SELECT e.id enrollment_id,e.institution_id,e.season_id,e.grade_level,s.academic_year FROM student_enrollments e LEFT JOIN institution_seasons s ON s.id=e.season_id AND s.institution_id=e.institution_id WHERE e.student_id=? AND e.institution_id=? AND e.status='ACTIVE' ORDER BY e.created_at DESC,e.id DESC LIMIT 1`).bind(user.student_id,user.institution_id));
  if(!enrollment)return forbidden('Bu kurumda aktif öğrenci kaydınız bulunmuyor.');
  const q=await one<any>(env.DB.prepare(`SELECT q.id,q.correct_answer,q.solution_text,q.owner_type,q.owner_id,q.stem_text,q.options_json,q.updated_at,q.subject_id,q.grade_level,q.academic_year
    FROM question_bank q WHERE q.id=? AND q.review_status='APPROVED' AND q.copyright_status IN ('OWNED','LICENSED','PUBLIC_DOMAIN')
      AND q.correct_answer IS NOT NULL AND q.options_json IS NOT NULL
      AND (q.owner_type='PLATFORM' OR (q.owner_type='INSTITUTION' AND q.owner_id=?))`).bind(questionId,enrollment?.institution_id||user.institution_id||null));
  if(!q)return notFound('Bu soru artık çözülebilir durumda değil.');
  if(!env.SESSION_SECRET)return json({ok:false,error:{code:'PRACTICE_SIGNING_UNAVAILABLE',message:'Soru doğrulama yapılandırması hazır değil.'}},503);
  const token=typeof b.practiceToken==='string'?b.practiceToken:'';const parts=token.split('.');const expires=Number(parts[0]);
  if(parts.length!==2||!/^[0-9a-f]{64}$/.test(parts[1])||!Number.isSafeInteger(expires)||expires<=Date.now()||expires>Date.now()+30*60*1000)return json({ok:false,error:{code:'PRACTICE_CONTENT_STALE',message:'Soru oturumu geçersiz veya süresi dolmuş. Soruları yeniden yükleyin.'}},409);
  const [currentContent]=await hydrateQuestionMedia(env,[q]);
  const expected=await practiceContentToken(env,user,enrollment,currentContent,expires);
  let difference=0;for(let i=0;i<expected.length;i++)difference|=expected.charCodeAt(i)^token.charCodeAt(i);
  if(token.length!==expected.length||difference!==0)return json({ok:false,error:{code:'PRACTICE_CONTENT_STALE',message:'Soru içeriği değişti. Soruları yeniden yükleyin.'}},409);
  const answer=normalizedPracticeAnswer(b.answer);const correct=answer!==''&&answer===normalizedPracticeAnswer(q.correct_answer);const attemptId=uuid('qpa');
  const links=await all<any>(env.DB.prepare(`SELECT ql.node_id,o.id outcomeId,o.code outcomeCode,o.title outcomeTitle,o.subject_id subjectId,o.curriculum_version_id curriculumVersionId,cv.academic_year academicYear,cv.grade_level gradeLevel,cv.program_version programVersion,COALESCE(cv.verified,0) verified FROM question_learning_links ql JOIN learning_nodes n ON n.id=ql.node_id AND n.node_type='OUTCOME' LEFT JOIN outcomes o ON n.id='ln_'||o.id AND o.active=1 AND o.subject_id=n.subject_id AND o.grade_level=n.grade_level LEFT JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id AND cv.academic_year=n.academic_year AND cv.grade_level=n.grade_level WHERE ql.question_id=? ORDER BY ql.node_id`).bind(questionId));
  const contentBytes=new TextEncoder().encode(JSON.stringify([q.stem_text,q.options_json,q.correct_answer,q.subject_id,q.grade_level,q.academic_year]));
  const contentDigest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',contentBytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
  const frozenEvidence={policy:'QUESTION_PRACTICE_READ_CONTEXT_V1',enrollmentId:enrollment.enrollment_id,seasonId:enrollment.season_id,academicYear:enrollment.academic_year??null,gradeLevel:enrollment.grade_level??null,questionId,contentDigest,contentUpdatedAt:q.updated_at??null,status:answer===''?'BLANK':correct?'CORRECT':'WRONG',outcomeRefs:links.map(({node_id,...ref})=>({nodeId:node_id,...ref}))};
  const result=correct?1:0;const runId=uuid('asr');const statements:any[]=[
    env.DB.prepare(`INSERT OR IGNORE INTO assessment_runs(id,institution_id,student_id,source_type,source_id,delivery_mode,status,score,metadata_json,completed_at) VALUES(?,?,?,'QUESTION_BANK',?,'DIGITAL','SCORED',?,?,CURRENT_TIMESTAMP)`).bind(runId,enrollment?.institution_id||user.institution_id||null,user.student_id,questionId,correct?1:0,JSON.stringify({questionPractice:true,frozenEvidence})),
    env.DB.prepare(`INSERT INTO question_practice_attempts(id,student_id,question_id,selected_answer,is_correct) VALUES(?,?,?,?,?)`).bind(attemptId,user.student_id,questionId,answer||null,correct?1:0),
    env.DB.prepare(`INSERT OR IGNORE INTO assessment_responses(id,run_id,student_id,question_id,node_id,selected_answer,is_correct,source_channel) VALUES(?,?,?,?,?,?,?,'DIGITAL')`).bind(uuid('ars'),runId,user.student_id,questionId,links[0]?.node_id||null,answer||null,correct?1:0)
  ];
  for(const link of links){
    statements.push(env.DB.prepare(`INSERT INTO learning_evidence(id,student_id,node_id,source_type,source_id,result,weight) VALUES(?,?,?,'MANUAL',?,?,?)`).bind(uuid('evd'),user.student_id,link.node_id,`question_practice:${attemptId}`,result,1));
    statements.push(env.DB.prepare(`INSERT INTO student_learning_state(student_id,node_id,mastery,confidence,evidence_count,last_evidence_at,updated_at) VALUES(?,?,?,0.25,1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
      ON CONFLICT(student_id,node_id) DO UPDATE SET mastery=ROUND(((student_learning_state.mastery*student_learning_state.evidence_count)+(excluded.mastery*excluded.evidence_count))/(student_learning_state.evidence_count+excluded.evidence_count),4),confidence=MIN(1,student_learning_state.confidence+0.1),evidence_count=student_learning_state.evidence_count+1,last_evidence_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP`).bind(user.student_id,link.node_id,result));
  }
  await env.DB.batch(statements);await audit(env.DB,user.id,user.institution_id,'QUESTION_PRACTICE_SUBMITTED','question_bank',questionId,{attemptId,runId,correct,linkedOutcomeCount:links.length});
  const verifiedLink=links.find(link=>Number(link.verified)===1&&link.academicYear===q.academic_year&&
    Number(link.gradeLevel)===Number(q.grade_level)&&link.subjectId===q.subject_id);
  const topicVideos=correct ? [] : await questionTopicVideos(env,verifiedLink?.outcomeId??null,user.institution_id).catch(()=>[]);
  return json({ok:true,attemptId,runId,correct,correctAnswer:q.correct_answer,solutionText:q.solution_text||null,topicVideos});
}

async function learningState(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'LEARNING_GRAPH');if(gate)return gate; const u=new URL(request.url); const sid=await scopedStudentId(env,user,u.searchParams.get('studentId'));if(!sid)return forbidden();
  const rows=await all<any>(env.DB.prepare(`SELECT ls.*,n.title,n.node_type,n.code,n.grade_level,s.name subject_name FROM student_learning_state ls JOIN learning_nodes n ON n.id=ls.node_id LEFT JOIN subjects s ON s.id=n.subject_id WHERE ls.student_id=? ORDER BY ls.mastery ASC,ls.evidence_count DESC LIMIT 500`).bind(sid));
  return json({ok:true,studentId:sid,nodes:rows,weak:rows.filter(r=>Number(r.mastery)<0.6).slice(0,20)});
}

async function assessmentFeed(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'LEARNING_GRAPH');if(gate)return gate;const u=new URL(request.url);const sid=await scopedStudentId(env,user,u.searchParams.get('studentId'));if(!sid)return forbidden();
  const [evidence,runs,exams,assignments]=await Promise.all([
    all<any>(env.DB.prepare(`SELECT le.id,le.source_type,le.source_id,le.result,le.weight,le.observed_at,n.title node_title,s.name subject_name FROM learning_evidence le JOIN learning_nodes n ON n.id=le.node_id LEFT JOIN subjects s ON s.id=n.subject_id WHERE le.student_id=? ORDER BY le.observed_at DESC LIMIT 100`).bind(sid)),
    all<any>(env.DB.prepare(`SELECT ar.id,ar.source_type,ar.source_id,ar.delivery_mode,ar.status,ar.score,ar.metadata_json,ar.started_at,ar.completed_at FROM assessment_runs ar WHERE ar.student_id=? ${isLearnerRole(user.role)?`AND (ar.exam_id IS NULL OR ${publishedForLearnersSql('ar.exam_id')})`:''} ORDER BY ar.started_at DESC LIMIT 100`).bind(sid)),
    all<any>(env.DB.prepare(`SELECT e.id source_id,'EXAM' source_type,e.title label,e.exam_type,er.success_percent result,COALESCE(e.exam_date,er.created_at) observed_at FROM exam_participants ep JOIN exams e ON e.id=ep.exam_id JOIN exam_results er ON er.participant_id=ep.id WHERE ep.student_id=? ${isLearnerRole(user.role)?`AND ${publishedForLearnersSql('e.id')}`:''} AND NOT EXISTS(SELECT 1 FROM assessment_runs ar WHERE ar.student_id=ep.student_id AND ar.source_type='EXAM' AND ar.source_id=ep.id) ORDER BY observed_at DESC LIMIT 100`).bind(sid)),
    all<any>(env.DB.prepare(`SELECT a.id source_id,'ASSIGNMENT' source_type,a.title label,ar.progress,ar.status,ar.completed_at observed_at FROM assignment_recipients ar JOIN assignments a ON a.id=ar.assignment_id WHERE ar.student_id=? ORDER BY a.created_at DESC LIMIT 100`).bind(sid)),
  ]);
  const subjectIds=user.role==='TEACHER'?new Set((await all<any>(env.DB.prepare(`SELECT DISTINCT subject_id FROM teacher_assignments WHERE user_id=? AND institution_id=? AND active=1 AND assignment_type='SUBJECT'`).bind(user.id,user.institution_id))).map(x=>x.subject_id)):null;
  const visibleRuns=runs.filter(x=>{if(!subjectIds)return true;const meta=parseJson<any>(x.metadata_json,{});const ids=Array.isArray(meta.subjectIds)?meta.subjectIds:[meta.subjectId].filter(Boolean);return !ids.length||ids.some((id:string)=>subjectIds.has(id));});
  const measurements=[...evidence.map(x=>({...x,label:x.node_title||'Kazanım kanıtı',result:Number(x.result)*100,kind:'LEARNING_EVIDENCE'})),...visibleRuns.map(x=>({...x,label:x.source_type==='QUESTION_BANK'?'Soru havuzu':x.source_type==='MINI_TEST'?'Nibiru mini-test':x.source_type==='FOY'?'Föy':x.source_type==='EXTERNAL'?'Dış kaynak sınavı':x.source_type,result:x.score===null?null:Number(x.score)*100,metadata:parseJson(x.metadata_json,{}),observed_at:x.completed_at||x.started_at,kind:'ASSESSMENT_RUN'})),...exams.map(x=>({...x,result:Number(x.result),kind:'EXAM_RESULT'})),...assignments.map(x=>({...x,result:Number(x.progress||0),kind:'ASSIGNMENT_PROGRESS'}))].sort((a,b)=>String(b.observed_at||'').localeCompare(String(a.observed_at||''))).slice(0,200);
  return json({ok:true,studentId:sid,measurements,sourceTypes:['EXAM','QUESTION_BANK','FOY','EXTERNAL','MINI_TEST','ASSIGNMENT']});
}

async function addLearningEvidence(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'LEARNING_GRAPH');if(gate)return gate; if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER'].includes(user.role))return forbidden(); const b=await requestBody(request); const sid=await scopedStudentId(env,user,b.studentId); if(!sid||!b.nodeId)return badRequest('Öğrenci ve öğrenme düğümü gereklidir.'); const result=Math.max(0,Math.min(1,Number(b.result||0)));const weight=Math.max(.1,Math.min(5,Number(b.weight||1)));
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO learning_evidence(id,student_id,node_id,source_type,source_id,result,weight) VALUES(?,?,?,?,?,?,?)`).bind(uuid('evd'),sid,b.nodeId,b.sourceType||'MANUAL',b.sourceId||null,result,weight),
    env.DB.prepare(`INSERT INTO student_learning_state(student_id,node_id,mastery,confidence,evidence_count,last_evidence_at,updated_at) VALUES(?,?,?,0.25,1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
      ON CONFLICT(student_id,node_id) DO UPDATE SET mastery=ROUND(((mastery*evidence_count)+(excluded.mastery*?))/(evidence_count+?),4),confidence=MIN(1,confidence+0.1),evidence_count=evidence_count+1,last_evidence_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP`).bind(sid,b.nodeId,result,weight,weight),
  ]);
  return json({ok:true});
}

async function listAssignments(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const u=new URL(request.url); const sid=await scopedStudentId(env,user,u.searchParams.get('studentId'));
  if(user.role==='STUDENT'||user.role==='PARENT'){
    if(!sid)return forbidden(); const rows=await all<any>(env.DB.prepare(`SELECT a.*,ar.status recipient_status,ar.progress,ar.completed_at FROM assignment_recipients ar JOIN assignments a ON a.id=ar.assignment_id WHERE ar.student_id=? AND a.status IN ('ASSIGNED','CLOSED') ORDER BY a.created_at DESC LIMIT 200`).bind(sid));return json({ok:true,assignments:rows});
  }
  if(!user.institution_id&&user.role!=='SUPER_ADMIN')return forbidden(); const inst=userInstitution(user,u.searchParams.get('institutionId')); const rows=await all<any>(env.DB.prepare(`SELECT a.*,(SELECT COUNT(*) FROM assignment_recipients r WHERE r.assignment_id=a.id) recipient_count FROM assignments a WHERE (? IS NULL OR a.institution_id=?) ORDER BY a.created_at DESC LIMIT 200`).bind(inst,inst)); return json({ok:true,assignments:rows});
}

async function createAssignment(request:Request,env:Env,user:AuthUser):Promise<Response>{
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER'].includes(user.role))return forbidden(); const b=await requestBody(request); const inst=userInstitution(user,b.institutionId); if(!inst||!b.title)return badRequest('Kurum ve ödev başlığı gereklidir.'); const id=uuid('asg');
  const assignmentType=String(b.assignmentType||'TEACHER').toUpperCase(); if(!['TEACHER','NIBIRU','RECOVERY'].includes(assignmentType))return badRequest('Geçersiz ödev türü.');
  const recipients:Array<string>=Array.isArray(b.studentIds)?b.studentIds:[]; const items:Array<any>=Array.isArray(b.items)?b.items:[];
  if(user.role==='TEACHER'){
    for(const studentId of recipients){const allowed=await one<any>(env.DB.prepare(`SELECT 1 ok FROM student_enrollments e WHERE e.student_id=? AND e.institution_id=? AND e.status='ACTIVE' AND EXISTS(SELECT 1 FROM teacher_assignments ta WHERE ta.user_id=? AND ta.institution_id=? AND ta.active=1 AND (ta.class_id IS NULL OR ta.class_id=e.class_id)) LIMIT 1`).bind(studentId,inst,user.id,inst));if(!allowed)return forbidden('Ödev alıcısı branş/sınıf yetkinizin dışında.');}
    for(const item of items.filter(x=>x.itemType==='QUESTION'&&x.referenceId)){const question=await one<any>(env.DB.prepare(`SELECT subject_id FROM question_bank WHERE id=? AND review_status='APPROVED'`).bind(item.referenceId));if(!question||!await teacherHasSubject(env,user,question.subject_id))return forbidden('Atanan soru branş yetkinizin dışında.');}
  }
  const stmts=[env.DB.prepare(`INSERT INTO assignments(id,institution_id,season_id,created_by,assignment_type,title,description,due_at,status,answer_reveal) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(id,inst,b.seasonId||null,user.id,assignmentType,String(b.title).trim(),b.description||null,b.dueAt||null,b.publish?'ASSIGNED':'DRAFT',b.answerReveal==='AFTER_SUBMIT'?'AFTER_SUBMIT':'AFTER_DUE')];
  items.forEach((it,i)=>stmts.push(env.DB.prepare(`INSERT INTO assignment_items(id,assignment_id,item_type,reference_id,payload_json,sort_order) VALUES(?,?,?,?,?,?)`).bind(uuid('asi'),id,it.itemType||'TASK',it.referenceId||null,JSON.stringify(it.payload||{}),i+1)));
  recipients.forEach(sid=>stmts.push(env.DB.prepare(`INSERT OR IGNORE INTO assignment_recipients(assignment_id,student_id,status) VALUES(?,?,'ASSIGNED')`).bind(id,sid)));
  await env.DB.batch(stmts); return json({ok:true,id},201);
}

async function generateRecovery(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'RECOVERY');if(gate)return gate; const b=await requestBody(request); const sid=await scopedStudentId(env,user,b.studentId||null); if(!sid)return forbidden();
  const enrollment=await one<any>(env.DB.prepare(`SELECT institution_id FROM student_enrollments WHERE student_id=? AND status='ACTIVE' ORDER BY created_at DESC LIMIT 1`).bind(sid)); if(!enrollment)return badRequest('Aktif öğrenci kaydı bulunamadı.');
  const examId=b.examId||null; const weak=examId?await all<any>(env.DB.prepare(`SELECT o.id outcome_id,o.title,orr.success_rate,orr.evidence_count FROM outcome_results orr JOIN outcomes o ON o.id=orr.outcome_id WHERE orr.student_id=? AND orr.exam_id=? ORDER BY orr.success_rate ASC,orr.evidence_count DESC LIMIT 8`).bind(sid,examId)) : await all<any>(env.DB.prepare(`SELECT o.id outcome_id,o.title,AVG(orr.success_rate) success_rate,SUM(orr.evidence_count) evidence_count FROM outcome_results orr JOIN outcomes o ON o.id=orr.outcome_id WHERE orr.student_id=? GROUP BY o.id,o.title HAVING SUM(orr.evidence_count)>0 ORDER BY AVG(orr.success_rate) ASC LIMIT 8`).bind(sid));
  if(!weak.length)return badRequest('Recovery oluşturmak için yeterli kazanım kanıtı yok.','INSUFFICIENT_EVIDENCE'); const planId=uuid('rec'); const stmts=[env.DB.prepare(`INSERT INTO recovery_plans(id,student_id,institution_id,source_exam_id,title,generated_by) VALUES(?,?,?,?,?,?)`).bind(planId,sid,enrollment.institution_id,examId,b.title||'Kişisel Eksik Tamamlama Rotası',user.role==='STUDENT'?'NIBIRU':(b.generatedBy||'SYSTEM'))];
  let order=1; for(const w of weak){const node=await one<any>(env.DB.prepare(`SELECT id FROM learning_nodes WHERE code=(SELECT code FROM outcomes WHERE id=?) OR title=? LIMIT 1`).bind(w.outcome_id,w.title)); for(const type of ['EXPLAIN','PRACTICE','RETEST'])stmts.push(env.DB.prepare(`INSERT INTO recovery_steps(id,plan_id,node_id,step_type,reference_id,difficulty,status,sort_order) VALUES(?,?,?,?,?,?,?,?)`).bind(uuid('rst'),planId,node?.id||null,type,w.outcome_id,type==='PRACTICE'?2:null,order===1?'AVAILABLE':'PENDING',order++));}
  await env.DB.batch(stmts); return json({ok:true,id:planId,weakOutcomes:weak,stepCount:order-1},201);
}

async function listRecovery(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'RECOVERY');if(gate)return gate; const u=new URL(request.url);const sid=await scopedStudentId(env,user,u.searchParams.get('studentId'));if(!sid)return forbidden(); const rows=await all<any>(env.DB.prepare(`SELECT p.*,(SELECT COUNT(*) FROM recovery_steps s WHERE s.plan_id=p.id) step_count,(SELECT COUNT(*) FROM recovery_steps s WHERE s.plan_id=p.id AND s.status='DONE') done_count FROM recovery_plans p WHERE p.student_id=? ORDER BY p.created_at DESC LIMIT 100`).bind(sid));return json({ok:true,plans:rows});
}


async function rba(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'RBA');if(gate)return gate; const u=new URL(request.url);
  // A064: RBA results are sensitive. Only counsellor-reviewed assessments write the profile (no self-report or
  // proxy writes), and only the student, the student's guidance teacher and the Super Admin read it.
  if(request.method!=='GET')return json({ok:false,error:{code:'RBA_SELF_REPORT_RETIRED',message:'RBA rehber öğretmenin onayladığı test akışıyla yapılır (Rehberlik Değerlendirmeleri).'}},410);
  const sid=user.role==='STUDENT'?user.student_id:u.searchParams.get('studentId');if(!sid)return forbidden();
  if(!(user.role==='STUDENT'||user.role==='SUPER_ADMIN'||(user.role==='GUIDANCE_TEACHER'&&await counselorCanAccess(env,user,sid))))return forbidden('RBA profili yalnız öğrenciye ve rehber öğretmenine açıktır.');
  if(request.method==='GET'){const p=await one<any>(env.DB.prepare(`SELECT * FROM rba_profiles WHERE student_id=?`).bind(sid));return json({ok:true,profile:p?{...p,evidence:parseJson(p.evidence_json,{})}:null,disclaimer:'RBA eğitsel öğrenme davranışı profilidir; psikolojik veya tıbbi tanı değildir.'});}
  return forbidden();
}

async function membership(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'MEMBERSHIP');if(gate)return gate; const u=new URL(request.url);const sid=await scopedStudentId(env,user,u.searchParams.get('studentId')); const plans=(await all<any>(env.DB.prepare(`SELECT * FROM membership_plans WHERE active=1 ORDER BY tier`))).map(p=>({...p,entitlements:parseJson(p.entitlement_json,{})}));if(!sid)return json({ok:true,plans,membership:null,wallet:null});const current=await one<any>(env.DB.prepare(`SELECT sm.*,mp.code plan_code,mp.name plan_name,mp.tier,mp.entitlement_json FROM student_memberships sm JOIN membership_plans mp ON mp.id=sm.plan_id WHERE sm.student_id=? AND sm.status='ACTIVE' AND (sm.ends_at IS NULL OR sm.ends_at>CURRENT_TIMESTAMP) ORDER BY mp.tier DESC,sm.starts_at DESC LIMIT 1`).bind(sid));const wallet=await one<any>(env.DB.prepare(`SELECT * FROM live_credit_wallets WHERE student_id=?`).bind(sid));return json({ok:true,plans,membership:current?{...current,entitlements:parseJson(current.entitlement_json,{})}:null,wallet:wallet||{balance:0}});
}

async function grantMembership(request:Request,env:Env,user:AuthUser):Promise<Response>{
  if(user.role!=='SUPER_ADMIN')return forbidden();const b=await requestBody(request);if(!b.studentId||!b.planId)return badRequest('Öğrenci ve plan gereklidir.');const id=uuid('mem');const plan=await one<any>(env.DB.prepare(`SELECT * FROM membership_plans WHERE id=? OR code=?`).bind(b.planId,b.planId));if(!plan)return notFound('Plan bulunamadı.');const credits=Number(plan.monthly_live_credits||0),periodKey=new Date().toISOString().slice(0,7);const statements:D1PreparedStatement[]=[env.DB.prepare(`UPDATE student_memberships SET status='EXPIRED' WHERE student_id=? AND status='ACTIVE'`).bind(b.studentId),env.DB.prepare(`INSERT INTO student_memberships(id,student_id,plan_id,status,starts_at,ends_at,source) VALUES(?,?,?,'ACTIVE',CURRENT_TIMESTAMP,?,?)`).bind(id,b.studentId,plan.id,b.endsAt||null,b.source||'ADMIN')];if(credits>0)statements.push(env.DB.prepare(`INSERT INTO live_credit_wallets(student_id,balance) VALUES(?,?) ON CONFLICT(student_id) DO UPDATE SET balance=balance+excluded.balance,updated_at=CURRENT_TIMESTAMP`).bind(b.studentId,credits),env.DB.prepare(`INSERT INTO live_credit_ledger(id,student_id,amount,reason,reference_id) VALUES(?,?,?,?,?)`).bind(uuid('lcd'),b.studentId,credits,'MEMBERSHIP_MONTHLY_GRANT',id),env.DB.prepare(`INSERT INTO membership_monthly_credit_grants(membership_id,period_key,student_id,credit_amount) VALUES(?,?,?,?)`).bind(id,periodKey,b.studentId,credits));await env.DB.batch(statements);return json({ok:true,id});
}

async function liveSessions(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'LIVE');if(gate)return gate;const u=new URL(request.url);const sid=await scopedStudentId(env,user,u.searchParams.get('studentId'));
  if(request.method==='GET'){const providers=await all<any>(env.DB.prepare(`SELECT * FROM live_providers WHERE active=1 ORDER BY provider_type,display_name`));const sessions=sid?await all<any>(env.DB.prepare(`SELECT s.*,p.display_name provider_name FROM live_sessions s LEFT JOIN live_providers p ON p.id=s.provider_id WHERE s.student_id=? ORDER BY s.scheduled_at DESC LIMIT 100`).bind(sid)):[];const wallet=sid?await one<any>(env.DB.prepare(`SELECT * FROM live_credit_wallets WHERE student_id=?`).bind(sid)):null;return json({ok:true,providers,sessions,wallet:wallet||{balance:0},meetingProviderConfigured:false});}
  // D-S046/S048: paid, credit-based live booking is retired; live lessons are the institution's own (/api/live-lessons).
  if(request.method==='POST')return json({ok:false,error:{code:'LIVE_BOOKING_RETIRED',message:'Ücretli canlı görüşme rezervasyonu kaldırıldı. Canlı dersler kurumunuzun Canlı Ders sayfasından duyurulur.'}},410);
  if(!sid)return forbidden();
  // A071: only the student or a linked parent spends the student's credits; the cost is set by the server
  // (one credit per 20 minutes), the balance is taken atomically, and no meeting provider is pretended.
  if(user.role!=='STUDENT'&&user.role!=='PARENT')return forbidden('Canlı görüşme rezervasyonunu öğrenci veya velisi yapar.');
  const b=await requestBody(request);const type=String(b.sessionType||'');const at=Date.parse(String(b.scheduledAt||''));const duration=Number(b.durationMinutes||20);
  if(!['GUIDANCE','COACH','LESSON'].includes(type)||!Number.isFinite(at)||at<=Date.now())return badRequest('Görüşme türü ve ileri bir zaman seçin.');
  if(![20,40].includes(duration))return badRequest('Görüşme süresi 20 veya 40 dakika olmalıdır.');
  if(b.providerId&&!await one(env.DB.prepare(`SELECT 1 FROM live_providers WHERE id=? AND active=1 AND provider_type=?`).bind(b.providerId,type)))return badRequest('Seçilen görüşmeci bu tür için uygun değil.');
  const cost=duration/20;const id=uuid('live');
  const taken=await env.DB.prepare(`UPDATE live_credit_wallets SET balance=balance-?,updated_at=CURRENT_TIMESTAMP WHERE student_id=? AND balance>=?`).bind(cost,sid,cost).run();
  if(!Number(taken.meta?.changes||0))return badRequest('Yeterli Live Credit yok.','INSUFFICIENT_CREDIT');
  await env.DB.batch([env.DB.prepare(`INSERT INTO live_sessions(id,student_id,provider_id,session_type,scheduled_at,duration_minutes,credit_cost,status) VALUES(?,?,?,?,?,?,?,'RESERVED')`).bind(id,sid,b.providerId||null,type,new Date(at).toISOString(),duration,cost),env.DB.prepare(`INSERT INTO live_credit_ledger(id,student_id,amount,reason,reference_id) VALUES(?,?,?,?,?)`).bind(uuid('lcd'),sid,-cost,'LIVE_RESERVATION',id)]);return json({ok:true,id,meetingProviderConfigured:false},201);
}

async function studioPdf(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;
  const document=await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(documentId));
  if(!document)return notFound('Sınav taslağı bulunamadı.');
  if(user.role!=='SUPER_ADMIN'&&document.institution_id!==user.institution_id)return forbidden();
  if(user.role==='TEACHER'&&document.created_by!==user.id)return forbidden('Öğretmen yalnızca kendi ürettiği sınavı indirebilir.');
  const booklet=(new URL(request.url).searchParams.get('booklet')||'A').toUpperCase();
  if(!bookletUsable(booklet))return badRequest(`Kitapçık ${USABLE_BOOKLETS.join(' veya ')} olmalıdır.`,'INVALID_BOOKLET');
  const allowed=await one<any>(env.DB.prepare('SELECT 1 ok FROM studio_document_items WHERE document_id=? AND booklet_code=? LIMIT 1').bind(documentId,booklet));
  if(!allowed)return notFound('Bu belge için seçilen kitapçık bulunamadı.');
  try{
    // P02: the server re-runs the full print check before every PDF; a blocker stops it with the named reason.
    const branding=await studioBranding(env,document);
    const {plans:_plans,...check}=await studioPrintCheck(env,document,branding);
    if(check.blockers.length){const first=check.blockers[0];return json({ok:false,error:{code:first.code,message:first.message},check},409);}
    const rendered=await renderStudioPdf(env,documentId,booklet,branding,check.settings!);
    rendered.metadata.revision=check.revision;
    const key=`studio-documents/${document.institution_id||'central'}/${documentId}/${booklet}.pdf`;
    await env.FILES.put(key,rendered.bytes,{httpMetadata:{contentType:'application/pdf',cacheControl:'private, no-store'},customMetadata:{documentId,bookletCode:booklet,questionCount:String(rendered.questionCount),generatedBy:'ANUNEX_STUDIO'}});
    await env.DB.prepare(`INSERT INTO studio_document_assets(id,document_id,institution_id,booklet_code,asset_type,r2_key,file_name,mime_type,byte_size,metadata_json)
      VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(document_id,booklet_code,asset_type) DO UPDATE SET r2_key=excluded.r2_key,file_name=excluded.file_name,byte_size=excluded.byte_size,metadata_json=excluded.metadata_json,created_at=CURRENT_TIMESTAMP`)
      .bind(uuid('sda'),documentId,document.institution_id,booklet,'QUESTION_PDF',key,`${safeFileName(document.title)}-${booklet}.pdf`,'application/pdf',rendered.bytes.byteLength,JSON.stringify(rendered.metadata)).run();
    if(booklet==='A')await env.DB.prepare('UPDATE studio_documents SET pdf_r2_key=?,status=CASE WHEN status=\'DRAFT\' THEN \'READY\' ELSE status END,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(key,documentId).run();
    await audit(env.DB,user.id,document.institution_id,'STUDIO_PDF_GENERATED','studio_document',documentId,{bookletCode:booklet,questionCount:rendered.questionCount,containsOpticalForm:true});
    return new Response(rendered.bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${safeFileName(document.title)}-${booklet}.pdf"`,'Cache-Control':'private, no-store','X-Anunex-Booklet':booklet,'X-Anunex-Optical-Form':'included','X-Content-Type-Options':'nosniff'}});
  }catch(error){if(error instanceof StudioPrintError)return json({ok:false,error:{code:error.code,message:error.message}},409);console.error('Studio PDF generation failed',error);return json({ok:false,error:{code:'PDF_GENERATION_FAILED',message:'Sınav PDF dosyası üretilemedi.'}},500)}
}

/** A017: booklet branding from the document's saved choices plus the institution's own name and logo. */
export function studioBrandingPrefs(value:unknown):{showAnunex:boolean;showNibiru:boolean;useInstitution:boolean}{
  const v:any=value&&typeof value==='object'?value:{};
  return {showAnunex:v.showAnunex!==false,showNibiru:v.showNibiru!==false,useInstitution:v.useInstitution!==false};
}
export async function studioBranding(env:Env,document:any):Promise<StudioBranding>{
  let config:any={};try{config=JSON.parse(document.config_json||'{}')}catch{}
  const prefs=studioBrandingPrefs(config.branding);
  let institutionName:string|null=null,institutionLogo:Uint8Array|null=null;
  if(prefs.useInstitution&&document.institution_id){
    const inst=await one<any>(env.DB.prepare('SELECT name FROM institutions WHERE id=?').bind(document.institution_id)).catch(()=>null);
    institutionName=typeof inst?.name==='string'&&inst.name.trim()?inst.name.trim():null;
    const brand=await one<any>(env.DB.prepare('SELECT logo_r2_key FROM campus_branding WHERE institution_id=?').bind(document.institution_id)).catch(()=>null);
    if(brand?.logo_r2_key){const object=await env.FILES.get(brand.logo_r2_key);if(object)institutionLogo=new Uint8Array(await object.arrayBuffer());}
  }
  return {showAnunex:prefs.showAnunex,showNibiru:prefs.showNibiru,institutionName,institutionLogo};
}

/** A017: institution print logo (PNG/JPEG, ≤1 MB) used in Studio booklet headers. */
async function studioLogo(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER'].includes(user.role))return forbidden('Kurum logosunu yalnız yönetici değiştirebilir.');
  const u=new URL(request.url);const inst=userInstitution(user,u.searchParams.get('institutionId'));if(!inst)return badRequest('Kurum kapsamı gereklidir.');
  if(request.method==='GET'){
    const inst_row=await one<any>(env.DB.prepare('SELECT name FROM institutions WHERE id=?').bind(inst));
    const brand=await one<any>(env.DB.prepare('SELECT logo_r2_key FROM campus_branding WHERE institution_id=?').bind(inst));
    return json({ok:true,institutionId:inst,institutionName:inst_row?.name??null,hasLogo:!!brand?.logo_r2_key});
  }
  if(request.method==='DELETE'){
    await env.DB.prepare('UPDATE campus_branding SET logo_r2_key=NULL,updated_at=CURRENT_TIMESTAMP WHERE institution_id=?').bind(inst).run();
    await audit(env.DB,user.id,inst,'STUDIO_LOGO_REMOVED','institution',inst,{});
    return json({ok:true,hasLogo:false});
  }
  if(request.method!=='POST')return json({ok:false,error:{code:'METHOD_NOT_ALLOWED',message:'Desteklenmeyen işlem.'}},405);
  const form=await request.formData().catch(()=>null);const file=form?.get('file');
  if(!(file instanceof File))return badRequest('Logo dosyası gereklidir.','LOGO_REQUIRED');
  if(file.size>1024*1024)return badRequest('Logo 1 MB sınırını aşamaz.','LOGO_TOO_LARGE');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const isPng=bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47,isJpg=bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
  if(!isPng&&!isJpg)return badRequest('Logo PNG veya JPEG olmalıdır.','LOGO_FORMAT');
  const key=`branding/${inst}/print-logo-${Date.now()}.${isPng?'png':'jpg'}`;
  await env.FILES.put(key,bytes,{httpMetadata:{contentType:isPng?'image/png':'image/jpeg',cacheControl:'private, no-store'}});
  await env.DB.prepare(`INSERT INTO campus_branding(institution_id,logo_r2_key,enabled,updated_at) VALUES(?,?,0,CURRENT_TIMESTAMP) ON CONFLICT(institution_id) DO UPDATE SET logo_r2_key=excluded.logo_r2_key,updated_at=CURRENT_TIMESTAMP`).bind(inst,key).run();
  await audit(env.DB,user.id,inst,'STUDIO_LOGO_UPLOADED','institution',inst,{bytes:bytes.byteLength,format:isPng?'PNG':'JPEG'});
  return json({ok:true,hasLogo:true});
}

/** A017: teacher-facing answer key, never inside the student booklet; staff only. */
async function studioAnswerKey(env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER'].includes(user.role))return forbidden('Cevap anahtarı yalnız yetkili personel içindir.');
  const document=await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(documentId));
  if(!document)return notFound('Sınav taslağı bulunamadı.');
  if(user.role!=='SUPER_ADMIN'&&document.institution_id!==user.institution_id)return forbidden();
  if(user.role==='TEACHER'&&document.created_by!==user.id)return forbidden('Öğretmen yalnızca kendi ürettiği sınavın anahtarını indirebilir.');
  try{
    const rendered=await renderStudioAnswerKey(env,documentId,await studioBranding(env,document));
    await audit(env.DB,user.id,document.institution_id,'STUDIO_ANSWER_KEY_DOWNLOADED','studio_document',documentId,{booklets:Object.keys(rendered.booklets)});
    return new Response(rendered.bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${safeFileName(document.title)}-cevap-anahtari.pdf"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }catch(error){if(error instanceof StudioPrintError)return json({ok:false,error:{code:error.code,message:error.message}},409);console.error('Studio answer key failed',error);return json({ok:false,error:{code:'PDF_GENERATION_FAILED',message:'Cevap anahtarı üretilemedi.'}},500)}
}

async function studioOpticalTemplate(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;const document=await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(documentId));if(!document)return notFound('Sınav taslağı bulunamadı.');if(user.role!=='SUPER_ADMIN'&&document.institution_id!==user.institution_id)return forbidden();const booklet=(new URL(request.url).searchParams.get('booklet')||'A').toUpperCase();const asset=await one<any>(env.DB.prepare(`SELECT metadata_json,file_name FROM studio_document_assets WHERE document_id=? AND booklet_code=? AND asset_type='QUESTION_PDF'`).bind(documentId,booklet));if(!asset)return notFound('Önce ilgili kitapçığın PDF dosyası üretilmelidir.');const template=parseJson<any>(asset.metadata_json,{});if(!template?.optical)return json({ok:false,error:{code:'NO_OPTICAL_FORM',message:'Bu belge optiksiz PDF olarak üretildi; telefonla okutulamaz.'}},409);return json({ok:true,documentId,booklet,template});
}

async function submitStudioOptical(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER'].includes(user.role))return forbidden();
  const document=await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(documentId));if(!document)return notFound('Sınav taslağı bulunamadı.');
  if(user.role!=='SUPER_ADMIN'&&document.institution_id!==user.institution_id)return forbidden();
  if(user.role==='TEACHER'&&document.created_by!==user.id)return forbidden('Öğretmen yalnızca kendi ürettiği sınavı okutabilir.');
  const b=await requestBody(request);const sid=String(b.studentId||'').trim();const student=await scopedStudentId(env,user,sid);if(!student)return forbidden('Bu öğrenci için optik okuma yetkiniz yok.');
  // A018: the result must belong to a student actively enrolled in the document's institution (Super Admin included).
  if(!document.institution_id||!await one<any>(env.DB.prepare(`SELECT 1 ok FROM student_enrollments WHERE student_id=? AND institution_id=? AND status='ACTIVE' LIMIT 1`).bind(student,document.institution_id)))return forbidden('Öğrenci bu belgenin kurumunda kayıtlı değil.');
  const booklet=String(b.booklet||'A').toUpperCase();if(!['A','B'].includes(booklet))return badRequest('Kitapçık A veya B olmalıdır.','INVALID_BOOKLET');
  // A018: the booklet bubble read from the sheet must agree with the template used to scan it.
  const bookletDecision=decideBooklet(booklet,b.readBooklet,b.confirmBooklet);
  if(!bookletDecision.ok)return json({ok:false,error:{code:bookletDecision.code,message:bookletDecision.message}},bookletDecision.status);
  const rows=await all<any>(env.DB.prepare(`SELECT q.id,q.correct_answer FROM studio_document_items i JOIN question_bank q ON q.id=i.question_id WHERE i.document_id=? AND i.booklet_code=? ORDER BY i.sort_order`).bind(documentId,booklet));
  const evaluation=evaluateSheet(rows,b.answers);
  if(!evaluation.ok)return json({ok:false,error:{code:evaluation.code,message:evaluation.message}},evaluation.status);
  const runId=`asr_qpool_${documentId}_${student}`;
  const existing=await one<any>(env.DB.prepare('SELECT score,booklet_code,completed_at FROM assessment_runs WHERE id=?').bind(runId));
  const replace=decideReplace(existing,b.replace,b.replaceReason);
  if(!replace.ok)return json({ok:false,error:{code:replace.code,message:replace.message,details:{previous:replace.previous}}},replace.status);
  if(replace.replacing)await env.DB.prepare('UPDATE assessment_runs SET booklet_code=? WHERE id=?').bind(booklet,runId).run();
  await recordAssessmentRun(env.DB,{id:runId,institutionId:document.institution_id,studentId:student,sourceType:'QUESTION_BANK',sourceId:documentId,deliveryMode:'OPTICAL',bookletCode:booklet,score:evaluation.score,metadata:{studioDocumentId:documentId,title:document.title,bookletCode:booklet,questionCount:evaluation.total,readBooklet:typeof b.readBooklet==='string'?b.readBooklet:null,bookletConfirmedByTeacher:b.confirmBooklet===true},responses:evaluation.responses});
  await audit(env.DB,user.id,document.institution_id,replace.replacing?'STUDIO_OPTICAL_REPLACED':'STUDIO_OPTICAL_SUBMITTED','studio_document',documentId,{studentId:student,bookletCode:booklet,questionCount:evaluation.total,score:evaluation.score,blank:evaluation.blank,...(replace.replacing?{previousScore:existing?.score??null,previousBooklet:existing?.booklet_code??null,reason:String(b.replaceReason).trim().slice(0,300)}:{})});
  return json({ok:true,runId,score:evaluation.score,correct:evaluation.correct,blank:evaluation.blank,total:evaluation.total,booklet,replaced:replace.replacing});
}

async function submitFoyAttempt(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'LEARNING_GRAPH');if(gate)return gate;
  if(user.role!=='STUDENT'||!user.student_id)return forbidden('Föy çözümü yalnızca öğrenci hesabından gönderilebilir.');
  const b=await requestBody(request);const assignmentId=String(b.assignmentId||'').trim();if(!assignmentId)return badRequest('Föy ataması gereklidir.','ASSIGNMENT_REQUIRED');
  // A060: one implementation for online homework and this endpoint (first submission is the evidence, A054)
  return submitHomeworkAnswers(env,user,assignmentId,(b.answers&&typeof b.answers==='object')?b.answers:{});
}

async function importExternalAssessment(request:Request,env:Env,user:AuthUser):Promise<Response>{
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER'].includes(user.role))return forbidden();const b=await requestBody(request);const sid=String(b.studentId||'').trim();const key=String(b.externalKey||'').trim();const title=String(b.title||'').trim();const sourceLabel=String(b.sourceLabel||'').trim();if(!sid||!key||!title||!sourceLabel)return badRequest('Öğrenci, dış kaynak anahtarı, başlık ve kaynak adı gereklidir.');
  const scoped=await scopedStudentId(env,user,sid);if(!scoped)return forbidden('Bu öğrenci için dış kaynak sonucu girme yetkiniz yok.');const enrollment=await one<any>(env.DB.prepare(`SELECT institution_id FROM student_enrollments WHERE student_id=? AND status='ACTIVE' ORDER BY created_at DESC LIMIT 1`).bind(sid));if(!enrollment)return notFound('Aktif öğrenci kaydı bulunamadı.');
  if(user.role==='TEACHER'&&(!b.subjectId||!await teacherHasSubject(env,user,String(b.subjectId))))return forbidden('Bu ders için dış kaynak sonucu girme yetkiniz yok.');
  const scoreRaw=Number(b.score);const score=scoreRaw>1?scoreRaw/100:scoreRaw;if(!Number.isFinite(score)||score<0||score>1)return badRequest('Dış kaynak puanı 0-1 veya 0-100 aralığında olmalıdır.');
  const existing=await one<any>(env.DB.prepare('SELECT id FROM external_assessment_records WHERE institution_id=? AND student_id=? AND external_key=?').bind(enrollment.institution_id,sid,key));if(existing)return json({ok:true,recordId:existing.id,duplicate:true});
  const recordId=uuid('ext');await env.DB.prepare(`INSERT INTO external_assessment_records(id,institution_id,student_id,external_key,source_label,title,subject_id,score,correct_count,wrong_count,blank_count,observed_at,imported_by,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(recordId,enrollment.institution_id,sid,key,sourceLabel,title,b.subjectId||null,score,b.correctCount==null?null:Number(b.correctCount),b.wrongCount==null?null:Number(b.wrongCount),b.blankCount==null?null:Number(b.blankCount),b.observedAt||new Date().toISOString(),user.id,JSON.stringify({externalKey:key,sourceLabel})).run();
  const responses=Array.isArray(b.responses)?b.responses.filter((x:any)=>x&&x.questionId).map((x:any)=>({questionId:String(x.questionId),selectedAnswer:x.selectedAnswer||null,isCorrect:x.isCorrect==null?null:Boolean(x.isCorrect),sourceChannel:'IMPORT' as const})):[];const runId=`asr_external_${recordId}`;await recordAssessmentRun(env.DB,{id:runId,institutionId:enrollment.institution_id,studentId:sid,sourceType:'EXTERNAL',sourceId:recordId,deliveryMode:'DIGITAL',score,metadata:{title,sourceLabel,subjectId:b.subjectId||null,observedAt:b.observedAt||null},responses});await audit(env.DB,user.id,enrollment.institution_id,'EXTERNAL_ASSESSMENT_IMPORTED','external_assessment',recordId,{sourceLabel,score});return json({ok:true,recordId,runId,score},201);
}

async function studio(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER'].includes(user.role))return forbidden('Sınav üretimi Süper Admin, kurum yöneticisi veya branş öğretmeni içindir.');const u=new URL(request.url);
  if(request.method==='GET'){const inst=userInstitution(user,u.searchParams.get('institutionId'));const rows=await all<any>(env.DB.prepare(`SELECT d.*,s.name subject_name,(SELECT COUNT(DISTINCT i.question_id) FROM studio_document_items i WHERE i.document_id=d.id) question_count,(SELECT GROUP_CONCAT(DISTINCT i.booklet_code) FROM studio_document_items i WHERE i.document_id=d.id) booklet_codes,CASE WHEN d.created_by=? THEN 1 ELSE 0 END is_mine,EXISTS(SELECT 1 FROM studio_document_favorites f WHERE f.user_id=? AND f.document_id=d.id) is_favorite FROM studio_documents d LEFT JOIN subjects s ON s.id=d.subject_id WHERE (? IS NULL OR d.institution_id=?) AND (?<>'TEACHER' OR d.created_by=?) ORDER BY d.created_at DESC LIMIT 200`).bind(user.id,user.id,inst,inst,user.role,user.id));return json({ok:true,documents:rows});}
  const b=await requestBody(request);if(!b.title||!b.documentType)return badRequest('Belge türü ve başlık gereklidir.');const inst=userInstitution(user,b.institutionId);if(!inst)return badRequest('Kurum kapsamı gereklidir.');if(user.role==='TEACHER'&&!await teacherHasSubject(env,user,b.subjectId||null))return forbidden('Bu ders için branş yetkiniz bulunmuyor.');
  const optionMode=String(b.optionMode||'MIXED').toUpperCase();if(!['FOUR','FIVE','MIXED'].includes(optionMode))return badRequest('Şık düzeni FOUR, FIVE veya MIXED olmalıdır.','INVALID_OPTION_MODE');
  if(String(b.deliveryMode||'PDF_OPTICAL').toUpperCase()==='PDF_OPTICAL'&&Number(b.questionCount||20)>STUDIO_OPTICAL_CAPACITY)return badRequest(`Telefon optiği en fazla ${STUDIO_OPTICAL_CAPACITY} soruyu okutabilir. Soru sayısını azaltın veya optiksiz PDF teslimi seçin.`,'OPTICAL_CAPACITY_EXCEEDED');
  const askedBooklets:string[]=Array.from(new Set<string>((Array.isArray(b.bookletCodes)?b.bookletCodes:String(b.bookletCodes||'A').split(',')).map((x:any)=>String(x).trim().toUpperCase()).filter(Boolean)));
  // P01: a booklet opens only when creation, key, preview, PDF and evaluation all support it (studio-booklets.ts).
  const unsupported=askedBooklets.filter(code=>!bookletUsable(code));if(unsupported.length)return badRequest(`${unsupported.join(', ')} kitapçığı henüz desteklenmiyor (oluşturma, cevap anahtarı, önizleme, PDF ve değerlendirme birlikte hazır değil). Kullanılabilir: ${USABLE_BOOKLETS.join(', ')}.`,'BOOKLET_UNSUPPORTED');
  const bookletCodes:string[]=askedBooklets.filter((x:string)=>['A','B'].includes(x));if(!bookletCodes.length)return badRequest('En az bir kitapçık seçilmelidir.','BOOKLET_REQUIRED');
  const id=uuid('std');const count=Math.max(1,Math.min(200,Number(b.questionCount||20)));
  const year=parseAcademicYear(b.academicYear);if(!year.ok)return badRequest('Eğitim yılı 2027-2028 biçiminde olmalıdır.','INVALID_ACADEMIC_YEAR');const academicYear=year.value;
  const outcomeCodes=parseOutcomeCodes(b.outcomeCodes);
  if(outcomeCodes.length>MAX_OUTCOMES)return badRequest(`En fazla ${MAX_OUTCOMES} kazanım kodu seçilebilir.`,'TOO_MANY_OUTCOMES');
  const input:SelectionInput={institutionId:inst,gradeLevel:b.gradeLevel?Number(b.gradeLevel):null,subjectId:b.subjectId||null,academicYear,optionMode:optionMode as any,outcomeCodes,teacherUserId:user.role==='TEACHER'?user.id:null};
  if(outcomeCodes.length){
    const ow=outcomeWhere(input,outcomeCodes.length);
    const known=await all<any>(env.DB.prepare(`SELECT DISTINCT o.code FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE ${ow.clause}`).bind(...ow.params));
    const missing=outcomeCodes.filter(code=>!known.some((r:any)=>r.code===code));
    if(missing.length)return badRequest(`Bu kazanım kodları seçilen sınıf/ders/yıl için doğrulanmış olarak bulunamadı: ${missing.join(', ')}`,'UNKNOWN_OUTCOME_CODES');
  }
  const {where,params:ps}=joinSteps(selectionSteps(input));const wh=[where];
  const requestedIds=Array.isArray(b.questionIds)?[...new Set((b.questionIds as unknown[]).filter((value):value is string=>typeof value==='string'&&Boolean(value.trim())))].slice(0,count):[];
  const requestedClause=requestedIds.length?` AND q.id IN (${requestedIds.map(()=>'?').join(',')})`:'';
  const mixParsed=parseDifficultyMix(b.difficultyMix);if(!mixParsed.ok)return badRequest(mixParsed.message,'INVALID_DIFFICULTY_MIX');const difficultyMix=requestedIds.length?null:mixParsed.value;
  let qs:any[];const groups=await stemGroupsInstalled(env);const ungrouped=groups?' AND q.stem_group_id IS NULL':'';
  if(difficultyMix){
    const targets=bandTargets(count,difficultyMix);
    const stock=Object.fromEntries((await all<any>(env.DB.prepare(`SELECT ${BAND_SQL} band,COUNT(*) n FROM question_bank q WHERE ${wh.join(' AND ')} GROUP BY 1`).bind(...ps))).map((r:any)=>[r.band,Number(r.n)]));
    const shortage=bandShortage(targets,stock);if(shortage)return badRequest(shortage,'INSUFFICIENT_DIFFICULTY_POOL');
    // P01: a random draw never takes part of a stem group; grouped questions come in only by explicit choice.
    qs=[];for(const band of BANDS){if(!targets[band])continue;qs.push(...await all<any>(env.DB.prepare(`SELECT q.id FROM question_bank q WHERE ${wh.join(' AND ')}${ungrouped} AND ${BAND_SQL}=? ORDER BY RANDOM() LIMIT ?`).bind(...ps,band,targets[band])));}
    for(let i=qs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[qs[i],qs[j]]=[qs[j],qs[i]];}
  }else if(requestedIds.length){
    // P01: an explicit list keeps the user's order exactly; nothing is shuffled.
    const found=new Set((await all<any>(env.DB.prepare(`SELECT q.id FROM question_bank q WHERE ${wh.join(' AND ')}${requestedClause}`).bind(...ps,...requestedIds))).map((r:any)=>r.id));
    qs=requestedIds.filter(id=>found.has(id)).map(id=>({id}));
  }else qs=await all<any>(env.DB.prepare(`SELECT q.id FROM question_bank q WHERE ${wh.join(' AND ')}${ungrouped} ORDER BY RANDOM() LIMIT ?`).bind(...ps,count));
  if(qs.length<count)return badRequest(`İstenen ${count} soruya uygun soru havuzu bulunamadı; yalnız ${qs.length} soru seçilebildi.`,'INSUFFICIENT_QUESTION_POOL');
  const grouping=await stemGrouping(env,qs.map((q:any)=>q.id));if(grouping instanceof Response)return grouping;const hasGroups=grouping.ordered.some(q=>q.groupId);
  const config={...b,difficultyMix,difficultySource:difficultyMix?'EDITORIAL_ESTIMATE':null,branding:studioBrandingPrefs(b.branding),bookletCodes,optionMode,academicYear,outcomeCodes,deliveryMode:String(b.deliveryMode||'PDF_OPTICAL').toUpperCase(),sourceTypes:Array.isArray(b.sourceTypes)?b.sourceTypes:['QUESTION_BANK']};
  const statements:D1PreparedStatement[]=[env.DB.prepare(`INSERT INTO studio_documents(id,institution_id,created_by,document_type,title,grade_level,subject_id,status,config_json) VALUES(?,?,?,?,?,?,?,'DRAFT',?)`).bind(id,inst,user.id,b.documentType,b.title,b.gradeLevel||null,b.subjectId||null,JSON.stringify(config))];
  for(const code of bookletCodes){const ordered:string[]=hasGroups?await bookletOrder(id,code,grouping.ordered):(code==='B'?[...qs].reverse():qs).map((q:any)=>q.id);ordered.forEach((qid,index)=>statements.push(env.DB.prepare(`INSERT INTO studio_document_items(document_id,question_id,booklet_code,sort_order) VALUES(?,?,?,?)`).bind(id,qid,code,index+1)));}
  await env.DB.batch(statements);await audit(env.DB,user.id,inst,'STUDIO_DOCUMENT_CREATED','studio_document',id,{selectedQuestions:qs.length,bookletCodes,optionMode,deliveryMode:config.deliveryMode});return json({ok:true,id,selectedQuestions:qs.length,requestedQuestions:count,bookletCodes,optionMode},201);
}

/**
 * P01: stem-group facts for an ordered list of question ids — each grouped question's group and position, and an
 * error response when a group is split, partial, reordered, or carries shared text the booklet cannot print yet.
 * A failed lookup is an error, never "no groups".
 */
async function stemGrouping(env:Env,ids:string[]):Promise<{ordered:OrderedQuestion[]}|Response>{
  if(!ids.length)return {ordered:[]};
  if(!await stemGroupsInstalled(env))return {ordered:ids.map(id=>({id}))};
  const marks=ids.map(()=>'?').join(',');
  const rows=await all<any>(env.DB.prepare(`SELECT id,stem_group_id,stem_group_order FROM question_bank WHERE id IN (${marks})`).bind(...ids));
  const info=new Map(rows.map((r:any)=>[r.id,r]));
  const ordered:OrderedQuestion[]=ids.map(id=>({id,groupId:info.get(id)?.stem_group_id||null,groupOrder:info.get(id)?.stem_group_order??null}));
  const groups=[...new Set(ordered.map(q=>q.groupId).filter(Boolean))] as string[];
  if(!groups.length)return {ordered};
  const gm=groups.map(()=>'?').join(',');
  // P03: a shared text is printed with its questions, but only once it is approved (human-approval gate).
  const shared=await all<any>(env.DB.prepare(`SELECT id FROM question_stem_groups WHERE id IN (${gm}) AND length(trim(coalesce(shared_stem_text,'')))>0 AND review_status<>'APPROVED'`).bind(...groups));
  if(shared.length)return json({ok:false,error:{code:'STEM_GROUP_NOT_APPROVED',message:'Ortak kök metni henüz onaylanmamış bir soru grubu seçildi; metin onaylanmadan bu grup kullanılamaz.'}},409);
  const members=await all<any>(env.DB.prepare(`SELECT id,stem_group_id FROM question_bank WHERE stem_group_id IN (${gm}) AND review_status<>'ARCHIVED' ORDER BY stem_group_id,stem_group_order,id`).bind(...groups));
  const expected=new Map<string,string[]>();for(const m of members)(expected.get(m.stem_group_id)||expected.set(m.stem_group_id,[]).get(m.stem_group_id)!).push(m.id);
  const problem=checkGroupIntegrity(ordered,expected);
  if(problem)return json({ok:false,error:{code:'STEM_GROUP_INTEGRITY',message:problem}},409);
  return {ordered};
}

/** P02: the print check for a document (every blocker and warning, named per question and what to fix). */
async function studioCheck(env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const document=await studioDocForStaff(env,user,documentId);if(document instanceof Response)return document;
  const {plans:_plans,...check}=await studioPrintCheck(env,document,await studioBranding(env,document));
  return json({ok:true,check});
}
/** P02: the page plan the PDF will use, for the preview; same layout function as the PDF. */
async function studioLayoutPlan(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const document=await studioDocForStaff(env,user,documentId);if(document instanceof Response)return document;
  const booklet=(new URL(request.url).searchParams.get('booklet')||'A').toUpperCase();if(!bookletUsable(booklet))return badRequest(`Kitapçık ${USABLE_BOOKLETS.join(' veya ')} olmalıdır.`,'INVALID_BOOKLET');
  const settings=documentLayoutSettings(document);if(!settings.ok)return json({ok:false,error:{code:'LAYOUT_INVALID',message:'Kayıtlı sayfa düzeni geçersiz.',details:settings.errors}},409);
  try{const out=await layoutStudioBooklet(env,documentId,booklet,await studioBranding(env,document),settings.value);return json({ok:true,booklet,revision:await studioRevision(env,document),settings:settings.value,plan:out.plan});}
  catch(error){if(error instanceof StudioPrintError)return json({ok:false,error:{code:error.code,message:error.message}},409);throw error;}
}
/** P02: save validated, versioned page settings; printed PDFs become stale and are dropped. */
async function studioSaveLayout(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const document=await studioDocForStaff(env,user,documentId);if(document instanceof Response)return document;
  const b=await requestBody(request);const parsed=normalizeLayoutSettings(b.settings);
  if(!parsed.ok)return json({ok:false,error:{code:parsed.errors[0].code,message:parsed.errors[0].message,details:parsed.errors}},400);
  let config:any={};try{config=JSON.parse(document.config_json||'{}');}catch{}
  const printed=Number((await one<any>(env.DB.prepare(`SELECT COUNT(*) n FROM studio_document_assets WHERE document_id=? AND asset_type='QUESTION_PDF'`).bind(documentId)))?.n||0);
  await env.DB.batch([
    env.DB.prepare(`UPDATE studio_documents SET config_json=?,pdf_r2_key=NULL,status=CASE WHEN status='READY' THEN 'DRAFT' ELSE status END,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(JSON.stringify({...config,layout:parsed.value}),documentId),
    env.DB.prepare(`DELETE FROM studio_document_assets WHERE document_id=? AND asset_type='QUESTION_PDF'`).bind(documentId),
  ]);
  await audit(env.DB,user.id,document.institution_id,'STUDIO_LAYOUT_CHANGED','studio_document',documentId,{settings:parsed.value,invalidatedPdfs:printed});
  return json({ok:true,settings:parsed.value,invalidatedPdfs:printed});
}

/** P01: the user reorders booklet A; every other booklet is rebuilt from the persistent ids. Locked once results exist. */
async function studioOrder(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const document=await studioDocForStaff(env,user,documentId);if(document instanceof Response)return document;
  const state=await studioDocState(env,documentId);
  if(state.locked)return json({ok:false,error:{code:'STUDIO_LOCKED',message:`Bu sınavın ${state.results} öğrenci sonucu var; soru sırası artık değiştirilemez. Yeni bir taslak oluşturun.`}},409);
  const b=await requestBody(request);
  const ids:string[]=Array.isArray(b.questionIds)?b.questionIds.map(String):[];
  const current=await all<any>(env.DB.prepare(`SELECT question_id,booklet_code FROM studio_document_items WHERE document_id=? ORDER BY booklet_code,sort_order`).bind(documentId));
  const inA=current.filter((r:any)=>r.booklet_code==='A').map((r:any)=>r.question_id);
  if(!inA.length)return badRequest('Bu belgede A kitapçığı yok.','BOOKLET_A_MISSING');
  if(ids.length!==inA.length||new Set(ids).size!==ids.length||ids.some(id=>!inA.includes(id)))return badRequest('Sıralama listesi belgedeki sorularla uyuşmuyor; sayfayı yenileyin.','ORDER_MISMATCH');
  const grouping=await stemGrouping(env,ids);if(grouping instanceof Response)return grouping;
  const booklets=[...new Set(current.map((r:any)=>String(r.booklet_code)))];
  const statements:D1PreparedStatement[]=[env.DB.prepare('DELETE FROM studio_document_items WHERE document_id=?').bind(documentId)];
  for(const code of booklets){const ordered=await bookletOrder(documentId,code,grouping.ordered);ordered.forEach((qid,index)=>statements.push(env.DB.prepare(`INSERT INTO studio_document_items(document_id,question_id,booklet_code,sort_order) VALUES(?,?,?,?)`).bind(documentId,qid,code,index+1)));}
  statements.push(env.DB.prepare(`DELETE FROM studio_document_assets WHERE document_id=? AND asset_type='QUESTION_PDF'`).bind(documentId));
  statements.push(env.DB.prepare(`UPDATE studio_documents SET pdf_r2_key=NULL,status='DRAFT',updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(documentId));
  await env.DB.batch(statements);
  await audit(env.DB,user.id,document.institution_id,'STUDIO_ORDER_CHANGED','studio_document',documentId,{questionCount:ids.length,booklets,invalidatedPdfs:state.printed});
  return json({ok:true,questionIds:ids,booklets,invalidatedPdfs:state.printed});
}

/** A083: what the Studio form may choose from, with approved stock counted by the same filters creation uses. */
async function studioCatalog(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER'].includes(user.role))return forbidden('Sınav üretimi Süper Admin, kurum yöneticisi veya branş öğretmeni içindir.');
  const u=new URL(request.url),q=u.searchParams;const inst=userInstitution(user,q.get('institutionId'));if(!inst)return badRequest('Kurum kapsamı gereklidir.');
  const year=parseAcademicYear(q.get('academicYear'));if(!year.ok)return badRequest('Eğitim yılı 2027-2028 biçiminde olmalıdır.','INVALID_ACADEMIC_YEAR');
  const optionMode=String(q.get('optionMode')||'MIXED').toUpperCase();const outcomeCodes=parseOutcomeCodes(q.get('outcomeCodes')).slice(0,MAX_OUTCOMES);
  const gradeLevel=Number(q.get('gradeLevel'))||null,subjectId=q.get('subjectId')||null,requested=Math.max(1,Math.min(200,Number(q.get('questionCount'))||20));
  const input:SelectionInput={institutionId:inst,gradeLevel,subjectId,academicYear:year.value,optionMode:optionMode as any,outcomeCodes,teacherUserId:user.role==='TEACHER'?user.id:null};
  const steps=selectionSteps(input);const count=async(list:typeof steps)=>{const j=joinSteps(list);return Number((await one<any>(env.DB.prepare(`SELECT COUNT(*) c FROM question_bank q WHERE ${j.where}`).bind(...j.params)))?.c||0);};
  const funnel:Array<{key:string;label:string;count:number}>=[];for(let i=0;i<steps.length;i++)funnel.push({key:steps[i].key,label:steps[i].label,count:await count(steps.slice(0,i+1))});
  let subjects:any[]=[],outcomes:any[]=[];
  if(gradeLevel){
    const j=joinSteps(steps.filter(s=>s.key!=='subject'&&s.key!=='outcomes'));
    subjects=await all<any>(env.DB.prepare(`SELECT s.id,s.name,s.code,(SELECT COUNT(*) FROM question_bank q WHERE q.subject_id=s.id AND ${j.where}) approved FROM subjects s WHERE s.active=1 AND (EXISTS(SELECT 1 FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.subject_id=s.id AND o.grade_level=? AND o.active=1 AND cv.verified=1 AND (? IS NULL OR cv.academic_year=?)) OR EXISTS(SELECT 1 FROM question_bank q WHERE q.subject_id=s.id AND ${j.where})) ${user.role==='TEACHER'?"AND s.id IN (SELECT ta.subject_id FROM teacher_assignments ta WHERE ta.user_id=? AND ta.institution_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT')":''} ORDER BY s.name`).bind(...j.params,gradeLevel,year.value,year.value,...j.params,...(user.role==='TEACHER'?[user.id,inst]:[])));
  }
  if(gradeLevel&&subjectId){
    const j=joinSteps(steps.filter(s=>s.key!=='outcomes'));
    outcomes=await all<any>(env.DB.prepare(`SELECT o.code,o.title,COALESCE(o.unit,'Ünite belirtilmemiş') unit,COALESCE(o.topic,'Konu belirtilmemiş') topic,cv.academic_year academicYear,(SELECT COUNT(DISTINCT q.id) FROM question_bank q JOIN question_learning_links l ON l.question_id=q.id WHERE o.id=substr(l.node_id,4) AND ${j.where}) approved FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.active=1 AND cv.verified=1 AND COALESCE(o.node_type,'OUTCOME') IN ('OUTCOME','SUB_OUTCOME') AND o.grade_level=? AND o.subject_id=? AND (? IS NULL OR cv.academic_year=?) ORDER BY cv.academic_year DESC,o.unit,o.topic,o.code LIMIT 600`).bind(...j.params,gradeLevel,subjectId,year.value,year.value));
  }
  const available=funnel.length?funnel[funnel.length-1].count:0;
  const all3=joinSteps(steps);const bandRows=await all<any>(env.DB.prepare(`SELECT ${BAND_SQL} band,COUNT(*) n FROM question_bank q WHERE ${all3.where} GROUP BY 1`).bind(...all3.params));
  const bands=Object.fromEntries(BANDS.map(band=>[band,Number(bandRows.find((r:any)=>r.band===band)?.n||0)]));
  return json({ok:true,institutionId:inst,subjects,outcomes,funnel,available,requested,bands,difficultySource:'EDITORIAL_ESTIMATE',opticalCapacity:STUDIO_OPTICAL_CAPACITY,message:narrowingMessage(funnel,requested)});
}

/** A083.3: staff may open a Studio document they can print; teachers only their own. */
async function studioDocForStaff(env:Env,user:AuthUser,documentId:string):Promise<any|Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER'].includes(user.role))return forbidden('Sınav önizlemesi yalnız yetkili personel içindir.');
  const document=await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(documentId));
  if(!document)return notFound('Sınav taslağı bulunamadı.');
  if(user.role!=='SUPER_ADMIN'&&document.institution_id!==user.institution_id)return forbidden();
  if(user.role==='TEACHER'&&document.created_by!==user.id)return forbidden('Öğretmen yalnızca kendi ürettiği sınavı düzenleyebilir.');
  return document;
}
async function studioDocState(env:Env,documentId:string){
  const runs=Number((await one<any>(env.DB.prepare(`SELECT COUNT(*) n FROM assessment_runs WHERE source_type='QUESTION_BANK' AND source_id=?`).bind(documentId)))?.n||0);
  const printed=Number((await one<any>(env.DB.prepare(`SELECT COUNT(*) n FROM studio_document_assets WHERE document_id=? AND asset_type='QUESTION_PDF'`).bind(documentId)))?.n||0);
  return {locked:runs>0,results:runs,printed:printed>0};
}
async function studioItems(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const document=await studioDocForStaff(env,user,documentId);if(document instanceof Response)return document;
  const booklet=(new URL(request.url).searchParams.get('booklet')||'A').toUpperCase();if(!bookletUsable(booklet))return badRequest(`Kitapçık ${USABLE_BOOKLETS.join(' veya ')} olmalıdır.`,'INVALID_BOOKLET');
  const rows=await all<any>(env.DB.prepare(`SELECT i.sort_order position,q.id,q.stem_text stem,q.options_json,q.correct_answer correctAnswer,q.solution_text solution,(SELECT a.external_url FROM question_assets a WHERE a.question_id=q.id AND a.asset_type='SOLUTION_VIDEO' AND a.approved=1 AND a.external_url LIKE 'https://%' ORDER BY a.created_at DESC LIMIT 1) solutionVideo,COALESCE(q.difficulty_band,'MEDIUM') band,(SELECT group_concat(o.code,', ') FROM question_learning_links l JOIN outcomes o ON o.id=substr(l.node_id,4) WHERE l.question_id=q.id) outcomes FROM studio_document_items i JOIN question_bank q ON q.id=i.question_id WHERE i.document_id=? AND i.booklet_code=? ORDER BY i.sort_order`).bind(documentId,booklet));
  // Owner, 25 Dec 2026: stem images were missing from the Test Hazırla preview (the PDF already printed them).
  const imageRows=rows.length?await all<any>(env.DB.prepare(`SELECT id,question_id,alt_text FROM question_assets WHERE asset_type='IMAGE' AND approved=1 AND r2_key IS NOT NULL AND COALESCE(placement,'STEM')='STEM' AND question_id IN (${rows.map(()=>'?').join(',')}) ORDER BY question_id,sort_order,id`).bind(...rows.map((r:any)=>r.id))).catch(()=>[] as any[]):[];
  const imagesOf=(qid:string)=>imageRows.filter((a:any)=>a.question_id===qid).map((a:any)=>({url:`/api/platform/questions/${encodeURIComponent(qid)}/assets/${encodeURIComponent(a.id)}`,alt:a.alt_text||'Soru görseli'}));
  const items=rows.map((r:any)=>{const opts=parseJson<any[]>(r.options_json,[]);return {position:r.position,id:r.id,stem:String(r.stem||''),images:imagesOf(r.id),options:(Array.isArray(opts)?opts:[]).map((o:any,i:number)=>typeof o==='string'?{label:'ABCDE'[i],text:o}:{label:String(o.label||'ABCDE'[i]),text:String(o.text??'')}),correctAnswer:r.correctAnswer,solution:r.solution||null,solutionVideo:r.solutionVideo||null,band:r.band,outcomes:r.outcomes||null};});
  // P03: the preview shows each approved shared text once, before its first question (as the PDF prints it).
  const {sharedPassages,passageRuns}=await import('./studio-booklets');const ids=items.map((x:any)=>x.id);const shared=await sharedPassages(env,ids);const runs=passageRuns(ids,shared.byQuestion);
  const withPassages=items.map((x:any,i:number)=>{const p=shared.byQuestion.get(x.id),r=p?runs.get(p.groupId):undefined;return p&&r&&r[0]===i+1?{...x,passage:{title:p.title,text:p.text,first:r[0],last:r[1]}}:shared.unapproved.includes(x.id)?{...x,passageUnapproved:true}:x;});
  return json({ok:true,booklet,items:withPassages,...await studioDocState(env,documentId)});
}
async function studioSwap(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const document=await studioDocForStaff(env,user,documentId);if(document instanceof Response)return document;
  const b=await requestBody(request);const current=String(b.questionId||'');if(!current)return badRequest('Değiştirilecek soru gereklidir.','QUESTION_REQUIRED');
  const state=await studioDocState(env,documentId);
  if(state.locked)return json({ok:false,error:{code:'STUDIO_LOCKED',message:`Bu sınavın ${state.results} öğrenci sonucu var; sorular artık değiştirilemez. Yeni bir taslak oluşturun.`}},409);
  const inDoc=await one<any>(env.DB.prepare('SELECT 1 ok FROM studio_document_items WHERE document_id=? AND question_id=? LIMIT 1').bind(documentId,current));if(!inDoc)return notFound('Soru bu belgede değil.');
  // P01: a question that shares a stem with others is never swapped alone.
  const groupsOn=await stemGroupsInstalled(env);
  const grouped=groupsOn?await one<any>(env.DB.prepare('SELECT stem_group_id FROM question_bank WHERE id=?').bind(current)):null;
  if(grouped?.stem_group_id)return json({ok:false,error:{code:'STEM_GROUP_SWAP',message:'Ortak köklü bir soru tek başına değiştirilemez.'}},409);
  let config:any={};try{config=JSON.parse(document.config_json||'{}');}catch{}
  const optionMode=['FOUR','FIVE','MIXED'].includes(String(config.optionMode))?config.optionMode:'MIXED';
  const input:SelectionInput={institutionId:document.institution_id,gradeLevel:document.grade_level?Number(document.grade_level):null,subjectId:document.subject_id||null,academicYear:typeof config.academicYear==='string'&&config.academicYear?config.academicYear:null,optionMode,teacherUserId:user.role==='TEACHER'?user.id:null};
  const j=joinSteps(selectionSteps(input));
  const linked=Number((await one<any>(env.DB.prepare('SELECT COUNT(*) n FROM question_learning_links WHERE question_id=?').bind(current)))?.n||0)>0;
  const sameBand=b.sameDifficulty!==false;
  const extra=[`q.id NOT IN (SELECT question_id FROM studio_document_items WHERE document_id=?)`,...(groupsOn?[`q.stem_group_id IS NULL`]:[])],ep:any[]=[documentId];
  if(linked){extra.push(`EXISTS(SELECT 1 FROM question_learning_links l2 WHERE l2.question_id=q.id AND l2.node_id IN (SELECT node_id FROM question_learning_links WHERE question_id=?))`);ep.push(current);}
  if(sameBand){extra.push(`${BAND_SQL}=(SELECT COALESCE(difficulty_band,'MEDIUM') FROM question_bank WHERE id=?)`);ep.push(current);}
  const replacement=await one<any>(env.DB.prepare(`SELECT q.id FROM question_bank q WHERE ${j.where} AND ${extra.join(' AND ')} ORDER BY RANDOM() LIMIT 1`).bind(...j.params,...ep));
  if(!replacement)return json({ok:false,error:{code:'NO_REPLACEMENT',message:`${linked?'Aynı kazanımda':'Aynı ders ve sınıfta'}${sameBand?' ve aynı zorlukta':''} kullanılabilir başka onaylı soru yok.`}},409);
  await env.DB.batch([
    env.DB.prepare('UPDATE studio_document_items SET question_id=? WHERE document_id=? AND question_id=?').bind(replacement.id,documentId,current),
    env.DB.prepare(`DELETE FROM studio_document_assets WHERE document_id=? AND asset_type='QUESTION_PDF'`).bind(documentId),
    env.DB.prepare(`UPDATE studio_documents SET pdf_r2_key=NULL,status='DRAFT',updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(documentId),
  ]);
  await audit(env.DB,user.id,document.institution_id,'STUDIO_QUESTION_SWAPPED','studio_document',documentId,{from:current,to:replacement.id,sameOutcome:linked,sameDifficulty:sameBand,invalidatedPdfs:state.printed});
  return json({ok:true,from:current,to:replacement.id,sameOutcome:linked,sameDifficulty:sameBand,invalidatedPdfs:state.printed});
}

const TEMPLATE_KINDS=['TOPIC_SCAN','PRACTICE_EXAM','HOMEWORK','REMEDIAL','OTHER'];
const TEMPLATE_FIELDS=['documentType','gradeLevel','subjectId','academicYear','outcomeCodes','questionCount','optionMode','bookletCodes','deliveryMode','difficultyMix'];
/** A083.4: a template stores form choices only — never questions — so creating from it re-runs every gate. */
async function studioTemplates(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER'].includes(user.role))return forbidden();
  const u=new URL(request.url);
  if(request.method==='GET'){const inst=userInstitution(user,u.searchParams.get('institutionId'));if(!inst)return json({ok:true,templates:[]});
    const rows=await all<any>(env.DB.prepare(`SELECT id,name,kind,shared,config_json,owner_user_id,created_at FROM studio_templates WHERE institution_id=? AND (owner_user_id=? OR shared=1) ORDER BY created_at DESC LIMIT 100`).bind(inst,user.id));
    return json({ok:true,templates:rows.map((r:any)=>({id:r.id,name:r.name,kind:r.kind,shared:!!r.shared,mine:r.owner_user_id===user.id,config:parseJson(r.config_json,{}),createdAt:r.created_at}))});}
  if(request.method!=='POST')return json({ok:false,error:{code:'METHOD_NOT_ALLOWED',message:'Bu yöntem desteklenmiyor.'}},405);
  const b=await requestBody(request);const inst=userInstitution(user,b.institutionId);if(!inst)return badRequest('Kurum kapsamı gereklidir.');
  const name=String(b.name||'').trim().slice(0,80);if(!name)return badRequest('Şablon adı gereklidir.','TEMPLATE_NAME_REQUIRED');
  const kind=String(b.kind||'OTHER').toUpperCase();if(!TEMPLATE_KINDS.includes(kind))return badRequest('Şablon türü geçersiz.','INVALID_TEMPLATE_KIND');
  const shared=b.shared===true&&user.role!=='TEACHER';
  const src=b.config&&typeof b.config==='object'?b.config:{};const config:any={};for(const k of TEMPLATE_FIELDS)if(src[k]!==undefined)config[k]=src[k];
  const count=(await one<any>(env.DB.prepare('SELECT COUNT(*) n FROM studio_templates WHERE institution_id=? AND owner_user_id=?').bind(inst,user.id)))?.n||0;if(Number(count)>=50)return badRequest('En fazla 50 şablon kaydedebilirsiniz; eskilerden birini silin.','TEMPLATE_LIMIT');
  const id=uuid('stt');await env.DB.prepare('INSERT INTO studio_templates(id,institution_id,owner_user_id,name,kind,shared,config_json) VALUES(?,?,?,?,?,?,?)').bind(id,inst,user.id,name,kind,shared?1:0,JSON.stringify(config)).run();
  return json({ok:true,id},201);
}
async function studioTemplateDelete(env:Env,user:AuthUser,id:string):Promise<Response>{
  const gate=await requireFeature(env,user,'STUDIO');if(gate)return gate;
  const row=await one<any>(env.DB.prepare('SELECT institution_id,owner_user_id FROM studio_templates WHERE id=?').bind(id));if(!row)return notFound('Şablon bulunamadı.');
  const may=row.owner_user_id===user.id||user.role==='SUPER_ADMIN'||(user.role==='INSTITUTION_MANAGER'&&row.institution_id===user.institution_id);if(!may)return forbidden('Bu şablonu yalnız sahibi veya kurum yöneticisi silebilir.');
  await env.DB.prepare('DELETE FROM studio_templates WHERE id=?').bind(id).run();return json({ok:true});
}
async function studioFavorite(request:Request,env:Env,user:AuthUser,documentId:string):Promise<Response>{
  const document=await studioDocForStaff(env,user,documentId);if(document instanceof Response)return document;
  if(request.method==='POST')await env.DB.prepare('INSERT OR IGNORE INTO studio_document_favorites(user_id,document_id) VALUES(?,?)').bind(user.id,documentId).run();
  else await env.DB.prepare('DELETE FROM studio_document_favorites WHERE user_id=? AND document_id=?').bind(user.id,documentId).run();
  return json({ok:true,favorite:request.method==='POST'});
}

async function physicalBridge(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'PHYSICAL_BRIDGE');if(gate)return gate;const u=new URL(request.url);const key=u.searchParams.get('key');if(request.method==='GET'){if(!key)return badRequest('QR/kitap anahtarı gereklidir.');const row=await one<any>(env.DB.prepare(`SELECT l.*,c.title content_title,c.grade_level,p.name publisher_name FROM physical_content_links l JOIN physical_content_items c ON c.id=l.content_item_id LEFT JOIN publishers p ON p.id=c.publisher_id WHERE l.external_key=? AND c.active=1`).bind(key));return row?json({ok:true,link:{...row,payload:parseJson(row.payload_json,{})}}):notFound('İçerik bağlantısı bulunamadı.');}if(user.role!=='SUPER_ADMIN')return forbidden();const b=await requestBody(request);if(!b.contentItemId||!b.externalKey)return badRequest('İçerik ve dış anahtar gereklidir.');const id=uuid('phy');await env.DB.prepare(`INSERT INTO physical_content_links(id,content_item_id,page_from,page_to,external_key,reference_type,reference_id,payload_json) VALUES(?,?,?,?,?,?,?,?)`).bind(id,b.contentItemId,b.pageFrom||null,b.pageTo||null,b.externalKey,b.referenceType||'TEST',b.referenceId||null,JSON.stringify(b.payload||{})).run();return json({ok:true,id},201);
}

async function videos(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'VIDEO_LIBRARY');if(gate)return gate;const u=new URL(request.url);if(request.method==='GET'){const rows=await all<any>(env.DB.prepare(`SELECT v.*,s.name subject_name,n.title node_title FROM learning_videos v LEFT JOIN subjects s ON s.id=v.subject_id LEFT JOIN learning_nodes n ON n.id=v.node_id WHERE v.active=1 AND (v.approved=1 OR ?='SUPER_ADMIN') AND (? IS NULL OR v.grade_level=?) AND (? IS NULL OR v.subject_id=?) ORDER BY v.created_at DESC LIMIT 300`).bind(user.role,u.searchParams.get('gradeLevel'),u.searchParams.get('gradeLevel'),u.searchParams.get('subjectId'),u.searchParams.get('subjectId')));return json({ok:true,videos:rows});}if(user.role!=='SUPER_ADMIN')return forbidden();const b=await requestBody(request);if(!b.url||!b.title)return badRequest('Video URL ve başlık gereklidir.');const id=uuid('vid');await env.DB.prepare(`INSERT INTO learning_videos(id,provider,external_id,url,title,grade_level,subject_id,node_id,duration_seconds,approved) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(id,b.provider||'YOUTUBE',b.externalId||null,b.url,b.title,b.gradeLevel||null,b.subjectId||null,b.nodeId||null,b.durationSeconds||null,b.approved?1:0).run();return json({ok:true,id},201);
}

export function gameXpForScore(scoreValue:unknown){const score=Math.max(0,Math.min(100,Math.round(Number(scoreValue)||0)));return{score,xp:10+Math.round(score/20)*5}}

async function games(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'GAMES');if(gate)return gate;const u=new URL(request.url);const sid=await scopedStudentId(env,user,u.searchParams.get('studentId'));if(!sid)return forbidden();
  const enrollment=await one<any>(env.DB.prepare(`SELECT grade_level FROM student_enrollments WHERE student_id=? AND status='ACTIVE' ORDER BY created_at DESC LIMIT 1`).bind(sid));const grade=Number(enrollment?.grade_level||0);
  if(request.method==='GET'){
    const profile=await one<any>(env.DB.prepare(`SELECT * FROM gamification_profiles WHERE student_id=?`).bind(sid));const achievements=await all<any>(env.DB.prepare(`SELECT a.*,sa.earned_at FROM student_achievements sa JOIN achievements a ON a.id=sa.achievement_id WHERE sa.student_id=? ORDER BY sa.earned_at DESC`).bind(sid));const catalog=grade?await all<any>(env.DB.prepare(`SELECT game_code code,title,description,game_type,subject_code FROM educational_game_catalog WHERE active=1 AND ? BETWEEN min_grade AND max_grade ORDER BY sort_order,title`).bind(grade)):[];return json({ok:true,profile:profile||{student_id:sid,xp:0,level:1,streak_days:0},achievements,games:catalog});
  }
  // A062: only the student records their own play. The game content is not linked to outcomes on the server, so a
  // client-sent outcome (nodeId) is not trusted: sessions are stored without one and never count as outcome evidence.
  if(user.role!=='STUDENT'||!user.student_id)return forbidden('Oyun oturumunu yalnız öğrenci kaydeder.');
  const b=await requestBody(request),gameCode=String(b.gameCode||'').trim();const catalog=grade?await one<any>(env.DB.prepare(`SELECT game_code FROM educational_game_catalog WHERE game_code=? AND active=1 AND ? BETWEEN min_grade AND max_grade`).bind(gameCode,grade)):null;if(!catalog)return badRequest('Bu oyun öğrencinin sınıf düzeyi için aktif değil.','GAME_NOT_AVAILABLE');const{score,xp}=gameXpForScore(b.score),duration=Math.max(1,Math.min(3600,Math.round(Number(b.durationSeconds||1))));const id=uuid('game');await env.DB.batch([env.DB.prepare(`INSERT INTO game_sessions(id,student_id,game_code,node_id,score,xp_earned,duration_seconds,payload_json) VALUES(?,?,?,?,?,?,?,?)`).bind(id,sid,gameCode,null,score,xp,duration,(p=>p.length<=2000?p:'{}')(JSON.stringify(b.payload&&typeof b.payload==='object'?b.payload:{}))),env.DB.prepare(`INSERT INTO gamification_profiles(student_id,xp,level,streak_days,last_activity_date,updated_at) VALUES(?,?,1,1,date('now'),CURRENT_TIMESTAMP) ON CONFLICT(student_id) DO UPDATE SET xp=xp+excluded.xp,level=1+CAST((xp+excluded.xp)/1000 AS INTEGER),streak_days=CASE WHEN last_activity_date=date('now','-1 day') THEN streak_days+1 WHEN last_activity_date=date('now') THEN streak_days ELSE 1 END,last_activity_date=date('now'),updated_at=CURRENT_TIMESTAMP`).bind(sid,xp)]);return json({ok:true,id,xpEarned:xp,score});
}

async function publishersApi(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'PUBLISHER');if(gate)return gate;const u=new URL(request.url);if(request.method==='GET'&&u.pathname.endsWith('/publishers')){if(user.role!=='SUPER_ADMIN')return forbidden();return json({ok:true,publishers:await all<any>(env.DB.prepare(`SELECT p.*,(SELECT COUNT(*) FROM exam_delivery_profiles e WHERE e.publisher_id=p.id) exam_count FROM publishers p WHERE p.active=1 ORDER BY p.name`))});}
  if(request.method==='POST'&&u.pathname.endsWith('/publishers')){if(user.role!=='SUPER_ADMIN')return forbidden();const b=await requestBody(request);if(!b.name||!b.code)return badRequest('Yayınevi adı ve kodu gereklidir.');const id=uuid('pub');await env.DB.prepare(`INSERT INTO publishers(id,name,code) VALUES(?,?,?)`).bind(id,b.name,String(b.code).toUpperCase()).run();return json({ok:true,id},201);}
  const m=u.pathname.match(/\/publishers\/([^/]+)\/analytics/);if(m){const publisherId=m[1];const allowed=user.role==='SUPER_ADMIN'||!!await one<any>(env.DB.prepare(`SELECT 1 ok FROM publisher_user_access WHERE publisher_id=? AND user_id=? AND active=1`).bind(publisherId,user.id));if(!allowed)return forbidden();const exams=await all<any>(env.DB.prepare(`SELECT e.id,e.title,e.exam_type,e.exam_date,p.result_freeze_status,p.snapshot_version,(SELECT COUNT(*) FROM exam_result_snapshots s WHERE s.exam_id=e.id AND s.snapshot_version=p.snapshot_version) participant_count,(SELECT COUNT(DISTINCT institution_id) FROM exam_result_snapshots s WHERE s.exam_id=e.id AND s.snapshot_version=p.snapshot_version) institution_count FROM exam_delivery_profiles p JOIN exams e ON e.id=p.exam_id WHERE p.publisher_id=? ORDER BY e.exam_date DESC LIMIT 100`).bind(publisherId));return json({ok:true,exams});}
  return notFound();
}

async function admissions(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'ADMISSIONS');if(gate)return gate;if(!['SUPER_ADMIN','INSTITUTION_MANAGER'].includes(user.role))return forbidden();const u=new URL(request.url);const inst=userInstitution(user,u.searchParams.get('institutionId'));
  if(request.method==='GET'){const rows=await all<any>(env.DB.prepare(`SELECT c.*,(SELECT COUNT(*) FROM admissions_candidates a WHERE a.campaign_id=c.id) candidate_count FROM admissions_campaigns c WHERE (? IS NULL OR c.institution_id=?) ORDER BY c.created_at DESC LIMIT 100`).bind(inst,inst));return json({ok:true,campaigns:rows});}const b=await requestBody(request);if(!inst||!b.title||!b.campaignType)return badRequest('Kurum, başlık ve kampanya türü gereklidir.');const id=uuid('adm');await env.DB.prepare(`INSERT INTO admissions_campaigns(id,institution_id,title,campaign_type,exam_id,starts_at,ends_at,status,config_json,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(id,inst,b.title,b.campaignType,b.examId||null,b.startsAt||null,b.endsAt||null,b.status||'DRAFT',JSON.stringify(b.config||{}),user.id).run();return json({ok:true,id},201);
}

async function guidance(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'GUIDANCE_TESTS');if(gate)return gate;const u=new URL(request.url);if(request.method==='GET'){const instruments=(await all<any>(env.DB.prepare(`SELECT * FROM guidance_instruments WHERE active=1 ORDER BY title`))).map(x=>({...x,questions:parseJson(x.questions_json,[]),scoring:parseJson(x.scoring_json,{})}));return json({ok:true,instruments});}const b=await requestBody(request);const sid=await scopedStudentId(env,user,b.studentId||null);if(!sid||!b.instrumentId)return badRequest('Öğrenci ve test gereklidir.');const inst=await one<any>(env.DB.prepare(`SELECT * FROM guidance_instruments WHERE id=? AND active=1`).bind(b.instrumentId));if(!inst)return notFound('Test bulunamadı.');const vals=Object.values(b.responses||{}).map(Number).filter(Number.isFinite);const avg=vals.length?vals.reduce((a,c)=>a+c,0)/vals.length:0;const result={score:Math.round(avg*20),answered:vals.length,interpretation:avg>=4?'Güçlü farkındalık':avg>=3?'Gelişen farkındalık':'Desteklenebilir alanlar var'};const id=uuid('grs');await env.DB.prepare(`INSERT INTO guidance_responses(id,instrument_id,student_id,response_json,result_json) VALUES(?,?,?,?,?)`).bind(id,b.instrumentId,sid,JSON.stringify(b.responses||{}),JSON.stringify(result)).run();return json({ok:true,id,result,disclaimer:inst.disclaimer});
}

async function board(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'BOARD');if(gate)return gate;if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER'].includes(user.role))return forbidden();const u=new URL(request.url);const inst=userInstitution(user,u.searchParams.get('institutionId'));if(request.method==='GET'){const rows=(await all<any>(env.DB.prepare(`SELECT * FROM board_sessions WHERE (? IS NULL OR institution_id=?) AND status<>'ARCHIVED' ORDER BY updated_at DESC LIMIT 100`).bind(inst,inst))).map(r=>({...r,state:parseJson(r.state_json,{})}));return json({ok:true,sessions:rows});}const b=await requestBody(request);if(!inst||!b.title)return badRequest('Kurum ve oturum başlığı gereklidir.');const id=uuid('brd');await env.DB.prepare(`INSERT INTO board_sessions(id,institution_id,class_id,created_by,title,state_json) VALUES(?,?,?,?,?,?)`).bind(id,inst,b.classId||null,user.id,b.title,JSON.stringify(b.state||{})).run();return json({ok:true,id},201);
}

async function campus(request:Request,env:Env,user:AuthUser):Promise<Response>{
  const gate=await requireFeature(env,user,'CAMPUS');if(gate)return gate;const u=new URL(request.url);const inst=userInstitution(user,u.searchParams.get('institutionId'));if(!inst)return badRequest('Kurum gereklidir.');if(!await canManageInstitution(env,user,inst))return forbidden();if(request.method==='GET'){const row=await one<any>(env.DB.prepare(`SELECT * FROM campus_branding WHERE institution_id=?`).bind(inst));return json({ok:true,campus:row||{institution_id:inst,enabled:0},brandingDeferred:true,routingAvailable:false});}const b=await requestBody(request);await env.DB.prepare(`INSERT INTO campus_branding(institution_id,subdomain,custom_domain,primary_color,secondary_color,welcome_text,enabled,updated_at) VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(institution_id) DO UPDATE SET subdomain=excluded.subdomain,custom_domain=excluded.custom_domain,primary_color=excluded.primary_color,secondary_color=excluded.secondary_color,welcome_text=excluded.welcome_text,enabled=excluded.enabled,updated_at=CURRENT_TIMESTAMP`).bind(inst,b.subdomain||null,b.customDomain||null,b.primaryColor||null,b.secondaryColor||null,b.welcomeText||null,0).run();return json({ok:true,brandingDeferred:true,routingAvailable:false,enabled:false,note:'Campus yönlendirmesi planlı; ayarlar kaydedildi ama etkinleştirilmedi.'});
}

async function overview(env:Env,user:AuthUser):Promise<Response>{
  const inst=user.institution_id;const counts:any={};for(const [key,sql] of Object.entries({questions:`SELECT COUNT(*) c FROM question_bank WHERE review_status<>'ARCHIVED'`,videos:`SELECT COUNT(*) c FROM learning_videos WHERE active=1`,recovery:`SELECT COUNT(*) c FROM recovery_plans WHERE status='ACTIVE'`,studio:`SELECT COUNT(*) c FROM studio_documents WHERE status<>'ARCHIVED'`,networks:`SELECT COUNT(*) c FROM institution_networks WHERE active=1`,publishers:`SELECT COUNT(*) c FROM publishers WHERE active=1`})){const r=await one<any>(env.DB.prepare(sql));counts[key]=Number(r?.c||0);}return json({ok:true,counts,institutionId:inst,externalPending:{whatsapp:true,appStores:true,liveMeetingProvider:true,finalBranding:true}});
}

export async function handlePlatformApi(request:Request,env:Env,user:AuthUser):Promise<Response|null>{
  const u=new URL(request.url),p=u.pathname;
  if(!p.startsWith('/api/platform/'))return null;
  if(p==='/api/platform/overview'&&request.method==='GET')return overview(env,user);
  if(p==='/api/platform/exam-center/operation-locks'&&request.method==='GET')return listExamOperationLocks(env,user);
  if(p==='/api/platform/exam-center/operation-locks/recover'&&request.method==='POST')return recoverExamOperationLock(request,env,user);
  if(p==='/api/platform/features'&&request.method==='GET')return listFeatures(env,user);
  if(p==='/api/platform/features'&&request.method==='PUT')return setFeature(request,env,user);

  if(p==='/api/platform/exam-center/catalog'&&request.method==='GET')return listExamCatalog(request,env,user);
  if(p==='/api/platform/exam-center/catalog'&&request.method==='POST')return createCatalogExam(request,env,user);
  let m=p.match(/^\/api\/platform\/exam-center\/([^/]+)\/profile$/);if(m&&request.method==='PUT')return updateExamProfile(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/exam-center\/([^/]+)\/freeze$/);if(m&&request.method==='POST')return freezeExam(env,user,m[1]);
  m=p.match(/^\/api\/platform\/exam-center\/([^/]+)\/publish$/);if(m&&request.method==='POST')return publishExam(env,user,m[1]);
  m=p.match(/^\/api\/platform\/exam-center\/([^/]+)\/reopen-results$/);if(m&&request.method==='POST')return reopenExamResults(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/exam-center\/([^/]+)\/stats$/);if(m&&request.method==='GET')return examStats(env,user,m[1]);
  m=p.match(/^\/api\/platform\/exam-center\/([^/]+)\/result$/);if(m&&request.method==='GET')return studentExamResult(request,env,user,m[1]);

  if(p==='/api/platform/networks'&&request.method==='GET')return listNetworks(env,user);
  if(p==='/api/platform/networks'&&request.method==='POST')return createNetwork(request,env,user);
  m=p.match(/^\/api\/platform\/networks\/([^/]+)\/members$/);if(m&&request.method==='POST')return addNetworkMember(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/networks\/([^/]+)\/dashboard$/);if(m&&request.method==='GET')return networkDashboard(env,user,m[1]);
  m=p.match(/^\/api\/platform\/networks\/([^/]+)\/members\/([^/]+)\/remove$/);if(m&&request.method==='POST')return removeNetworkMember(env,user,m[1],m[2]);
  m=p.match(/^\/api\/platform\/networks\/([^/]+)\/roles$/);if(m&&request.method==='POST')return setNetworkRole(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/networks\/([^/]+)\/comparison$/);if(m&&request.method==='GET')return networkComparison(request,env,user,m[1]);

  if(p==='/api/platform/questions'&&request.method==='GET')return listQuestions(request,env,user);
  if(p==='/api/platform/questions'&&request.method==='POST')return createQuestion(request,env,user);
  let media=p.match(/^\/api\/platform\/questions\/([^/]+)\/assets\/([^/]+)$/);if(media&&request.method==='GET')return questionAsset(request,env,user,media[1],media[2]);
  if(p==='/api/platform/student-practice'&&request.method==='GET')return studentPracticeQuestions(request,env,user);
  if(p==='/api/platform/student-practice/attempts'&&request.method==='POST')return submitStudentPractice(request,env,user);
  if(p==='/api/platform/learning-state'&&request.method==='GET')return learningState(request,env,user);
  if(p==='/api/platform/assessment-feed'&&request.method==='GET')return assessmentFeed(request,env,user);
  if(p==='/api/platform/foy/attempts'&&request.method==='POST')return submitFoyAttempt(request,env,user);
  if(p==='/api/platform/assessment-imports/external'&&request.method==='POST')return importExternalAssessment(request,env,user);
  if(p==='/api/platform/learning-evidence'&&request.method==='POST')return addLearningEvidence(request,env,user);
  if(p==='/api/platform/assignments'&&request.method==='GET')return listAssignments(request,env,user);
  if(p==='/api/platform/assignments'&&request.method==='POST')return createAssignment(request,env,user);
  if(p==='/api/platform/recovery'&&request.method==='GET')return listRecovery(request,env,user);
  if(p==='/api/platform/recovery/generate'&&request.method==='POST')return generateRecovery(request,env,user);
  if(p==='/api/platform/rba'&&(request.method==='GET'||request.method==='POST'))return rba(request,env,user);
  if(p==='/api/platform/membership'&&request.method==='GET')return membership(request,env,user);
  if(p==='/api/platform/membership/grant'&&request.method==='POST')return grantMembership(request,env,user);
  if(p==='/api/platform/live'&&(request.method==='GET'||request.method==='POST'))return liveSessions(request,env,user);
  if(p==='/api/platform/studio'&&(request.method==='GET'||request.method==='POST'))return studio(request,env,user);
  if(p==='/api/platform/studio/catalog'&&request.method==='GET')return studioCatalog(request,env,user);
  if(p==='/api/platform/studio/templates')return studioTemplates(request,env,user);
  m=p.match(/^\/api\/platform\/studio\/templates\/([^/]+)$/);if(m&&request.method==='DELETE')return studioTemplateDelete(env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/favorite$/);if(m&&(request.method==='POST'||request.method==='DELETE'))return studioFavorite(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/items$/);if(m&&request.method==='GET')return studioItems(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/swap$/);if(m&&request.method==='POST')return studioSwap(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/order$/);if(m&&request.method==='PUT')return studioOrder(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/check$/);if(m&&request.method==='GET')return studioCheck(env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/layout$/);if(m&&request.method==='GET')return studioLayoutPlan(request,env,user,m[1]);if(m&&request.method==='PUT')return studioSaveLayout(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/pdf$/);if(m&&request.method==='GET')return studioPdf(request,env,user,m[1]);
  if(p==='/api/platform/studio/branding/logo')return studioLogo(request,env,user);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/answer-key$/);if(m&&request.method==='GET')return studioAnswerKey(env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/optical-template$/);if(m&&request.method==='GET')return studioOpticalTemplate(request,env,user,m[1]);
  m=p.match(/^\/api\/platform\/studio\/([^/]+)\/optical-submit$/);if(m&&request.method==='POST')return submitStudioOptical(request,env,user,m[1]);
  if(p==='/api/platform/physical'&&(request.method==='GET'||request.method==='POST'))return physicalBridge(request,env,user);
  if(p==='/api/platform/videos'&&(request.method==='GET'||request.method==='POST'))return videos(request,env,user);
  if(p==='/api/platform/games'&&(request.method==='GET'||request.method==='POST'))return games(request,env,user);
  if(p.startsWith('/api/platform/publishers'))return publishersApi(request,env,user);
  if(p==='/api/platform/admissions'&&(request.method==='GET'||request.method==='POST'))return admissions(request,env,user);
  if(p==='/api/platform/guidance'&&(request.method==='GET'||request.method==='POST'))return guidance(request,env,user);
  if(p==='/api/platform/board'&&(request.method==='GET'||request.method==='POST'))return board(request,env,user);
  if(p==='/api/platform/campus'&&(request.method==='GET'||request.method==='PUT'))return campus(request,env,user);
  return json({ok:false,error:{code:'NOT_FOUND',message:'Platform API yolu bulunamadı.'}},404);
}
