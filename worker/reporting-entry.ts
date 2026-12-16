import { decideBundle, reviewBundles } from './lib/learning-universe/review-bundle';
import {examOutcomePayloadSql} from './lib/exam-outcome-history';
import { cohortRubricReport } from './lib/cohort-rubric-report';
import { cohortLearningReport } from './lib/cohort-learning-report';
import { handleFrozenFoyGameReport } from './lib/frozen-foy-game-report';
import { combineExpandedFrozenReports } from './lib/expanded-frozen-report';
import answerApp from './answer-correctness-entry';
import type { AuthUser, Env } from './types';
import { getAuthUser } from './lib/auth';
import { all, audit, forbidden, json, notFound, one } from './lib/db';
import { loadPermissionScope } from './lib/permissions';
import { publishTerm, saveTermNote, termReport } from './lib/term-report';
import { masteryStatus } from './lib/outcome';
import { combineFrozenReports } from './lib/combined-frozen-report';
import { stageOf } from './lib/learning-universe/map';
import { LEARNED_RULE, OUTCOME_QUESTION_TARGET, outcomeQuestionTarget, periodOutcomeEvidence, studyRecommendations, unifiedOutcomeEvidence } from './lib/unified-outcome-evidence';
import { frozenPracticeReport } from './lib/frozen-practice-report';
import { frozenExamReport } from './lib/frozen-exam-report';
import { frozenMiniTestReport } from './lib/frozen-mini-test-report';

import { PDFDocument } from 'pdf-lib';
import { buildDejavuBook, dejavuPrintInput } from './lib/dejavu';
import { examOutcomeGaps } from './student-books-entry';
import { validateContent } from './lib/learning-universe/grading';
import { importContentPack } from './lib/learning-universe/content-pack';
import { cancelUniverseTask, classTaskOutcomes, createUniverseTask, listUniverseTasks, TASK_STAFF, universeTaskDetail } from './lib/learning-universe/tasks';
import { featureEnabledFor } from './lib/platform-feature-policy';
import { authoringOutcomes, contentGaps, institutionUniverseUsage, listTemplates, universeUsage, updateTemplate, XP_RULES } from './lib/learning-universe/admin';
import { renderDejavuAnswerKeyPdf, renderDejavuBookPdf, StudioPrintError } from './lib/studio-pdf';
import { teacherScope } from './lib/teacher-scope';

function apiError(status:number,code:string,message:string,details?:unknown){return json({ok:false,error:{code,message,details}},status)}
async function requireUser(env:Env,request:Request){const user=await getAuthUser(env,request);return user||apiError(401,'UNAUTHENTICATED','Oturum açmanız gerekiyor.')}

type StudentAccess={allowed:boolean;student:any|null;subjectFilter:string[]|null;restricted:boolean};

async function studentAccess(env:Env,user:AuthUser,studentId:string):Promise<StudentAccess>{
  const params:any[]=[studentId];let instFilter='';
  if(user.institution_id&&['INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER'].includes(user.role)){instFilter=' AND e.institution_id=?';params.push(user.institution_id)}
  const student=await one<any>(env.DB.prepare(`SELECT s.id,s.first_name,s.last_name,s.status,e.institution_id,e.season_id,e.class_id,e.student_number,e.grade_level,e.section,c.name class_name,i.name institution_name
    FROM student_entities s JOIN student_enrollments e ON e.student_id=s.id LEFT JOIN classes c ON c.id=e.class_id LEFT JOIN institutions i ON i.id=e.institution_id
    WHERE s.id=? ${instFilter}
    ORDER BY CASE WHEN e.status='ACTIVE' THEN 0 ELSE 1 END,e.created_at DESC LIMIT 1`).bind(...params));
  if(!student||student.status!=='ACTIVE')return {allowed:false,student:null,subjectFilter:null,restricted:false};
  if(user.role==='SUPER_ADMIN')return {allowed:true,student,subjectFilter:null,restricted:false};
  if(user.role==='INSTITUTION_MANAGER')return {allowed:user.institution_id===student.institution_id,student,subjectFilter:null,restricted:false};
  if(user.role==='STUDENT')return {allowed:user.student_id===studentId,student,subjectFilter:null,restricted:false};
  if(user.role==='PARENT'){
    const link=await one(env.DB.prepare('SELECT id FROM parent_student_links WHERE parent_user_id=? AND student_id=? AND active=1').bind(user.id,studentId));
    return {allowed:Boolean(link),student,subjectFilter:null,restricted:false};
  }
  if(user.role==='TEACHER'||user.role==='GUIDANCE_TEACHER'){
    if(!student.class_id)return {allowed:false,student,subjectFilter:null,restricted:false};
    const scope=await loadPermissionScope(env.DB,user,student.season_id);
    if(scope.guidanceClassIds.includes(student.class_id))return {allowed:true,student,subjectFilter:null,restricted:false};
    const subjects=scope.subjectClassAssignments.filter(a=>a.classId===student.class_id).map(a=>a.subjectId);
    return {allowed:subjects.length>0,student,subjectFilter:subjects,restricted:true};
  }
  return {allowed:false,student,subjectFilter:null,restricted:false};
}

async function currentSeason(env:Env,institutionId:string,requested?:string|null){if(requested){const s=await one<any>(env.DB.prepare('SELECT id,academic_year FROM institution_seasons WHERE id=? AND institution_id=?').bind(requested,institutionId));if(s)return s}return one<any>(env.DB.prepare(`SELECT id,academic_year FROM institution_seasons WHERE institution_id=? ORDER BY CASE status WHEN 'ACTIVE' THEN 0 ELSE 1 END,academic_year DESC LIMIT 1`).bind(institutionId))}

export async function selectedFrozenExamReport(env:Env,user:AuthUser,studentId:string,url:URL){
 const access=await studentAccess(env,user,studentId);if(!access.allowed)return forbidden();
 const year=url.searchParams.get('academicYear')||'';
 const ids=[...new Set((url.searchParams.get('examIds')||'').split(',').map(id=>id.trim()).filter(Boolean))];
 if(!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1||!ids.length||ids.length>20||ids.some(id=>id.length>100))return apiError(400,'REPORT_SELECTION_INVALID','Eğitim yılı ve en fazla 20 sınav seçin.');
 const staff=['TEACHER','GUIDANCE_TEACHER'].includes(user.role);
 const params:any[]=[studentId,access.student.institution_id,year,...ids];
 if(staff)params.push(access.student.season_id);
 const rows=await all<any>(env.DB.prepare(`SELECT s.exam_id,s.grade_level,${examOutcomePayloadSql('s')} payload_json,CASE WHEN json_valid(s.payload_json) THEN json_extract(s.payload_json,'$.exam.academic_year') END academic_year
 FROM exam_result_snapshots s
 JOIN exam_delivery_profiles p ON p.exam_id=s.exam_id AND p.snapshot_version=s.snapshot_version
 JOIN exams e ON e.id=s.exam_id
 JOIN exam_participants ep ON ep.id=s.participant_id AND ep.exam_id=s.exam_id AND ep.student_id=s.student_id AND ep.institution_id=s.institution_id
 WHERE s.student_id=? AND s.institution_id=? AND CASE WHEN json_valid(s.payload_json) THEN json_extract(s.payload_json,'$.exam.academic_year') END=? AND s.exam_id IN (${ids.map(()=>'?').join(',')})
 AND p.result_freeze_status='PUBLISHED' AND p.published_at IS NOT NULL
 AND (p.result_publish_at IS NULL OR datetime(p.result_publish_at)<=CURRENT_TIMESTAMP)
 ${staff?'AND ep.season_id=?':''} ORDER BY s.exam_id,s.participant_id LIMIT 21`).bind(...params));
 if(rows.length>20||new Set(rows.map(row=>row.exam_id)).size!==rows.length)return apiError(409,'REPORT_SOURCE_AMBIGUOUS','Sınav katılım kayıtları tekil değil.');
 return json({ok:true,sourceTypes:['EXAM'],academicYear:year,selectedExamIds:ids,restrictedToSubjects:access.restricted,
 ...frozenExamReport(rows,access.subjectFilter),unavailableExamIds:staff?[]:ids.filter(id=>!rows.some(row=>row.exam_id===id)),
 message:'Bu rapor seçilen yayınlanmış sınavların doğruluk özetidir; resmî puan veya beceri düzeyi değildir.'});
}

export async function selectedFrozenPracticeReport(env:Env,user:AuthUser,studentId:string,url:URL){
 const access=await studentAccess(env,user,studentId);if(!access.allowed)return forbidden();
 const year=url.searchParams.get('academicYear')||'',repeat=url.searchParams.get('repeatPolicy')||'LATEST';
 const ids=[...new Set((url.searchParams.get('runIds')||'').split(',').map(x=>x.trim()).filter(Boolean))];
 if(!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1||!['FIRST','LATEST'].includes(repeat)||!ids.length||ids.length>100||ids.some(x=>x.length>100))return apiError(400,'REPORT_SELECTION_INVALID','Eğitim yılı, tekrar politikası ve en fazla 100 çözüm kaydı seçin.');
 const staff=['TEACHER','GUIDANCE_TEACHER'].includes(user.role);
 const params:any[]=[studentId,access.student.institution_id,year,...ids];if(staff)params.push(access.student.season_id);
 const rows=await all<any>(env.DB.prepare(`SELECT r.id,r.completed_at,r.metadata_json,r.source_type,r.source_id,r.status FROM assessment_runs r
 JOIN student_enrollments e ON e.id=CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.frozenEvidence.enrollmentId') END AND e.student_id=r.student_id AND e.institution_id=r.institution_id
 WHERE r.student_id=? AND r.institution_id=? AND r.source_type='QUESTION_BANK' AND r.status='SCORED' AND r.delivery_mode='DIGITAL' AND r.completed_at IS NOT NULL
 AND CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.frozenEvidence.academicYear') END=?
 AND e.season_id=CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.frozenEvidence.seasonId') END
 AND r.source_id=CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.frozenEvidence.questionId') END
 AND r.id IN (${ids.map(()=>'?').join(',')}) ${staff?'AND e.season_id=?':''} ORDER BY r.completed_at,r.id LIMIT 101`).bind(...params));
 if(rows.length>100||new Set(rows.map(r=>r.id)).size!==rows.length)return apiError(409,'REPORT_SOURCE_AMBIGUOUS','Çözüm kayıtları tekil değil.');
 return json({ok:true,academicYear:year,restrictedToSubjects:access.restricted,
 ...frozenPracticeReport(rows,year,access.subjectFilter,repeat as 'FIRST'|'LATEST'),
 unavailableRunIds:staff?[]:ids.filter(id=>!rows.some(r=>r.id===id)),
 message:'Seçili dijital soru pratiği doğruluğu; sınav puanı veya beceri düzeyi değildir. İlk/son politika yalnız seçili kayıtlar içinde uygulanır.'});
}

export async function selectedFrozenMiniTestReport(env:Env,user:AuthUser,studentId:string,url:URL){
 const access=await studentAccess(env,user,studentId);if(!access.allowed)return forbidden();
 const year=url.searchParams.get('academicYear')||'';
 const ids=[...new Set((url.searchParams.get('testIds')||'').split(',').map(id=>id.trim()).filter(Boolean))];
 if(!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1||!ids.length||ids.length>20||ids.some(id=>id.length>100))return apiError(400,'REPORT_SELECTION_INVALID','Eğitim yılı ve en fazla 20 mini test seçin.');
 const staff=['TEACHER','GUIDANCE_TEACHER'].includes(user.role);
 const params:any[]=[studentId,access.student.institution_id,year,...ids];if(staff)params.push(access.student.season_id);
 const rows=await all<any>(env.DB.prepare(`SELECT r.id,r.metadata_json,r.source_type,r.source_id,r.status FROM assessment_runs r
 JOIN coach_mini_tests t ON t.id=r.id AND t.id=r.source_id AND t.student_id=r.student_id AND t.assignment_id=r.assignment_id
 JOIN assignments a ON a.id=t.assignment_id AND a.institution_id=r.institution_id
 JOIN student_enrollments e ON e.id=CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.miniEvidence.enrollmentId') END AND e.student_id=r.student_id AND e.institution_id=r.institution_id
 WHERE r.student_id=? AND r.institution_id=? AND r.source_type='MINI_TEST' AND r.status='SCORED' AND r.delivery_mode='DIGITAL' AND r.completed_at IS NOT NULL
 AND t.selection_mode='NEW' AND t.status IN ('PASSED','FAILED') AND t.submitted_at IS NOT NULL
 AND CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.selectionMode') END='NEW'
 AND CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.practiceOnly') END=0
 AND CASE WHEN json_valid(r.metadata_json) THEN json_type(r.metadata_json,'$.practiceOnly') END='false'
 AND CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.miniEvidence.academicYear') END=?
 AND e.season_id=CASE WHEN json_valid(r.metadata_json) THEN json_extract(r.metadata_json,'$.miniEvidence.seasonId') END
 AND r.id IN (${ids.map(()=>'?').join(',')}) ${staff?'AND e.season_id=?':''} ORDER BY r.id LIMIT 21`).bind(...params));
 if(rows.length>20||new Set(rows.map(row=>row.id)).size!==rows.length)return apiError(409,'REPORT_SOURCE_AMBIGUOUS','Mini test kayıtları tekil değil.');
 return json({ok:true,academicYear:year,restrictedToSubjects:access.restricted,
 ...frozenMiniTestReport(rows,year,access.subjectFilter),unavailableTestIds:staff?[]:ids.filter(id=>!rows.some(row=>row.id===id)),
 message:'Seçili yeni soru mini testlerinin sabitlenmiş doğruluk özeti; resmî puan veya beceri düzeyi değildir. Tekrar çalışmaları bu rapora katılmaz.'});
}

export async function selectedCombinedFrozenReport(env:Env,user:AuthUser,studentId:string,url:URL){
 const access=await studentAccess(env,user,studentId);if(!access.allowed)return forbidden();
 const hasExams=Boolean((url.searchParams.get('examIds')||'').trim()),hasPractice=Boolean((url.searchParams.get('runIds')||'').trim()),hasMini=Boolean((url.searchParams.get('miniTestIds')||'').trim());
 if(!hasExams&&!hasPractice&&!hasMini)return apiError(400,'REPORT_SELECTION_INVALID','En az bir sınav, soru pratiği veya mini test kaydı seçin.');
 const sources:any[]=[];
 if(hasExams){const r=await selectedFrozenExamReport(env,user,studentId,url);if(!r.ok)return r;sources.push({sourceType:'EXAM',report:await r.json()});}
 if(hasPractice){const r=await selectedFrozenPracticeReport(env,user,studentId,url);if(!r.ok)return r;sources.push({sourceType:'QUESTION_BANK',report:await r.json()});}
 if(hasMini){const miniUrl=new URL(url);miniUrl.searchParams.set('testIds',url.searchParams.get('miniTestIds')!);const r=await selectedFrozenMiniTestReport(env,user,studentId,miniUrl);if(!r.ok)return r;sources.push({sourceType:'MINI_TEST',report:await r.json()});}
 return json({ok:true,academicYear:url.searchParams.get('academicYear'),restrictedToSubjects:access.restricted,...combineFrozenReports(sources),
 sourceCoverage:sources.map(s=>({sourceType:s.sourceType,coverage:s.report.coverage,unavailableCount:(s.report.unavailableExamIds||s.report.unavailableRunIds||s.report.unavailableTestIds||[]).length})),
 message:'Doğruluk soru sayısıyla ağırlıklıdır. Sınav soruları, seçili ilk/son pratik çözümleri ve yeni soru mini testleri ayrı kanıt olaylarıdır; resmî puan veya beceri düzeyi değildir.'});
}

type GuidanceReportClass={id:string;seasonId:string;academicYear:string};
async function guidanceReportClass(env:Env,user:AuthUser,url:URL):Promise<GuidanceReportClass|null>{
 if(user.role!=='GUIDANCE_TEACHER'||!user.institution_id)return null;
 const id=url.searchParams.get('classId')||'';if(!id||id.length>100)return null;
 return one<GuidanceReportClass>(env.DB.prepare(`SELECT c.id,c.season_id seasonId,se.academic_year academicYear FROM classes c
 JOIN institution_seasons se ON se.id=c.season_id AND se.institution_id=c.institution_id AND se.status='ACTIVE'
 JOIN institutions i ON i.id=c.institution_id AND i.status='ACTIVE'
 WHERE c.id=? AND c.institution_id=? AND c.active=1 AND EXISTS(SELECT 1 FROM teacher_assignments ta WHERE ta.user_id=? AND ta.class_id=c.id AND ta.season_id=c.season_id AND ta.assignment_type='GUIDANCE' AND ta.active=1)`)
 .bind(id,user.institution_id,user.id));
}
async function listGuidanceReportClasses(env:Env,user:AuthUser,url:URL){
 if(user.role!=='GUIDANCE_TEACHER'||!user.institution_id)return forbidden();
 const cursor=url.searchParams.get('cursor')||'';if(cursor.length>100)return apiError(400,'INVALID_CURSOR','Liste devamı geçersiz.');
 const rows=await all<any>(env.DB.prepare(`SELECT c.id,c.name,se.academic_year academicYear FROM classes c
 JOIN institution_seasons se ON se.id=c.season_id AND se.institution_id=c.institution_id AND se.status='ACTIVE'
 JOIN institutions i ON i.id=c.institution_id AND i.status='ACTIVE'
 WHERE c.institution_id=? AND c.active=1 AND c.id>? AND EXISTS(SELECT 1 FROM teacher_assignments ta WHERE ta.user_id=? AND ta.class_id=c.id AND ta.season_id=c.season_id AND ta.assignment_type='GUIDANCE' AND ta.active=1)
 ORDER BY c.id LIMIT 51`).bind(user.institution_id,cursor,user.id));
 return json({ok:true,classes:rows.slice(0,50),nextCursor:rows.length>50?rows[49].id:null});
}
async function guidanceFrozenReport(env:Env,user:AuthUser,url:URL,kind:'exams'|'summary'){
 const cls=await guidanceReportClass(env,user,url);if(!cls)return forbidden();
 return kind==='exams'?listInstitutionFrozenExams(env,user,url,cls):institutionFrozenSummary(env,user,url,cls);
}

export async function listInstitutionFrozenExams(env:Env,user:AuthUser,url:URL,classScope?:GuidanceReportClass){
 if(classScope?user.role!=='GUIDANCE_TEACHER':!['SUPER_ADMIN','INSTITUTION_MANAGER'].includes(user.role))return forbidden();
 const institutionId=user.role==='SUPER_ADMIN'?url.searchParams.get('institutionId'):user.institution_id;if(!institutionId)return apiError(400,'INSTITUTION_REQUIRED','Kurum seçin.');
 if(!await one(env.DB.prepare("SELECT id FROM institutions WHERE id=? AND status='ACTIVE'").bind(institutionId)))return forbidden();
 const years=classScope?[{academic_year:classScope.academicYear}]:await all<any>(env.DB.prepare("SELECT academic_year FROM institution_seasons WHERE institution_id=? GROUP BY academic_year ORDER BY MAX(CASE WHEN status='ACTIVE' THEN 1 ELSE 0 END) DESC,academic_year DESC LIMIT 30").bind(institutionId));
 const year=url.searchParams.get('academicYear')||years[0]?.academic_year||'',cursor=url.searchParams.get('cursor')||'';
 if(!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1||cursor.length>100)return apiError(400,'REPORT_SELECTION_INVALID','Geçerli eğitim yılı seçin.');
 if(classScope&&year!==classScope.academicYear)return forbidden();
 const rows=await all<any>(env.DB.prepare(`WITH frozen AS (
 SELECT s.exam_id,CASE WHEN json_valid(s.payload_json) THEN s.payload_json ELSE '{}' END payload
 FROM exam_result_snapshots s JOIN exam_delivery_profiles p ON p.exam_id=s.exam_id AND p.snapshot_version=s.snapshot_version
 WHERE s.institution_id=? AND s.exam_id>? AND p.result_freeze_status='PUBLISHED' AND p.published_at IS NOT NULL
 AND (p.result_publish_at IS NULL OR datetime(p.result_publish_at)<=CURRENT_TIMESTAMP)
 ${classScope?`AND EXISTS(SELECT 1 FROM exam_participants gp JOIN student_enrollments ge ON ge.student_id=s.student_id AND ge.institution_id=s.institution_id AND ge.status='ACTIVE' WHERE gp.id=s.participant_id AND gp.exam_id=s.exam_id AND gp.institution_id=s.institution_id AND gp.student_id=s.student_id AND gp.season_id=? AND ge.class_id=? AND ge.season_id=?)`:''}
 ) SELECT exam_id examId,MIN(json_extract(payload,'$.exam.title')) title,MIN(json_extract(payload,'$.exam.exam_date')) examDate
 FROM frozen WHERE json_extract(payload,'$.schemaVersion')=1 AND json_extract(payload,'$.exam.exam_id')=exam_id AND json_extract(payload,'$.exam.academic_year')=?
 GROUP BY exam_id ORDER BY exam_id LIMIT 51`).bind(institutionId,cursor,...(classScope?[classScope.seasonId,classScope.id,classScope.seasonId]:[]),year));
 return json({ok:true,academicYear:year,academicYears:years.map(row=>row.academic_year),exams:rows.slice(0,50),nextCursor:rows.length>50?rows[49].examId:null});
}

export async function institutionFrozenSummary(env:Env,user:AuthUser,url:URL,classScope?:GuidanceReportClass){
 if(classScope?user.role!=='GUIDANCE_TEACHER':!['SUPER_ADMIN','INSTITUTION_MANAGER'].includes(user.role))return forbidden();
 const institutionId=user.role==='SUPER_ADMIN'?url.searchParams.get('institutionId'):user.institution_id;
 const year=url.searchParams.get('academicYear')||'',ids=[...new Set((url.searchParams.get('examIds')||'').split(',').map(id=>id.trim()).filter(Boolean))];
 if(!institutionId||!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1||!ids.length||ids.length>20||ids.some(id=>id.length>100))return apiError(400,'REPORT_SELECTION_INVALID','Kurum, eğitim yılı ve en fazla 20 sınav seçin.');
 if(classScope&&year!==classScope.academicYear)return forbidden();
 const institution=await one<any>(env.DB.prepare("SELECT id FROM institutions WHERE id=? AND status='ACTIVE'").bind(institutionId));if(!institution)return forbidden();
 const rows=await all<any>(env.DB.prepare(`WITH scoped AS (
  SELECT s.exam_id,s.snapshot_version,s.grade_level,s.class_snapshot,s.student_id,s.participant_id,s.net,
   CASE WHEN json_valid(s.payload_json) THEN s.payload_json ELSE '{}' END payload
  FROM exam_result_snapshots s JOIN exam_delivery_profiles p ON p.exam_id=s.exam_id AND p.snapshot_version=s.snapshot_version
  JOIN exam_participants ep ON ep.id=s.participant_id AND ep.exam_id=s.exam_id AND ep.institution_id=s.institution_id AND ep.student_id IS s.student_id
  WHERE s.institution_id=? AND s.exam_id IN (${ids.map(()=>'?').join(',')})
   AND p.result_freeze_status='PUBLISHED' AND p.published_at IS NOT NULL
   AND (p.result_publish_at IS NULL OR datetime(p.result_publish_at)<=CURRENT_TIMESTAMP)
   ${classScope?`AND ep.season_id=? AND EXISTS(SELECT 1 FROM student_enrollments ge WHERE ge.student_id=s.student_id AND ge.institution_id=s.institution_id AND ge.status='ACTIVE' AND ge.class_id=? AND ge.season_id=?)`:''}
 ), validated AS (
  SELECT *, CASE WHEN json_extract(payload,'$.schemaVersion')=1 AND json_extract(payload,'$.exam.exam_id')=exam_id
   AND json_type(payload,'$.exam.correct_count') IN ('integer','real') AND json_extract(payload,'$.exam.correct_count')>=0
   AND json_type(payload,'$.exam.wrong_count') IN ('integer','real') AND json_extract(payload,'$.exam.wrong_count')>=0
   AND json_type(payload,'$.exam.blank_count') IN ('integer','real') AND json_extract(payload,'$.exam.blank_count')>=0
   THEN 1 ELSE 0 END usable
  FROM scoped WHERE json_extract(payload,'$.exam.academic_year')=?
 ) SELECT exam_id examId,snapshot_version snapshotVersion,grade_level gradeLevel,class_snapshot className,
 COUNT(*) participantCount,COUNT(DISTINCT student_id) registeredStudentCount,SUM(usable) usableCount,
 SUM(CASE WHEN usable=1 THEN json_extract(payload,'$.exam.correct_count') ELSE 0 END) correct,
 SUM(CASE WHEN usable=1 THEN json_extract(payload,'$.exam.wrong_count') ELSE 0 END) wrong,
 SUM(CASE WHEN usable=1 THEN json_extract(payload,'$.exam.blank_count') ELSE 0 END) blank,
 AVG(CASE WHEN usable=1 THEN net END) averageNet
 FROM validated GROUP BY exam_id,snapshot_version,grade_level,class_snapshot ORDER BY exam_id,grade_level,class_snapshot LIMIT 501`).bind(institutionId,...ids,...(classScope?[classScope.seasonId,classScope.id,classScope.seasonId]:[]),year));
 if(rows.length>500)return apiError(400,'REPORT_SCOPE_TOO_LARGE','Seçili sınavlardaki sınıf sayısı rapor sınırını aşıyor. Seçimi daraltın.');
 return json({ok:true,academicYear:year,policy:'PUBLISHED_SNAPSHOT_CLASS_AGGREGATES_V1',groups:rows.map(row=>{const denominator=Number(row.correct)+Number(row.wrong)+Number(row.blank);return {...row,unusableCount:Number(row.participantCount)-Number(row.usableCount),accuracyPercent:denominator?Math.round(Number(row.correct)/denominator*10000)/100:null}}),message:'Her sınav ve yayın sürümünün sınıf özeti ayrı hesaplanır. Farklı sınavların netleri ortak kurum ortalamasına dönüştürülmez.'});
}

export async function selectedExpandedFrozenReport(request:Request,env:Env,user:AuthUser,studentId:string,url:URL){
 const access=await studentAccess(env,user,studentId);if(!access.allowed)return forbidden();
 const year=url.searchParams.get('academicYear')||'';
 if(!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1)return apiError(400,'REPORT_SELECTION_INVALID','Geçerli eğitim yılı seçin.');
 const hasBase=['examIds','runIds','miniTestIds'].some(key=>Boolean((url.searchParams.get(key)||'').trim()));
 const hasFoy=Boolean((url.searchParams.get('foyRunIds')||'').trim()),hasGames=Boolean((url.searchParams.get('gameSessionIds')||'').trim());
 if(!hasBase&&!hasFoy&&!hasGames)return apiError(400,'REPORT_SELECTION_INVALID','En az bir rapor kaynağı seçin.');
 const sources:any[]=[];let gameActivity:any=null,restricted=access.restricted;
 if(hasBase){const response=await selectedCombinedFrozenReport(env,user,studentId,url);if(!response.ok)return response;const report=await response.json() as any;restricted=restricted||Boolean(report.restrictedToSubjects);sources.push({sourceType:'COMBINED_BASE',report});}
 for(const [enabled,path,input,output] of [[hasFoy,'frozen-foy','foyRunIds','runIds'],[hasGames,'frozen-games','gameSessionIds','sessionIds']] as const){
  if(!enabled)continue;
  const child=new URL(url);child.pathname='/api/reporting/students/'+encodeURIComponent(studentId)+'/'+path;child.searchParams.set(output,url.searchParams.get(input)!);
  const pending=handleFrozenFoyGameReport(new Request(child,{method:'GET'}),env,user);
  if(!pending)return apiError(500,'REPORT_SOURCE_UNAVAILABLE','Rapor kaynağı bağlanamadı.');
  const response=await pending;if(!response.ok)return response;
  const report=await response.json() as any;restricted=restricted||Boolean(report.restrictedToSubjects);
  if(path==='frozen-foy')sources.push({sourceType:'FOY',report});else gameActivity=report;
 }
 return json({ok:true,academicYear:year,restrictedToSubjects:restricted,...combineExpandedFrozenReports(sources,gameActivity)});
}

export async function listFrozenMiniTestRuns(env:Env,user:AuthUser,studentId:string,url:URL){
 const access=await studentAccess(env,user,studentId);if(!access.allowed)return forbidden();
 const year=url.searchParams.get('academicYear')||'',limitText=url.searchParams.get('limit')||'50';
 let cursor:any=null;
 try{const raw=url.searchParams.get('cursor');if(raw){if(raw.length>512||!/^[A-Za-z0-9_-]+$/.test(raw))throw Error();cursor=JSON.parse(atob(raw.replace(/-/g,'+').replace(/_/g,'/')));if(!Array.isArray(cursor)||cursor.length!==2||typeof cursor[0]!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(cursor[0])||!Number.isFinite(Date.parse(cursor[0]))||new Date(cursor[0]).toISOString()!==cursor[0]||typeof cursor[1]!=='string'||!cursor[1]||cursor[1].length>100)throw Error();}}
 catch{return apiError(400,'REPORT_CURSOR_INVALID','Mini test listesi devam anahtarı geçersiz.');}
 if(!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1||!/^([1-9]|[1-4][0-9]|50)$/.test(limitText))return apiError(400,'REPORT_SELECTION_INVALID','Geçerli eğitim yılı ve 1–50 kayıt sınırı seçin.');
 const limit=Number(limitText),staff=['TEACHER','GUIDANCE_TEACHER'].includes(user.role);
 const params:any[]=[studentId,access.student.institution_id,year];if(staff)params.push(access.student.season_id);
 const branchSQL=access.subjectFilter?`AND json_extract(f.ref,'$.subjectId') IN (${access.subjectFilter.map(()=>'?').join(',')})`:'';
 if(access.subjectFilter)params.push(...access.subjectFilter);
 if(cursor)params.push(cursor[0],cursor[0],cursor[1]);params.push(limit+1);
 // Filter native evidence and branch scope before LIMIT. No current question or
 // curriculum joins may rewrite which completed tests are available to a report.
 const rows=await all<any>(env.DB.prepare(`WITH safe AS (
 SELECT r.*,CASE WHEN json_valid(r.metadata_json) THEN r.metadata_json ELSE '{}' END metadata
 FROM assessment_runs r WHERE r.student_id=? AND r.institution_id=? AND r.source_type='MINI_TEST' AND r.status='SCORED' AND r.delivery_mode='DIGITAL'
 ), native AS (
 SELECT r.id,r.metadata,strftime('%Y-%m-%dT%H:%M:%fZ',r.completed_at) completedAt FROM safe r
 JOIN coach_mini_tests t ON t.id=r.id AND t.id=r.source_id AND t.student_id=r.student_id AND t.assignment_id=r.assignment_id
 JOIN assignments a ON a.id=t.assignment_id AND a.institution_id=r.institution_id
 JOIN student_enrollments e ON e.id=json_extract(r.metadata,'$.miniEvidence.enrollmentId') AND e.student_id=r.student_id AND e.institution_id=r.institution_id AND e.season_id=json_extract(r.metadata,'$.miniEvidence.seasonId')
 WHERE json_extract(r.metadata,'$.miniEvidence.academicYear')=? ${staff?'AND e.season_id=?':''}
 AND t.selection_mode='NEW' AND t.status IN ('PASSED','FAILED') AND t.submitted_at IS NOT NULL
 AND json_extract(r.metadata,'$.selectionMode')='NEW' AND json_type(r.metadata,'$.practiceOnly')='false'
 AND json_extract(r.metadata,'$.miniEvidence.policy')='MINI_TEST_CONTENT_AT_START_V1'
 AND json_type(r.metadata,'$.miniEvidence.enrollmentId')='text' AND length(e.id)>0
 AND json_type(r.metadata,'$.miniEvidence.seasonId')='text' AND length(e.season_id)>0
 AND json_type(r.metadata,'$.miniEvidence.gradeLevel')='integer' AND json_extract(r.metadata,'$.miniEvidence.gradeLevel') BETWEEN 1 AND 12
 AND json_type(r.metadata,'$.miniEvidence.questionEvidence')='array' AND json_array_length(r.metadata,'$.miniEvidence.questionEvidence')>0
 AND typeof(r.id)='text' AND length(r.id) BETWEEN 1 AND 100 AND typeof(r.completed_at)='text' AND length(r.completed_at)>=19
 AND substr(r.completed_at,1,10) GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' AND substr(r.completed_at,11,1) IN ('T',' ') AND substr(r.completed_at,12,8) GLOB '[0-9][0-9]:[0-9][0-9]:[0-9][0-9]' AND datetime(r.completed_at) IS NOT NULL
 AND strftime('%Y-%m-%d',substr(r.completed_at,1,10),'+0 days')=substr(r.completed_at,1,10)
 AND substr(r.completed_at,12,2) BETWEEN '00' AND '23' AND substr(r.completed_at,15,2) BETWEEN '00' AND '59' AND substr(r.completed_at,18,2) BETWEEN '00' AND '59'
 ), questions AS (
 SELECT n.id,n.metadata,q.key questionIndex,q.type questionType,CASE WHEN q.type='object' THEN q.value ELSE '{}' END question FROM native n
 JOIN json_each(json_extract(n.metadata,'$.miniEvidence.questionEvidence')) q
 ), refs AS (
 SELECT q.id,q.questionIndex,f.type refType,CASE WHEN f.type='object' THEN f.value ELSE '{}' END ref FROM questions q
 JOIN json_each(CASE WHEN json_type(q.question,'$.outcomeRefs')='array' THEN json_extract(q.question,'$.outcomeRefs') ELSE '[]' END) f
 ), validQuestions AS (
 SELECT q.id,q.questionIndex FROM questions q
 WHERE q.questionType='object' AND json_type(q.question,'$.questionId')='text' AND length(json_extract(q.question,'$.questionId'))>0
 AND json_extract(q.question,'$.status') IN ('CORRECT','WRONG','BLANK') AND json_type(q.question,'$.outcomeRefs')='array'
 AND NOT EXISTS(SELECT 1 FROM questions previous WHERE previous.id=q.id AND previous.questionIndex<q.questionIndex AND json_extract(previous.question,'$.questionId')=json_extract(q.question,'$.questionId'))
 AND NOT EXISTS(SELECT 1 FROM refs f WHERE f.id=q.id AND f.questionIndex=q.questionIndex AND NOT COALESCE(
 f.refType='object' AND json_type(f.ref,'$.verified')='integer' AND json_extract(f.ref,'$.verified')=1
 AND json_type(f.ref,'$.outcomeId')='text' AND length(json_extract(f.ref,'$.outcomeId'))>0
 AND json_type(f.ref,'$.subjectId')='text' AND length(json_extract(f.ref,'$.subjectId'))>0
 AND json_type(f.ref,'$.curriculumVersionId')='text' AND length(json_extract(f.ref,'$.curriculumVersionId'))>0
 AND json_extract(f.ref,'$.academicYear')=json_extract(q.metadata,'$.miniEvidence.academicYear')
 AND json_type(f.ref,'$.gradeLevel')='integer' AND json_extract(f.ref,'$.gradeLevel')=json_extract(q.metadata,'$.miniEvidence.gradeLevel')
 AND COALESCE(json_type(f.ref,'$.programVersion'),'null') IN ('null','text') ${branchSQL},0))
 AND (SELECT count(DISTINCT json_array(json_extract(f.ref,'$.subjectId'),json_extract(f.ref,'$.curriculumVersionId'),json_extract(f.ref,'$.programVersion'))) FROM refs f WHERE f.id=q.id AND f.questionIndex=q.questionIndex)=1
 ), eligible AS (
 SELECT n.id,n.completedAt FROM native n WHERE n.completedAt IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM questions q WHERE q.id=n.id AND NOT COALESCE(q.questionType='object' AND json_extract(q.question,'$.status') IN ('CORRECT','WRONG','BLANK') AND json_type(q.question,'$.outcomeRefs')='array',0))
 AND NOT EXISTS(SELECT 1 FROM refs f WHERE f.id=n.id AND NOT COALESCE(f.refType='object' AND json_type(f.ref,'$.outcomeId')='text' AND length(json_extract(f.ref,'$.outcomeId'))>0 AND COALESCE(json_type(f.ref,'$.programVersion'),'null') IN ('null','text'),0))
 AND EXISTS(SELECT 1 FROM validQuestions q WHERE q.id=n.id)
 ) SELECT DISTINCT id,completedAt FROM eligible ${cursor?'WHERE (completedAt<? OR (completedAt=? AND id<?))':''} ORDER BY completedAt DESC,id DESC LIMIT ?`).bind(...params));
 const runs=rows.slice(0,limit),last=runs[runs.length-1];
 const nextCursor=rows.length>limit&&last?btoa(JSON.stringify([last.completedAt,last.id])).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''):null;
 return json({ok:true,academicYear:year,restrictedToSubjects:access.restricted,runs,nextCursor});
}

export async function listFrozenPracticeRuns(env:Env,user:AuthUser,studentId:string,url:URL){
 const access=await studentAccess(env,user,studentId);if(!access.allowed)return forbidden();
 const year=url.searchParams.get('academicYear')||'',limitText=url.searchParams.get('limit')||'50';
 let cursor:any=null;
 try{const raw=url.searchParams.get('cursor');if(raw){if(raw.length>512||!/^[A-Za-z0-9_-]+$/.test(raw))throw Error();cursor=JSON.parse(atob(raw.replace(/-/g,'+').replace(/_/g,'/')));if(!Array.isArray(cursor)||cursor.length!==2||typeof cursor[0]!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(cursor[0])||!Number.isFinite(Date.parse(cursor[0]))||new Date(cursor[0]).toISOString()!==cursor[0]||typeof cursor[1]!=='string'||!cursor[1]||cursor[1].length>100)throw Error();}}
 catch{return apiError(400,'REPORT_CURSOR_INVALID','Çözüm listesi devam anahtarı geçersiz.');}
 if(!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1||!/^([1-9]|[1-4][0-9]|50)$/.test(limitText))return apiError(400,'REPORT_SELECTION_INVALID','Geçerli eğitim yılı ve 1–50 kayıt sınırı seçin.');
 const limit=Number(limitText),staff=['TEACHER','GUIDANCE_TEACHER'].includes(user.role);
 const params:any[]=[studentId,access.student.institution_id,year];if(staff)params.push(access.student.season_id);
 const subjectSQL=access.subjectFilter?`AND json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.subjectId') IN (${access.subjectFilter.map(()=>'?').join(',')})`:'';
 if(access.subjectFilter)params.push(...access.subjectFilter);
 if(cursor)params.push(cursor[0],cursor[0],cursor[1]);params.push(limit+1);
 const rows=await all<any>(env.DB.prepare(`WITH safe AS (
 SELECT r.*,CASE WHEN json_valid(r.metadata_json) THEN r.metadata_json ELSE '{}' END metadata FROM assessment_runs r WHERE r.student_id=? AND r.institution_id=? AND r.source_type='QUESTION_BANK' AND r.status='SCORED' AND r.delivery_mode='DIGITAL'
 ), eligible AS (
 SELECT r.id,strftime('%Y-%m-%dT%H:%M:%fZ',r.completed_at) completedAt FROM safe r
 JOIN student_enrollments e ON e.id=json_extract(r.metadata,'$.frozenEvidence.enrollmentId') AND e.student_id=r.student_id AND e.institution_id=r.institution_id AND e.season_id=json_extract(r.metadata,'$.frozenEvidence.seasonId')
 WHERE json_extract(r.metadata,'$.frozenEvidence.academicYear')=? ${staff?'AND e.season_id=?':''}
 AND json_extract(r.metadata,'$.frozenEvidence.policy')='QUESTION_PRACTICE_READ_CONTEXT_V1'
 AND json_type(r.metadata,'$.frozenEvidence.questionId')='text' AND r.source_id=json_extract(r.metadata,'$.frozenEvidence.questionId') AND length(r.source_id)>0
 AND json_type(r.metadata,'$.frozenEvidence.enrollmentId')='text' AND length(e.id)>0
 AND json_type(r.metadata,'$.frozenEvidence.seasonId')='text' AND length(e.season_id)>0
 AND json_type(r.metadata,'$.frozenEvidence.gradeLevel')='integer' AND json_extract(r.metadata,'$.frozenEvidence.gradeLevel') BETWEEN 1 AND 12
 AND json_extract(r.metadata,'$.frozenEvidence.status') IN ('CORRECT','WRONG','BLANK')
 AND json_type(r.metadata,'$.frozenEvidence.contentDigest')='text' AND length(json_extract(r.metadata,'$.frozenEvidence.contentDigest'))=64 AND json_extract(r.metadata,'$.frozenEvidence.contentDigest') NOT GLOB '*[^a-f0-9]*'
 AND typeof(r.id)='text' AND length(r.id) BETWEEN 1 AND 100 AND typeof(r.completed_at)='text' AND length(r.completed_at)>=19 AND substr(r.completed_at,1,10) GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' AND substr(r.completed_at,11,1) IN ('T',' ') AND substr(r.completed_at,12,8) GLOB '[0-9][0-9]:[0-9][0-9]:[0-9][0-9]' AND datetime(r.completed_at) IS NOT NULL
 AND json_type(r.metadata,'$.frozenEvidence.outcomeRefs')='array' AND json_array_length(r.metadata,'$.frozenEvidence.outcomeRefs')>0
 AND NOT EXISTS(SELECT 1 FROM json_each(CASE WHEN json_type(r.metadata,'$.frozenEvidence.outcomeRefs')='array' THEN json_extract(r.metadata,'$.frozenEvidence.outcomeRefs') ELSE '[]' END) j WHERE NOT COALESCE(
 j.type='object' AND json_type(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.verified')='integer' AND json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.verified')=1
 AND json_type(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.outcomeId')='text' AND length(json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.outcomeId'))>0
 AND json_type(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.subjectId')='text' AND length(json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.subjectId'))>0
 AND json_type(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.curriculumVersionId')='text' AND length(json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.curriculumVersionId'))>0
 AND json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.academicYear')=json_extract(r.metadata,'$.frozenEvidence.academicYear')
 AND json_type(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.gradeLevel')='integer' AND json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.gradeLevel')=json_extract(r.metadata,'$.frozenEvidence.gradeLevel')
 AND COALESCE(json_type(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.programVersion'),'null') IN ('null','text') ${subjectSQL},0))
 AND (SELECT count(DISTINCT json_array(json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.subjectId'),json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.curriculumVersionId'),json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.programVersion'))) FROM json_each(CASE WHEN json_type(r.metadata,'$.frozenEvidence.outcomeRefs')='array' THEN json_extract(r.metadata,'$.frozenEvidence.outcomeRefs') ELSE '[]' END) j)=1
 ) SELECT DISTINCT id,completedAt FROM eligible WHERE completedAt IS NOT NULL ${cursor?'AND (completedAt<? OR (completedAt=? AND id<?))':''} ORDER BY completedAt DESC,id DESC LIMIT ?`).bind(...params));
 const runs=rows.slice(0,limit),last=runs[runs.length-1];
 const nextCursor=rows.length>limit&&last?btoa(JSON.stringify([last.completedAt,last.id])).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''):null;
 return json({ok:true,academicYear:year,restrictedToSubjects:access.restricted,runs,nextCursor});
}

async function listStudents(env:Env,user:AuthUser,url:URL):Promise<Response>{
  if(user.role==='STUDENT'){
    if(!user.student_id)return json({ok:true,students:[]});const access=await studentAccess(env,user,user.student_id);return json({ok:true,students:access.allowed?[access.student]:[]});
  }
  if(user.role==='PARENT'){
    const rows=await all<any>(env.DB.prepare(`SELECT DISTINCT s.id,s.first_name,s.last_name,e.student_number,e.grade_level,e.section,c.name class_name,i.name institution_name
      FROM parent_student_links p JOIN student_entities s ON s.id=p.student_id JOIN student_enrollments e ON e.student_id=s.id LEFT JOIN classes c ON c.id=e.class_id LEFT JOIN institutions i ON i.id=e.institution_id
      WHERE p.parent_user_id=? AND p.active=1 AND s.status='ACTIVE' AND e.status='ACTIVE' ORDER BY s.last_name,s.first_name`).bind(user.id));return json({ok:true,students:rows});
  }
  const institutionId=user.role==='SUPER_ADMIN'?url.searchParams.get('institutionId'):user.institution_id;if(!institutionId)return apiError(400,'INSTITUTION_REQUIRED','Kurum seçilmelidir.');
  if(user.role!=='SUPER_ADMIN'&&user.institution_id!==institutionId)return forbidden();
  const season=await currentSeason(env,institutionId,url.searchParams.get('seasonId'));if(!season)return json({ok:true,students:[],season:null});
  const params:any[]=[institutionId,season.id];let classFilter='';
  if(user.role==='TEACHER'||user.role==='GUIDANCE_TEACHER'){
    const scope=await loadPermissionScope(env.DB,user,season.id);const classes=[...new Set([...scope.classIds,...scope.guidanceClassIds])];if(!classes.length)return json({ok:true,students:[],season});classFilter=` AND e.class_id IN (${classes.map(()=>'?').join(',')})`;params.push(...classes)
  }
  const rows=await all<any>(env.DB.prepare(`SELECT DISTINCT s.id,s.first_name,s.last_name,e.student_number,e.grade_level,e.section,c.name class_name,i.name institution_name
    FROM student_entities s JOIN student_enrollments e ON e.student_id=s.id LEFT JOIN classes c ON c.id=e.class_id LEFT JOIN institutions i ON i.id=e.institution_id
    WHERE e.institution_id=? AND e.season_id=? AND e.status='ACTIVE' AND s.status='ACTIVE' ${classFilter}
    ORDER BY e.grade_level,e.section,cast(e.student_number as integer),s.normalized_name LIMIT 2000`).bind(...params));
  return json({ok:true,students:rows,season});
}

function placeholders(items:string[]){return items.map(()=>'?').join(',')}


function mergeSnapshotOutcomes(rows:any[]):any[]{
  const grouped=new Map<string,any>();
  for(const row of rows){const previous=grouped.get(row.outcome_id);if(previous){previous.evidence_count+=Number(row.evidence_count||0);previous.correct_count+=Number(row.correct_count||0)}else grouped.set(row.outcome_id,{...row,evidence_count:Number(row.evidence_count||0),correct_count:Number(row.correct_count||0)})}
  return [...grouped.values()];
}

/** Birleşik Karne: the institution's target of different questions per outcome (20–100, default 30). */
async function learningSettings(request:Request,env:Env,user:AuthUser,url:URL):Promise<Response>{
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER'].includes(user.role))return forbidden();
  const institutionId=user.role==='SUPER_ADMIN'?url.searchParams.get('institutionId'):user.institution_id;
  if(!institutionId)return apiError(400,'INSTITUTION_REQUIRED','Kurum seçilmelidir.');
  if(request.method==='GET')return json({ok:true,institutionId,outcomeQuestionTarget:await outcomeQuestionTarget(env,institutionId),default:OUTCOME_QUESTION_TARGET,min:20,max:100});
  if(request.method!=='PUT')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
  const body:any=await request.json().catch(()=>null);const target=Number(body?.outcomeQuestionTarget);
  if(!Number.isInteger(target)||target<20||target>100)return apiError(400,'INVALID_TARGET','Kazanım başına soru hedefi 20 ile 100 arasında bir tam sayı olmalıdır.');
  if(!await one(env.DB.prepare('SELECT 1 FROM institutions WHERE id=?').bind(institutionId)))return notFound('Kurum bulunamadı.');
  await env.DB.batch([
   env.DB.prepare(`INSERT INTO institution_learning_settings(institution_id,outcome_question_target,updated_by,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(institution_id) DO UPDATE SET outcome_question_target=excluded.outcome_question_target,updated_by=excluded.updated_by,updated_at=CURRENT_TIMESTAMP`).bind(institutionId,target,user.id),
   env.DB.prepare(`INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)`).bind(crypto.randomUUID(),user.id,institutionId,'LEARNING_TARGET_UPDATED','institution',institutionId,JSON.stringify({outcomeQuestionTarget:target})),
  ]);
  return json({ok:true,institutionId,outcomeQuestionTarget:target});
}

/**
 * Birleşik Karne: teacher interventions per outcome (staff only). Teachers record only for outcomes in their subjects
 * (guidance teachers for any subject of their classes); managers for their institution. Rows are withdrawn, not edited.
 */
const INTERVENTION_KINDS=['ONE_TO_ONE','EXTRA_PRACTICE','CLASS_REVIEW','PARENT_CONTACT','GUIDANCE_REFERRAL','OTHER'];
async function learningInterventions(request:Request,env:Env,user:AuthUser,studentId:string,withdrawId:string|null):Promise<Response>{
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER'].includes(user.role))return forbidden('Öğretmen müdahalelerini yalnız okul personeli görür.');
  const access=await studentAccess(env,user,studentId);if(!access.allowed||!access.student)return forbidden('Bu öğrenci için erişiminiz bulunmuyor.');
  const subjects=access.subjectFilter?.length?access.subjectFilter:null;
  if(request.method==='GET'){
   const rows=await all<any>(env.DB.prepare(`SELECT li.id,li.outcome_id,li.kind,li.note,li.created_at,li.created_by,u.display_name created_by_name,o.subject_id
     FROM learning_interventions li JOIN users u ON u.id=li.created_by JOIN outcomes o ON o.id=li.outcome_id
     WHERE li.student_id=? AND li.institution_id=? AND li.withdrawn_at IS NULL ORDER BY li.created_at DESC LIMIT 500`).bind(studentId,access.student.institution_id));
   return json({ok:true,interventions:rows.filter(r=>!subjects||subjects.includes(r.subject_id)).map(({subject_id,...r})=>({...r,mine:r.created_by===user.id}))});
  }
  if(request.method!=='POST')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
  if(withdrawId){
   const row=await one<any>(env.DB.prepare('SELECT id,created_by FROM learning_interventions WHERE id=? AND student_id=? AND withdrawn_at IS NULL').bind(withdrawId,studentId));
   if(!row)return notFound('Müdahale kaydı bulunamadı.');
   if(row.created_by!==user.id&&!['SUPER_ADMIN','INSTITUTION_MANAGER'].includes(user.role))return forbidden('Yalnız kendi kaydınızı geri alabilirsiniz.');
   await env.DB.prepare('UPDATE learning_interventions SET withdrawn_at=CURRENT_TIMESTAMP,withdrawn_by=? WHERE id=?').bind(user.id,withdrawId).run();
   return json({ok:true,id:withdrawId,withdrawn:true});
  }
  const body:any=await request.json().catch(()=>null);
  const kind=String(body?.kind||''),outcomeId=String(body?.outcomeId||''),note=typeof body?.note==='string'?body.note.trim():'';
  if(!INTERVENTION_KINDS.includes(kind))return apiError(400,'INVALID_KIND','Müdahale türü geçersiz.');
  if(note.length>500)return apiError(400,'NOTE_TOO_LONG','Not en fazla 500 karakter olabilir.');
  const outcome=await one<any>(env.DB.prepare('SELECT id,subject_id FROM outcomes WHERE id=? AND active=1').bind(outcomeId));
  if(!outcome)return apiError(400,'INVALID_OUTCOME','Kazanım bulunamadı.');
  if(subjects&&!subjects.includes(outcome.subject_id))return forbidden('Bu kazanım sizin dersiniz dışında.');
  const id=crypto.randomUUID();
  await env.DB.batch([
   env.DB.prepare('INSERT INTO learning_interventions(id,institution_id,student_id,outcome_id,kind,note,created_by) VALUES(?,?,?,?,?,?,?)').bind(id,access.student.institution_id,studentId,outcomeId,kind,note||null,user.id),
   env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),user.id,access.student.institution_id,'LEARNING_INTERVENTION_ADDED','student',studentId,JSON.stringify({id,outcomeId,kind})),
  ]);
  return json({ok:true,id},201);
}

/**
 * Nibiru kazanım döngüsü: students the loop handed to a teacher (game not enough, or no questions to measure with).
 * The same people the notification went to see the row: the class's subject teacher for the outcome's subject and its
 * guidance teacher; managers see their institution, the Super Admin everything. Closing it records an intervention.
 */
const LOOP_STAFF=['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER'];
/* staff only: what opened a Nibiru study (counts per source, or the missed lesson) — never sent to students */
function loopTrigger(r:any){let t:any=null;try{t=r.trigger_json?JSON.parse(r.trigger_json):null;}catch{t=null;}const{trigger_json:_t,...rest}=r;
  return{...rest,trigger:t?{missedLesson:t.missedLesson||null,questions:t.questions??null,correct:t.correct??null,bySource:t.bySource||null}:null};}
function loopScopeSql(user:AuthUser){
  if(user.role==='SUPER_ADMIN')return {sql:'1=1',binds:[] as unknown[]};
  if(user.role==='INSTITUTION_MANAGER')return {sql:'l.institution_id=?',binds:[user.institution_id] as unknown[]};
  return {sql:`l.institution_id=? AND EXISTS(SELECT 1 FROM teacher_assignments ta WHERE ta.user_id=? AND ta.institution_id=l.institution_id AND ta.season_id=l.season_id AND ta.active=1 AND ta.class_id=e.class_id AND (ta.assignment_type='GUIDANCE' OR (ta.assignment_type='SUBJECT' AND ta.subject_id=o.subject_id)))`,binds:[user.institution_id,user.id] as unknown[]};
}
async function outcomeSupportQueue(request:Request,env:Env,user:AuthUser,url:URL,closeId:string|null):Promise<Response>{
  if(!LOOP_STAFF.includes(user.role))return forbidden('Kazanım destek listesi yalnız okul personeline açıktır.');
  const scope=loopScopeSql(user);
  const base=`FROM nibiru_outcome_loops l JOIN outcomes o ON o.id=l.outcome_id LEFT JOIN subjects s ON s.id=o.subject_id
    JOIN student_entities st ON st.id=l.student_id
    LEFT JOIN student_enrollments e ON e.student_id=l.student_id AND e.season_id=l.season_id AND e.institution_id=l.institution_id AND e.status='ACTIVE'
    LEFT JOIN classes c ON c.id=e.class_id
    LEFT JOIN coach_mini_tests mt ON mt.id=l.mini_test_id LEFT JOIN nibiru_game_rounds g ON g.id=l.game_round_id`;
  if(request.method==='GET'&&!closeId&&url.searchParams.get('status')==='GAPS'){
    /* owner 2 Dec 2026: no empty study for an outcome with nothing to study with; the teacher sees one line per outcome */
    const gs=user.role==='SUPER_ADMIN'?{sql:'1=1',binds:[] as unknown[]}:user.role==='INSTITUTION_MANAGER'?{sql:'g.institution_id=?',binds:[user.institution_id] as unknown[]}
      :{sql:`g.institution_id=? AND EXISTS(SELECT 1 FROM teacher_assignments ta WHERE ta.user_id=? AND ta.institution_id=g.institution_id AND ta.season_id=g.season_id AND ta.active=1 AND ta.class_id=g.class_id AND (ta.assignment_type='GUIDANCE' OR (ta.assignment_type='SUBJECT' AND ta.subject_id=o.subject_id)))`,binds:[user.institution_id,user.id] as unknown[]};
    const gaps=await all<any>(env.DB.prepare(`SELECT g.class_id,c.name class_name,o.id outcome_id,o.code outcome_code,o.title outcome_title,s.name subject_name,count(*) students,max(g.updated_at) updated_at
      FROM nibiru_content_gaps g JOIN outcomes o ON o.id=g.outcome_id LEFT JOIN subjects s ON s.id=o.subject_id LEFT JOIN classes c ON c.id=g.class_id
      WHERE ${gs.sql} GROUP BY g.class_id,o.id ORDER BY students DESC,o.code LIMIT 200`).bind(...gs.binds));
    return json({ok:true,status:'GAPS',gaps});
  }
  if(request.method==='GET'&&!closeId){
    const asked=url.searchParams.get('status');
    if(asked==='NOT_STARTED'){
      /* owner 2 Dec 2026: a Nibiru study not opened 7 days after it began running shows here as "başlamadı" */
      const rows=await all<any>(env.DB.prepare(`SELECT l.id,l.student_id,st.first_name,st.last_name,c.name class_name,o.id outcome_id,o.code outcome_code,o.title outcome_title,s.name subject_name,
          l.origin,l.trigger_json,l.activated_at,l.reminded_at,l.created_at
        ${base} WHERE l.status='ACTIVE' AND l.waiting=0 AND l.origin IN ('NIBIRU','MISSED_LESSON') AND l.started_at IS NULL AND datetime(l.activated_at)<=datetime('now','-7 days') AND ${scope.sql}
        ORDER BY l.activated_at LIMIT 200`).bind(...scope.binds));
      return json({ok:true,status:'NOT_STARTED',loops:rows.map(loopTrigger)});
    }
    const status=asked==='CLOSED'?'CLOSED':'TEACHER_REVIEW';
    const rows=await all<any>(env.DB.prepare(`SELECT l.id,l.student_id,st.first_name,st.last_name,c.name class_name,o.id outcome_id,o.code outcome_code,o.title outcome_title,s.name subject_name,
        l.teacher_reason,l.notified_at,l.created_at,l.closed_at,l.flow,l.misconceptions_json,l.game_best_percent,l.story_done_at,l.origin,l.trigger_json,mt.correct_count mini_correct,mt.question_count mini_total,g.correct_count game_correct,g.question_count game_total
      ${base} WHERE l.status=? AND l.origin<>'ASSIGNMENT' AND ${scope.sql} ORDER BY COALESCE(l.closed_at,l.notified_at,l.updated_at) DESC LIMIT 200`).bind(status,...scope.binds));
    /* owner 1 Dec: "dersi kaçırdı" ya da "derste vardı, zorlandı" — from the lesson attendance */
    const{lessonPresence}=await import('./lib/missed-outcomes');const pres=await lessonPresence(env,rows.map((r:any)=>({studentId:r.student_id,outcomeId:r.outcome_id})));
    return json({ok:true,status,loops:rows.map((r:any)=>{const p=pres.get(`${r.student_id}|${r.outcome_id}`);let mis:any[]=[];try{mis=r.misconceptions_json?JSON.parse(r.misconceptions_json):[];}catch{mis=[];}const{misconceptions_json:_m,...rest}=loopTrigger(r);return{...rest,misconceptions:(Array.isArray(mis)?mis:[]).map((m:any)=>({prompt:String(m?.prompt||''),text:String(m?.text||'')})),lesson:p?.lesson||null,lesson_date:p?.date||null};})});
  }
  if(request.method!=='POST'||!closeId)return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
  const row=await one<any>(env.DB.prepare(`SELECT l.id,l.student_id,l.institution_id,l.outcome_id,l.status ${base} WHERE l.id=? AND ${scope.sql}`).bind(closeId,...scope.binds));
  if(!row)return notFound('Kazanım destek kaydı bulunamadı.');
  if(row.status!=='TEACHER_REVIEW')return apiError(409,'ALREADY_CLOSED','Bu kayıt zaten kapatılmış.');
  const body:any=await request.json().catch(()=>null);
  const kind=String(body?.kind||''),note=typeof body?.note==='string'?body.note.trim():'';
  if(!INTERVENTION_KINDS.includes(kind))return apiError(400,'INVALID_KIND','Ne yaptığınızı seçin.');
  if(note.length>500)return apiError(400,'NOTE_TOO_LONG','Not en fazla 500 karakter olabilir.');
  const id=crypto.randomUUID();
  const done=await env.DB.batch([
   env.DB.prepare(`UPDATE nibiru_outcome_loops SET status='CLOSED',closed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='TEACHER_REVIEW'`).bind(closeId),
   env.DB.prepare(`INSERT INTO learning_interventions(id,institution_id,student_id,outcome_id,kind,note,created_by) SELECT ?,?,?,?,?,?,? WHERE changes()>0`).bind(id,row.institution_id,row.student_id,row.outcome_id,kind,note||null,user.id),
   env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),user.id,row.institution_id,'NIBIRU_LOOP_CLOSED','nibiru_outcome_loop',closeId,JSON.stringify({kind,interventionId:id})),
   env.DB.prepare(`UPDATE notifications SET read_at=COALESCE(read_at,CURRENT_TIMESTAMP) WHERE entity_type='nibiru_outcome_loop' AND entity_id=? AND recipient_user_id=?`).bind(closeId,user.id),
  ]);
  if(!Number(done[0].meta?.changes||0))return apiError(409,'ALREADY_CLOSED','Bu kayıt zaten kapatılmış.');
  return json({ok:true,id:closeId,interventionId:id});
}

/**
 * Dejavu, staff side (owner, 10 Nov 2026): a teacher, guidance teacher or manager prepares and previews the books of
 * the students they may see, one by one or for a whole class (at most DEJAVU_CLASS_LIMIT), and prints them in one PDF.
 * A subject teacher's book holds only their own subjects' outcomes. The answer key can be left out and printed apart.
 */
const DEJAVU_CLASS_LIMIT=40;
/** Owner, 16 Dec 2026: "dejavu kitabı sadece kurum yetkisinde ve süper admin yetkisinde olmalı" — the institution prints it or hands it out digitally. */
const DEJAVU_STAFF=['SUPER_ADMIN','INSTITUTION_MANAGER'];
function pdfResponse(bytes:ArrayBuffer,name:string){return new Response(bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${name}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}
async function bookAccess(env:Env,user:AuthUser,bookId:string){
  const book=await one<any>(env.DB.prepare('SELECT id,student_id,title FROM student_personal_books WHERE id=?').bind(bookId));if(!book)return null;
  const access=await studentAccess(env,user,book.student_id);return access.allowed?book:null;
}
async function staffDejavu(request:Request,env:Env,user:AuthUser,url:URL):Promise<Response|null>{
  const path=url.pathname;
  const forStudent=path.match(/^\/api\/reporting\/students\/([^/]+)\/dejavu$/);
  const bookPdf=path.match(/^\/api\/reporting\/dejavu\/([^/]+)\/(pdf|answer-key)$/);
  const forClass=path.match(/^\/api\/reporting\/classes\/([^/]+)\/dejavu(\/pdf)?$/);
  if(!forStudent&&!bookPdf&&!forClass)return null;
  if(!DEJAVU_STAFF.includes(user.role))return forbidden('Dejavu kitaplarını kurum yöneticisi hazırlar.');
  if(forStudent){
    const access=await studentAccess(env,user,forStudent[1]);if(!access.allowed)return forbidden('Bu öğrenci için erişiminiz bulunmuyor.');
    if(request.method==='GET'){
      const books=await all<any>(env.DB.prepare(`SELECT b.id,b.title,b.status,b.outcome_count,b.question_count,b.created_at,b.config_json,u.display_name generated_by_name,
          (SELECT count(*) FROM student_personal_book_items i WHERE i.book_id=b.id AND i.item_type='PRACTICE_QUESTION' AND i.student_answer IS NOT NULL) answered_count,
          (SELECT COALESCE(sum(i.correct),0) FROM student_personal_book_items i WHERE i.book_id=b.id AND i.item_type='PRACTICE_QUESTION') correct_count
        FROM student_personal_books b LEFT JOIN users u ON u.id=b.generated_by WHERE b.student_id=? ORDER BY b.created_at DESC LIMIT 30`).bind(forStudent[1]));
      return json({ok:true,books:books.map(({config_json,...b})=>({...b,shortages:(()=>{try{return JSON.parse(config_json||'{}').shortages||[]}catch{return []}})()}))});
    }
    if(request.method!=='POST')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
    const body:any=await request.json().catch(()=>({}));
    const built=await buildDejavuBook(env,{studentId:forStudent[1],generatedBy:user.id,title:body.title,outcomeLimit:body.outcomeLimit,subjectIds:access.subjectFilter,examGaps:examOutcomeGaps(env)});
    if('error' in built)return apiError(400,built.error,built.error==='ENROLLMENT_REQUIRED'?'Öğrencinin aktif kaydı bulunamadı.':'Bu öğrenci için henüz yeterli gelişim alanı kanıtı yok.');
    await audit(env.DB,user.id,access.student?.institution_id??null,'DEJAVU_BOOK_PREPARED','student',forStudent[1],{bookId:built.id,questions:built.questionCount});
    return json({ok:true,...built},201);
  }
  if(bookPdf){
    if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
    const book=await bookAccess(env,user,bookPdf[1]);if(!book)return notFound('Dejavu kitabı bulunamadı.');
    if(bookPdf[2]==='answer-key'){
      const ids=(await all<any>(env.DB.prepare(`SELECT bank_question_id id FROM student_personal_book_items WHERE book_id=? AND item_type='PRACTICE_QUESTION' ORDER BY sort_order`).bind(book.id))).map(r=>r.id);
      try{return pdfResponse(await renderDejavuAnswerKeyPdf(env,book.title||'Dejavu',ids),'dejavu-cevap-anahtari.pdf')}catch(e){if(e instanceof StudioPrintError)return apiError(422,e.code,e.message);throw e}
    }
    const prepared=await dejavuPrintInput(env,book.id,url.origin,url.searchParams.get('answerKey')==='0'?'NONE':'APPEND');if('error' in prepared)return prepared.error;
    try{return pdfResponse((await renderDejavuBookPdf(env,prepared.input)).bytes,'dejavu-kitap.pdf')}catch(e){if(e instanceof StudioPrintError)return apiError(422,e.code,e.message);throw e}
  }
  // a whole class
  const classId=forClass![1];
  const cls=await one<any>(env.DB.prepare('SELECT id,name,institution_id,season_id FROM classes WHERE id=?').bind(classId));if(!cls)return notFound('Sınıf bulunamadı.');
  const students=await all<any>(env.DB.prepare(`SELECT e.student_id id FROM student_enrollments e JOIN student_entities s ON s.id=e.student_id AND s.status='ACTIVE' WHERE e.class_id=? AND e.status='ACTIVE' ORDER BY s.last_name,s.first_name LIMIT ?`).bind(classId,DEJAVU_CLASS_LIMIT+1));
  if(students.length>DEJAVU_CLASS_LIMIT)return apiError(413,'CLASS_TOO_LARGE',`Toplu Dejavu tek seferde en çok ${DEJAVU_CLASS_LIMIT} öğrenci için hazırlanır.`);
  const allowed:{id:string;subjectFilter:string[]|null}[]=[];
  for(const st of students){const a=await studentAccess(env,user,st.id);if(a.allowed)allowed.push({id:st.id,subjectFilter:a.subjectFilter});}
  if(!allowed.length)return forbidden('Bu sınıf için erişiminiz bulunmuyor.');
  if(!forClass![2]&&request.method==='GET'){
    const rows=[];
    for(const st of allowed){
      const info=await one<any>(env.DB.prepare(`SELECT s.first_name,s.last_name,(SELECT json_object('id',b.id,'questionCount',b.question_count,'outcomeCount',b.outcome_count,'createdAt',b.created_at,
          'answered',(SELECT count(*) FROM student_personal_book_items i WHERE i.book_id=b.id AND i.item_type='PRACTICE_QUESTION' AND i.student_answer IS NOT NULL),
          'correct',(SELECT COALESCE(sum(i.correct),0) FROM student_personal_book_items i WHERE i.book_id=b.id AND i.item_type='PRACTICE_QUESTION'))
        FROM student_personal_books b WHERE b.student_id=s.id ORDER BY b.created_at DESC LIMIT 1) latest FROM student_entities s WHERE s.id=?`).bind(st.id));
      rows.push({studentId:st.id,firstName:info?.first_name,lastName:info?.last_name,subjectLimited:Boolean(st.subjectFilter),latest:info?.latest?JSON.parse(info.latest):null});
    }
    return json({ok:true,className:cls.name,limit:DEJAVU_CLASS_LIMIT,students:rows});
  }
  if(!forClass![2]){
    if(request.method!=='POST')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
    const results=[];
    for(const st of allowed){
      const built=await buildDejavuBook(env,{studentId:st.id,generatedBy:user.id,subjectIds:st.subjectFilter,examGaps:examOutcomeGaps(env)});
      results.push('error' in built?{studentId:st.id,error:built.error}:{studentId:st.id,bookId:built.id,questionCount:built.questionCount,shortages:built.shortages.length});
    }
    await audit(env.DB,user.id,cls.institution_id,'DEJAVU_CLASS_PREPARED','class',classId,{students:results.length,books:results.filter((r:any)=>r.bookId).length});
    return json({ok:true,className:cls.name,results},201);
  }
  if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
  // one PDF: each allowed student's newest printable book, in class order
  const merged=await PDFDocument.create();merged.setTitle(`Dejavu · ${cls.name}`);merged.setCreator('ANUNEX');
  const answerKey=url.searchParams.get('answerKey')==='1'?'APPEND':'NONE';let books=0;const skipped:string[]=[];
  for(const st of allowed){
    const latest=await one<any>(env.DB.prepare(`SELECT id FROM student_personal_books WHERE student_id=? AND question_count>0 ORDER BY created_at DESC LIMIT 1`).bind(st.id));
    if(!latest){skipped.push(st.id);continue;}
    const prepared=await dejavuPrintInput(env,latest.id,url.origin,answerKey);if('error' in prepared){skipped.push(st.id);continue;}
    try{const out=await renderDejavuBookPdf(env,prepared.input);const doc=await PDFDocument.load(out.bytes);for(const page of await merged.copyPages(doc,doc.getPageIndices()))merged.addPage(page);books++;}
    catch(e){if(e instanceof StudioPrintError){skipped.push(st.id);continue;}throw e}
  }
  if(!books)return apiError(409,'NO_PRINTABLE_BOOKS','Bu sınıfta basılabilir Dejavu kitabı yok; önce kitapları hazırlayın.');
  const bytes=await merged.save();
  const res=pdfResponse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,'dejavu-sinif.pdf');
  res.headers.set('X-Dejavu-Books',String(books));res.headers.set('X-Dejavu-Skipped',String(skipped.length));
  return res;
}

/**
 * Nibiru Öğrenme Evreni content (owner, 11 Nov 2026): teachers and managers write game content (pairs, sequences,
 * cloze, image regions, audio questions, math steps) for a verified outcome; it is checked for shape and key, and
 * served only after approval — platform content by the Super Admin, an institution's own content by its manager.
 * Content with unclear rights cannot be approved. Nothing is generated automatically.
 */
const LU_KINDS=['PAIRS','SEQUENCE','CLOZE','HOTSPOT','AUDIO_QUESTION','STEPS'];
const LU_RIGHTS=['OWNED','LICENSED','PUBLIC_DOMAIN','RESTRICTED','UNKNOWN'];
/** Öğrenme Evreni teacher tasks: give an outcome to a class or students, see who finished it, withdraw it. */
async function universeTasks(request:Request,env:Env,user:AuthUser,url:URL):Promise<Response|null>{
  const o=url.pathname==='/api/reporting/universe/task-outcomes';
  const m=url.pathname.match(/^\/api\/reporting\/universe\/tasks(?:\/([^/]+)(\/cancel)?)?$/);if(!m&&!o)return null;
  if(!TASK_STAFF.includes(user.role))return forbidden('Evren görevlerini okul personeli verir.');
  if(!(await featureEnabledFor(env,user,'LEARNING_UNIVERSE')))return apiError(403,'FEATURE_DISABLED','Öğrenme Evreni kurumunuz için henüz etkin değil.');
  const access=async(studentId:string)=>studentAccess(env,user,studentId);
  if(o){if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');const r=await classTaskOutcomes(env,user,url.searchParams.get('classId')||'',access);return r?json(r):forbidden('Bu sınıf için erişiminiz bulunmuyor.')}
  if(!m)return null;
  if(!m[1]){
    if(request.method==='GET')return json({ok:true,tasks:await listUniverseTasks(env,user,url.searchParams.get('classId'))});
    if(request.method!=='POST')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
    const r=await createUniverseTask(env,user,await request.json().catch(()=>({})),access);
    return r.ok?json(r,201):apiError(r.status,r.code,r.message);
  }
  if(m[2]){if(request.method!=='POST')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');return (await cancelUniverseTask(env,user,m[1]))?json({ok:true}):notFound('Görev bulunamadı.')}
  if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
  const d=await universeTaskDetail(env,user,m[1],access);return d?json(d):notFound('Görev bulunamadı.');
}

async function universeContents(request:Request,env:Env,user:AuthUser,url:URL):Promise<Response|null>{
  const path=url.pathname;
  if(!path.startsWith('/api/reporting/universe/'))return null;
  if(!['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER'].includes(user.role))return forbidden('Öğrenme Evreni içerikleri okul personeline açıktır.');
  if(path==='/api/reporting/universe/institution-usage'&&request.method==='GET'){
    const inst=user.role==='SUPER_ADMIN'?url.searchParams.get('institutionId'):user.role==='INSTITUTION_MANAGER'?user.institution_id:null;
    if(!inst)return forbidden('Kurum özeti kurum yöneticisi içindir.');
    if(user.role!=='SUPER_ADMIN'&&!(await featureEnabledFor(env,user,'LEARNING_UNIVERSE')))return json({ok:true,enabled:false});
    return json({ok:true,enabled:true,...await institutionUniverseUsage(env,inst)});
  }
  // Evren merkezi: outcomes to write for (staff), gaps / templates / usage (Super Admin only)
  if(path==='/api/reporting/universe/outcomes'&&request.method==='GET'){
    const g=Number(url.searchParams.get('gradeLevel'));if(!Number.isInteger(g)||g<4||g>12)return apiError(400,'INVALID_GRADE','Sınıf 4–12 arasında olmalı.');
    const yr=url.searchParams.get('academicYear');return json({ok:true,outcomes:await authoringOutcomes(env,g,url.searchParams.get('q')?.trim()||null,yr&&/^\d{4}-\d{4}$/.test(yr)?yr:null,await teacherScope(env,user,'o.grade_level','o.subject_id'))});
  }
  if(['/api/reporting/universe/gaps','/api/reporting/universe/templates','/api/reporting/universe/usage'].includes(path)||path.startsWith('/api/reporting/universe/templates/')){
    if(user.role!=='SUPER_ADMIN')return forbidden('Evren merkezi Süper Admin içindir.');
    if(path==='/api/reporting/universe/gaps'&&request.method==='GET'){const g=Number(url.searchParams.get('gradeLevel'))||null;return json({ok:true,gaps:await contentGaps(env,{academicYear:url.searchParams.get('academicYear'),gradeLevel:g})})}
    if(path==='/api/reporting/universe/templates'&&request.method==='GET')return json({ok:true,templates:await listTemplates(env),rules:XP_RULES});
    if(path==='/api/reporting/universe/usage'&&request.method==='GET')return json({ok:true,...await universeUsage(env)});
    const tm=path.match(/^\/api\/reporting\/universe\/templates\/([A-Z_]+)$/);
    if(tm&&request.method==='POST'){const r=await updateTemplate(env,user,tm[1],await request.json().catch(()=>({})));return r.ok?json({ok:true}):apiError(r.status,r.code,r.message)}
    return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
  }
  /* owner 15 Dec 2026: "oyunların göründüğü bir yer yok sadece onay yeri var … filtreleme sınıf ve ders bazlı olmalı en azından
     rehber veya öğretmen ona uygun iş yapabilmeli": the approved games, outcome by outcome, for staff to find and give */
  if(path==='/api/reporting/universe/library'&&request.method==='GET'){
    const sc=await teacherScope(env,user,'o.grade_level','o.subject_id');
    const rows=await all<any>(env.DB.prepare(`SELECT o.id outcome_id,o.code,o.title,o.grade_level,sj.name subject_name,c.content_kind,count(*) n,max(c.reviewed_at) last_at
      FROM lu_game_contents c JOIN outcomes o ON o.id=c.outcome_id LEFT JOIN subjects sj ON sj.id=o.subject_id
      WHERE c.review_status='APPROVED' AND (c.owner_type='PLATFORM' OR (c.owner_type='INSTITUTION' AND c.owner_id=?))${sc?` AND ${sc.sql}`:''}
      GROUP BY o.id,c.content_kind ORDER BY o.grade_level,o.code LIMIT 3000`).bind(user.institution_id||'',...(sc?sc.args:[])));
    const by=new Map<string,any>();
    for(const r of rows){let o=by.get(r.outcome_id);if(!o){o={outcome:{id:r.outcome_id,code:r.code,title:r.title,gradeLevel:r.grade_level,subject:r.subject_name||null},kinds:{},games:0,updatedAt:r.last_at};by.set(r.outcome_id,o)}o.kinds[r.content_kind]=Number(r.n);o.games+=Number(r.n);if(String(r.last_at||'')>String(o.updatedAt||''))o.updatedAt=r.last_at}
    return json({ok:true,library:[...by.values()]});
  }
  /* owner 3 Dec 2026: one outcome's game activities looked at together and decided in one step (Super Admin) */
  if(path==='/api/reporting/universe/bundles'&&request.method==='GET'){
    if(user.role!=='SUPER_ADMIN')return forbidden('Kazanım paketlerini Süper Admin onaylar.');
    const g=Number(url.searchParams.get('gradeLevel'))||null;
    return json({ok:true,bundles:await reviewBundles(env,{gradeLevel:g})});
  }
  const bd=path.match(/^\/api\/reporting\/universe\/bundles\/([^/]+)\/decide$/);
  if(bd&&request.method==='POST'){
    if(user.role!=='SUPER_ADMIN')return forbidden('Kazanım paketlerini Süper Admin onaylar.');
    const r=await decideBundle(env,user,decodeURIComponent(bd[1]),await request.json().catch(()=>({})));
    return r.ok?json(r):json({ok:false,error:{code:r.code,message:r.message,details:{problems:(r as any).problems||[]}}},r.status);
  }
  if(path==='/api/reporting/universe/contents'&&request.method==='GET'){
    const outcomeId=url.searchParams.get('outcomeId'),status=url.searchParams.get('status');
    const rows=await all<any>(env.DB.prepare(`SELECT c.id,c.content_kind,c.outcome_id,o.code outcome_code,o.title outcome_title,c.grade_level,c.academic_year,c.title,c.review_status,c.copyright_status,c.owner_type,c.owner_id,c.created_at,c.reviewed_at,c.public_json
      FROM lu_game_contents c JOIN outcomes o ON o.id=c.outcome_id
      WHERE (?='SUPER_ADMIN' OR (c.owner_type='INSTITUTION' AND c.owner_id=?) OR (c.owner_type='PLATFORM' AND c.review_status='APPROVED'))
        AND (? IS NULL OR c.outcome_id=?) AND (? IS NULL OR c.review_status=?) ORDER BY c.updated_at DESC LIMIT 200`).bind(user.role,user.institution_id,outcomeId,outcomeId,status,status));
    return json({ok:true,contents:rows.map(({public_json,...r})=>({...r,content:JSON.parse(public_json||'{}')}))});
  }
  if(path==='/api/reporting/universe/contents/bulk'&&request.method==='POST'){
    const r=await importContentPack(env,user,await request.json().catch(()=>({})));
    return r.ok?json(r,201):apiError(r.status,r.code,r.message);
  }
  if(path==='/api/reporting/universe/contents'&&request.method==='POST'){
    const b:any=await request.json().catch(()=>({}));
    const kind=String(b.contentKind||'');if(!LU_KINDS.includes(kind))return apiError(400,'INVALID_KIND','İçerik türü geçersiz.');
    const outcome=await one<any>(env.DB.prepare(`SELECT o.id,o.subject_id,o.grade_level,cv.academic_year FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.id=? AND o.active=1 AND cv.verified=1`).bind(String(b.outcomeId||'')));
    if(!outcome)return apiError(409,'OUTCOME_NOT_VERIFIED','İçerik yalnız doğrulanmış bir MEB kazanımına bağlanabilir.');
    const errors=validateContent(kind,b.public,b.answer);if(errors.length)return apiError(400,'INVALID_CONTENT',errors.join(' '));
    const rights=LU_RIGHTS.includes(String(b.copyrightStatus))?String(b.copyrightStatus):'UNKNOWN';
    const ownerType=user.role==='SUPER_ADMIN'?'PLATFORM':'INSTITUTION',ownerId=ownerType==='PLATFORM'?null:user.institution_id;
    if(ownerType==='INSTITUTION'&&!ownerId)return forbidden('Kurum bilgisi bulunamadı.');
    const id=crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO lu_game_contents(id,content_kind,outcome_id,academic_year,grade_level,subject_id,title,public_json,answer_json,difficulty,owner_type,owner_id,copyright_status,review_status,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'REVIEW',?)`)
      .bind(id,kind,outcome.id,outcome.academic_year,outcome.grade_level,outcome.subject_id,typeof b.title==='string'?b.title.slice(0,160):null,JSON.stringify(b.public),JSON.stringify(b.answer),Number.isInteger(b.difficulty)&&b.difficulty>=1&&b.difficulty<=5?b.difficulty:null,ownerType,ownerId,rights,user.id).run();
    await audit(env.DB,user.id,ownerId,'LU_CONTENT_SUBMITTED','lu_game_content',id,{kind,outcomeId:outcome.id});
    return json({ok:true,id,status:'REVIEW'},201);
  }
  const rv=path.match(/^\/api\/reporting\/universe\/contents\/([^/]+)\/review$/);
  if(rv&&request.method==='POST'){
    const c=await one<any>(env.DB.prepare('SELECT * FROM lu_game_contents WHERE id=?').bind(rv[1]));if(!c)return notFound('İçerik bulunamadı.');
    const may=c.owner_type==='PLATFORM'?user.role==='SUPER_ADMIN':(user.role==='SUPER_ADMIN'||(user.role==='INSTITUTION_MANAGER'&&user.institution_id===c.owner_id));
    if(!may)return forbidden('Bu içeriği onaylama yetkiniz yok.');
    const b:any=await request.json().catch(()=>({}));const decision=b.decision==='APPROVED'?'APPROVED':b.decision==='REJECTED'?'REJECTED':null;
    if(!decision)return apiError(400,'INVALID_DECISION','Karar APPROVED ya da REJECTED olmalı.');
    if(decision==='APPROVED'){
      if(!['OWNED','LICENSED','PUBLIC_DOMAIN'].includes(c.copyright_status))return apiError(409,'RIGHTS_REQUIRED','Kullanım hakkı belirsiz içerik onaylanamaz.');
      const errors=validateContent(c.content_kind,JSON.parse(c.public_json||'{}'),JSON.parse(c.answer_json||'{}'));if(errors.length)return apiError(409,'INVALID_CONTENT',errors.join(' '));
    }
    await env.DB.prepare(`UPDATE lu_game_contents SET review_status=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(decision,user.id,c.id).run();
    await audit(env.DB,user.id,c.owner_id,'LU_CONTENT_REVIEWED','lu_game_content',c.id,{decision});
    return json({ok:true,id:c.id,status:decision});
  }
  return apiError(404,'NOT_FOUND','Bulunamadı.');
}

/** Birleşik Karne: 3. ay, 6. ay and year-end views of the same outcome record (cumulative from the school year start). */
async function outcomePeriodReport(env:Env,user:AuthUser,studentId:string,url:URL):Promise<Response>{
  const access=await studentAccess(env,user,studentId);if(!access.allowed||!access.student)return forbidden('Bu öğrenci için birleşik rapor erişiminiz bulunmuyor.');
  const season=await one<any>(env.DB.prepare('SELECT academic_year,started_at FROM institution_seasons WHERE id=?').bind(access.student.season_id));
  const academicYear=url.searchParams.get('academicYear')||season?.academic_year;if(!academicYear||!/^\d{4}-\d{4}$/.test(academicYear))return apiError(400,'INVALID_YEAR','Eğitim yılı geçersiz.');
  const target=await outcomeQuestionTarget(env,access.student.institution_id);
  const learnerView=user.role==='STUDENT'||user.role==='PARENT';
  const current=await unifiedOutcomeEvidence(env,studentId,{learnerView,subjectIds:access.subjectFilter||null,academicYear,target});
  const meta=new Map(current.map(o=>[o.outcomeId,{code:o.code,title:o.title,subjectName:o.subjectName}]));
  const result=await periodOutcomeEvidence(env,studentId,{learnerView,academicYear,target,seasonStart:season?.academic_year===academicYear?season?.started_at:null,allowedOutcomeIds:new Set(meta.keys())});
  return json({ok:true,academicYear,rules:{target,learned:LEARNED_RULE},...result,trajectories:result.trajectories.map(t=>({...t,...meta.get(t.outcomeId)}))});
}

/** Birleşik Karne step 1: one record per outcome from every source (see lib/unified-outcome-evidence). Same access as the combined report. */
async function outcomeEvidenceReport(env:Env,user:AuthUser,studentId:string,url:URL):Promise<Response>{
  const access=await studentAccess(env,user,studentId);if(!access.allowed||!access.student)return forbidden('Bu öğrenci için birleşik rapor erişiminiz bulunmuyor.');
  const academicYear=url.searchParams.get('academicYear');if(academicYear&&!/^\d{4}-\d{4}$/.test(academicYear))return apiError(400,'INVALID_YEAR','Eğitim yılı geçersiz.');
  const target=await outcomeQuestionTarget(env,access.student.institution_id);
  const outcomes=await unifiedOutcomeEvidence(env,studentId,{learnerView:user.role==='STUDENT'||user.role==='PARENT',subjectIds:access.subjectFilter||null,academicYear,target});
  const recommendations=await studyRecommendations(env,studentId,access.student.institution_id,outcomes);
  // Öğrenme Evreni PR-4: the six learning stages and the delayed-review hint, from the same karne record
  const now=Date.now();
  const staged=outcomes.map(o=>{const {stage,stageLabel,reviewDue}=stageOf(o,now);return {...o,stage,stageLabel,reviewDue}});
  return json({ok:true,student:{id:access.student.id,name:`${access.student.first_name} ${access.student.last_name}`},rules:{target,learned:LEARNED_RULE},outcomes:staged,recommendations});
}

async function combinedReport(env:Env,user:AuthUser,studentId:string,url:URL):Promise<Response>{
  const access=await studentAccess(env,user,studentId);if(!access.allowed||!access.student)return forbidden('Bu öğrenci için birleşik rapor erişiminiz bulunmuyor.');
  const publishedView=user.role==='STUDENT'||user.role==='PARENT';
  const examParams:any[]=[studentId];let examAccessSql='';
  if(user.role==='STUDENT'||user.role==='PARENT')examAccessSql+=` AND EXISTS (SELECT 1 FROM exam_delivery_profiles publication WHERE publication.exam_id=e.id AND publication.result_freeze_status='PUBLISHED' AND publication.published_at IS NOT NULL AND (publication.result_publish_at IS NULL OR datetime(publication.result_publish_at)<=CURRENT_TIMESTAMP))`;
  if(access.subjectFilter?.length){examAccessSql+=` AND EXISTS (SELECT 1 FROM subject_results sr2 WHERE sr2.participant_id=ep.id AND sr2.subject_id IN (${placeholders(access.subjectFilter)}))`;examParams.push(...access.subjectFilter)}
  const snapshotRows=publishedView?await all<any>(env.DB.prepare(`SELECT snap.exam_id,${examOutcomePayloadSql('snap')} payload_json,snap.snapshot_version FROM exam_result_snapshots snap
    JOIN exam_delivery_profiles p ON p.exam_id=snap.exam_id AND p.snapshot_version=snap.snapshot_version
    WHERE snap.student_id=? AND p.result_freeze_status='PUBLISHED' AND p.published_at IS NOT NULL
    AND (p.result_publish_at IS NULL OR datetime(p.result_publish_at)<=CURRENT_TIMESTAMP) ORDER BY p.published_at DESC LIMIT 100`).bind(studentId)):[];
  const snapshotPayloads=snapshotRows.map(row=>{try{const data=JSON.parse(row.payload_json||'null');return data?.schemaVersion===1&&data.exam&&Array.isArray(data.subjects)&&Array.isArray(data.outcomes)?{...row,data}:null}catch{return null}});
  const unavailableSnapshotExamIds=snapshotRows.filter((_,i)=>!snapshotPayloads[i]).map(row=>row.exam_id);
  const usableSnapshots=snapshotPayloads.filter((row):row is NonNullable<typeof row>=>!!row);
  const allExams=publishedView?usableSnapshots.map(row=>({...row.data.exam,snapshot_version:row.snapshot_version})):
    await all<any>(env.DB.prepare(`SELECT e.id exam_id,e.title,e.exam_date,e.exam_type,e.academic_year,er.correct_count,er.wrong_count,er.blank_count,er.net,er.score,er.success_percent,er.institution_rank,ep.booklet_code
    FROM exam_participants ep JOIN exams e ON e.id=ep.exam_id JOIN exam_results er ON er.participant_id=ep.id
    WHERE ep.student_id=? ${examAccessSql} ORDER BY coalesce(e.exam_date,er.created_at) DESC LIMIT 100`).bind(...examParams));
  // A050: the report is for one chosen period (academic year); the list of periods comes from the student's own exams
  const availableYears=[...new Set(allExams.map((e:any)=>String(e.academic_year||'')).filter(Boolean))].sort().reverse();
  const requestedYear=url.searchParams.get('academicYear');const selectedAcademicYear=requestedYear&&availableYears.includes(requestedYear)?requestedYear:null;
  if(selectedAcademicYear){const kept=allExams.filter((e:any)=>String(e.academic_year)===selectedAcademicYear);allExams.length=0;allExams.push(...kept);}
  const availableIds=new Set(allExams.map(x=>String(x.exam_id)));const requested=(url.searchParams.get('examIds')||'').split(',').map(x=>x.trim()).filter(Boolean);const selectedIds=(requested.length?requested.filter(x=>availableIds.has(x)):allExams.slice(0,20).map(x=>String(x.exam_id)));
  if(!selectedIds.length)return json({ok:true,availableYears,selectedAcademicYear,student:access.student,restrictedToSubjects:access.restricted,availableExams:allExams,unavailableSnapshotExamIds,selectedExamIds:[],exams:[],subjectTrend:[],subjectSummary:[],outcomes:[],developing:[],strong:[],summary:null});
  const examSet=new Set(selectedIds);const selectedExams=allExams.filter(x=>examSet.has(String(x.exam_id)));
  const examSql=placeholders(selectedIds);const subjectParams:any[]=[studentId,...selectedIds];let subjectFilterSql='';if(access.subjectFilter?.length){subjectFilterSql=` AND sr.subject_id IN (${placeholders(access.subjectFilter)})`;subjectParams.push(...access.subjectFilter)}
  const subjectTrend=publishedView?usableSnapshots.filter(row=>examSet.has(String(row.exam_id))).flatMap(row=>row.data.subjects.map((subject:any)=>({...subject,exam_id:row.exam_id,title:row.data.exam.title,exam_date:row.data.exam.exam_date}))):await all<any>(env.DB.prepare(`SELECT e.id exam_id,e.title,e.exam_date,s.id subject_id,s.code subject_code,s.name subject_name,sr.correct_count,sr.wrong_count,sr.blank_count,sr.net,sr.success_percent
    FROM exam_participants ep JOIN exams e ON e.id=ep.exam_id JOIN subject_results sr ON sr.participant_id=ep.id JOIN subjects s ON s.id=sr.subject_id
    WHERE ep.student_id=? AND ep.exam_id IN (${examSql}) ${subjectFilterSql}
    ORDER BY s.name,coalesce(e.exam_date,e.created_at),e.title`).bind(...subjectParams));
  const outcomeParams:any[]=[studentId,...selectedIds];let outcomeFilterSql='';if(access.subjectFilter?.length){outcomeFilterSql=` AND o.subject_id IN (${placeholders(access.subjectFilter)})`;outcomeParams.push(...access.subjectFilter)}
  const outcomeRaw=publishedView?mergeSnapshotOutcomes(usableSnapshots.filter(row=>examSet.has(String(row.exam_id))).flatMap(row=>row.data.outcomes)):await all<any>(env.DB.prepare(`SELECT o.id outcome_id,o.code,o.topic,o.subtopic,o.title,s.id subject_id,s.name subject_name,sum(r.evidence_count) evidence_count,sum(r.correct_count) correct_count
    FROM outcome_results r JOIN outcomes o ON o.id=r.outcome_id JOIN subjects s ON s.id=o.subject_id
    WHERE r.student_id=? AND r.exam_id IN (${examSql}) ${outcomeFilterSql}
    GROUP BY o.id,o.code,o.topic,o.subtopic,o.title,s.id,s.name ORDER BY s.name,o.topic,o.title`).bind(...outcomeParams));
  const outcomes=outcomeRaw.map(o=>{const evidence=Number(o.evidence_count||0),correct=Number(o.correct_count||0),rate=evidence?correct/evidence:0;return {...o,evidence_count:evidence,correct_count:correct,success_rate:rate,mastery_status:masteryStatus(correct,evidence)}});
  const subjectGroups=new Map<string,any[]>();for(const row of subjectTrend){if(!subjectGroups.has(row.subject_id))subjectGroups.set(row.subject_id,[]);subjectGroups.get(row.subject_id)!.push(row)}
  const subjectSummary=[...subjectGroups.values()].map(rows=>{const ordered=[...rows].sort((a,b)=>String(a.exam_date||'').localeCompare(String(b.exam_date||'')));const first=ordered[0],last=ordered.at(-1);const avg=rows.reduce((s,r)=>s+Number(r.net||0),0)/rows.length;return {subject_id:first.subject_id,subject_name:first.subject_name,exam_count:rows.length,first_net:Number(first.net||0),last_net:Number(last?.net||0),delta_net:Number((Number(last?.net||0)-Number(first.net||0)).toFixed(4)),average_net:Number(avg.toFixed(4))}});
  let summary:any=null;let examsForClient=selectedExams;
  if(access.restricted){examsForClient=selectedExams.map(({correct_count,wrong_count,blank_count,net,score,success_percent,institution_rank,...rest})=>rest)}else{const chronological=[...selectedExams].sort((a,b)=>String(a.exam_date||'').localeCompare(String(b.exam_date||'')));const first=chronological[0],last=chronological.at(-1);const avg=selectedExams.reduce((s,e)=>s+Number(e.net||0),0)/selectedExams.length;summary={exam_count:selectedExams.length,first_net:Number(first?.net||0),last_net:Number(last?.net||0),delta_net:Number((Number(last?.net||0)-Number(first?.net||0)).toFixed(4)),average_net:Number(avg.toFixed(4)),latest_rank:last?.institution_rank||null}}
  return json({ok:true,availableYears,selectedAcademicYear,student:access.student,unavailableSnapshotExamIds,restrictedToSubjects:access.restricted,availableExams:allExams.map(e=>access.restricted?{exam_id:e.exam_id,title:e.title,exam_date:e.exam_date,exam_type:e.exam_type,academic_year:e.academic_year}:e),selectedExamIds:selectedIds,exams:examsForClient,summary,subjectTrend,subjectSummary,outcomes,developing:outcomes.filter(o=>o.mastery_status==='DEVELOPING').sort((a,b)=>a.success_rate-b.success_rate),strong:outcomes.filter(o=>o.mastery_status==='STRONG').sort((a,b)=>b.success_rate-a.success_rate)});
}

export default {async fetch(request:Request,env:Env):Promise<Response>{const url=new URL(request.url);if(!url.pathname.startsWith('/api/reporting'))return answerApp.fetch(request,env);try{const auth=await requireUser(env,request);if(auth instanceof Response)return auth;if(url.pathname==='/api/reporting/institution/frozen-rubric-summary'||url.pathname==='/api/reporting/guidance/frozen-rubric-summary'){if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');if(url.pathname.includes('/guidance/')){const cls=await guidanceReportClass(env,auth,url);if(!cls)return forbidden();return await cohortRubricReport(env,auth,url,cls);}return await cohortRubricReport(env,auth,url);}if(url.pathname==='/api/reporting/institution/frozen-learning-summary'||url.pathname==='/api/reporting/guidance/frozen-learning-summary'){if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');if(url.pathname.includes('/guidance/')){const cls=await guidanceReportClass(env,auth,url);if(!cls)return forbidden();return await cohortLearningReport(env,auth,url,cls);}return await cohortLearningReport(env,auth,url);}if(url.pathname==='/api/reporting/guidance/classes'||url.pathname==='/api/reporting/guidance/frozen-exams'||url.pathname==='/api/reporting/guidance/frozen-summary'){if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');if(url.pathname.endsWith('/classes'))return await listGuidanceReportClasses(env,auth,url);return await guidanceFrozenReport(env,auth,url,url.pathname.endsWith('/frozen-exams')?'exams':'summary');}if(url.pathname==='/api/reporting/institution/frozen-exams'){if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');return await listInstitutionFrozenExams(env,auth,url);}if(url.pathname==='/api/reporting/institution/frozen-summary'){if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');return await institutionFrozenSummary(env,auth,url);}const activity=handleFrozenFoyGameReport(request,env,auth);if(activity)return await activity;const expanded=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/frozen-expanded$/);if(expanded){if(request.method!=='GET')return apiError(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');return await selectedExpandedFrozenReport(request,env,auth,expanded[1],url);}if(url.pathname==='/api/reporting/students'&&request.method==='GET')return listStudents(env,auth,url);const combinedFrozen=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/frozen-combined$/);if(combinedFrozen&&request.method==='GET')return selectedCombinedFrozenReport(env,auth,combinedFrozen[1],url);const miniTests=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/frozen-mini-tests$/);if(miniTests&&request.method==='GET')return selectedFrozenMiniTestReport(env,auth,miniTests[1],url);const miniRuns=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/mini-test-runs$/);if(miniRuns&&request.method==='GET')return await listFrozenMiniTestRuns(env,auth,miniRuns[1],url);const practiceRuns=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/practice-runs$/);if(practiceRuns&&request.method==='GET')return listFrozenPracticeRuns(env,auth,practiceRuns[1],url);const practice=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/frozen-practice$/);if(practice&&request.method==='GET')return selectedFrozenPracticeReport(env,auth,practice[1],url);const frozen=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/frozen-exams$/);if(frozen&&request.method==='GET')return selectedFrozenExamReport(env,auth,frozen[1],url);const combined=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/combined$/);if(combined&&request.method==='GET')return combinedReport(env,auth,combined[1],url);if(url.pathname==='/api/reporting/learning-settings')return learningSettings(request,env,auth,url);const dejavuStaff=await staffDejavu(request,env,auth,url);if(dejavuStaff)return dejavuStaff;const tasks=await universeTasks(request,env,auth,url);if(tasks)return tasks;const universe=await universeContents(request,env,auth,url);if(universe)return universe;const loopQueue=url.pathname.match(/^\/api\/reporting\/outcome-loops(?:\/([^/]+)\/close)?$/);if(loopQueue)return outcomeSupportQueue(request,env,auth,url,loopQueue[1]||null);const interventions=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/interventions(?:\/([^/]+)\/withdraw)?$/);if(interventions)return learningInterventions(request,env,auth,interventions[1],interventions[2]||null);const periods=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/outcome-evidence\/periods$/);if(periods&&request.method==='GET')return outcomePeriodReport(env,auth,periods[1],url);const termR=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/term-report(\/notes)?$/);if(termR){const acc=await studentAccess(env,auth,termR[1]);if(!termR[2]&&request.method==='GET')return termReport(env,auth,acc,termR[1],url);if(termR[2]&&request.method==='POST'){if(request.headers.get('Origin')!==url.origin)return apiError(403,'FORBIDDEN','İsteği ANUNEX üzerinden başlatın.');const scope=auth.role==='TEACHER'&&acc.student?await loadPermissionScope(env.DB,auth,acc.student.season_id):null;return saveTermNote(env,auth,acc,termR[1],await request.json().catch(()=>({})),scope as any)}}if(url.pathname==='/api/reporting/term-reports/publish'&&request.method==='POST'){if(request.headers.get('Origin')!==url.origin)return apiError(403,'FORBIDDEN','İsteği ANUNEX üzerinden başlatın.');return publishTerm(env,auth,await request.json().catch(()=>({})))}const evidence=url.pathname.match(/^\/api\/reporting\/students\/([^/]+)\/outcome-evidence$/);if(evidence&&request.method==='GET')return outcomeEvidenceReport(env,auth,evidence[1],url);return notFound('Raporlama API yolu bulunamadı.')}catch(e){console.error('Reporting error',e);return apiError(500,'SERVER_ERROR','Rapor hazırlanırken sunucu hatası oluştu.')}}} satisfies ExportedHandler<Env>;
