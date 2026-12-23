import { claimsAction, honestFallback, howToAnswer } from './nibiru-honesty';
import type { AuthUser, Env } from '../types';
import { centralOpenToAllSql } from './exam-audience';
import {checkNibiruAnswer,NIBIRU_SAFE_ANSWER} from './nibiru-answer-policy';
import { all, one, uuid } from './db';
import { publishedForLearnersSql } from './exam-schedule';
import { createOrReuseDailyCoachPlan, coachPlanSummary, type CoachPlanResult } from './education-coach';
import { externalPersonalDataGate } from './privacy-external-gate';
import { minimizeNibiruAiMessages } from './privacy-minimization';
import { chooseNibiruModelDecision, runNibiruInference, type NibiruInferenceResult, type NibiruStickyRouting, type NibiruWorkload } from './nibiru-model-router';
import { routeNibiruSpecialist } from './nibiru-specialists';
import { clarifyAnswer, conversationAnswer, conversationKind } from './nibiru-conversation';
import { NIBIRU_SAFETY_ANSWER, flagSafetyFromNibiru, isPersonalHarm } from './guidance-center';
import { geminiNibiru, saveTurns } from './nibiru-gemini';
import { dataActions, dataAnswer, isDataQuestion, knowledgeAnswer } from './nibiru-knowledge';
import type { NibiruSpecialist } from './nibiru-specialists';

export type NibiruIntent =
  | 'GREETING'
  | 'HELP'
  | 'STUDENT_GENERAL'
  | 'LATEST_EXAM'
  | 'TODAY_PLAN'
  | 'WEAK_OUTCOMES'
  | 'CLASS_SUMMARY'
  | 'INSTITUTION_SUMMARY'
  | 'TODAY_STATUS'
  | 'SENSITIVE_LABEL'
  | 'PSYCHOLOGICAL_MEDICAL'
  | 'GENERAL_ACADEMIC'
  | 'OUT_OF_SCOPE'
  | 'UNKNOWN';

export type NibiruResult = {
  answer: string;
  intent: NibiruIntent;
  studentId: string | null;
  examId: string | null;
  outcome: 'ANSWERED' | 'REDIRECTED' | 'DENIED' | 'ERROR';
  coachPlan?: CoachPlanResult | null;
  orchestration: {
    specialist: string;
    specialistLabel: string;
    workload: string;
    routerMode: string;
    gatewayConfigured: boolean;
    selectedFamily: string | null;
    fallbackUsed: boolean;
    attempts: Array<{ family: string; ok: boolean; transport?: string }>;
  };
  persistenceWarning?: string;
  /** Clickable next questions (11 Nov 2026 conversation layer). */
  suggestions?: string[];
};

const AI_PREFIX = 'Nibiru:';

function lower(value: string) {
  return value.toLocaleLowerCase('tr-TR').trim();
}

export function detectNibiruIntent(message: string, previous?: string | null): NibiruIntent {
  const m = lower(message);
  if (!m) return 'HELP';
  if (/^(merhaba|selam|selamlar|günaydın|iyi akşamlar|iyi geceler|hey|naber|nasılsın)[.! ]*$/.test(m)) return 'GREETING';
  if (/(yardım|neler yapabilirsin|ne sorabilirim|komutlar)/.test(m)) return 'HELP';
  if (/(başarısız mı|tembel mi|zeki mi|yetersiz mi|kötü öğrenci|iyi öğrenci)/.test(m)) return 'SENSITIVE_LABEL';
  if (/(depres|anksiy|adhd|dikkat eksik|disleksi|otizm|psikolog|psikolojik|zeka testi|tanı koy)/.test(m)) return 'PSYCHOLOGICAL_MEDICAL';
  if (/(bugün ne yap|bugün ne çalış|ne çalışalım|çalışma plan|bugünkü çalışma)/.test(m)) return 'TODAY_PLAN';
  if (/(sınav ne oldu|son sınav|son deneme|en son deneme|geçen sınav|geçen deneme|sınav sonucu|sonuçlarım|sonucum|kaç net|netlerim|kaç puan|puanım|sınav nasıl|deneme ne oldu|son denemede|sınavdaki durum|sınav performans|performansım)/.test(m)) return 'LATEST_EXAM';
  if (/(öğrencim nasıl|çocuğum nasıl|kızım nasıl|oğlum nasıl|genel durumu|gelişimi nasıl)/.test(m)) return 'STUDENT_GENERAL';
  if (/(hangi konu|hangi kazanım|nerede zorlan|eksik konu|gelişime açık|zayıf kazanım)/.test(m)) return 'WEAK_OUTCOMES';
  if (/(sınıfım nasıl|sınıf nasıl|öğrencilerim nasıl|sınıf özeti|şube nasıl)/.test(m)) return 'CLASS_SUMMARY';
  if (/(kurumum nasıl|okulum nasıl|kurum özeti|genel kurum|akademik durum)/.test(m)) return 'INSTITUTION_SUMMARY';
  if (/(bugün ne oldu|bugün durum|bugünkü durum|bugün kaç)/.test(m)) return 'TODAY_STATUS';
  if (/^(ne oldu|durum ne|son durum)[?!. ]*$/.test(m) && previous) return previous as NibiruIntent;
  if (/(hava|maç|futbol|borsa|dolar|euro|yemek tarifi|film|dizi|magazin|siyaset|seçim|tatil oteli|alışveriş)/.test(m)) return 'OUT_OF_SCOPE';
  if (/(öğrenci|sınav|ders|okul|çalış|kazanım|konu|föy|ödev|öğren|öğretmen|net|puan|başarı|gelişim)/.test(m)) return 'GENERAL_ACADEMIC';
  return 'UNKNOWN';
}

function parseClassHint(message: string) {
  const match = message.toLocaleUpperCase('tr-TR').match(/\b(\d{1,2})\s*[\/-]\s*([A-ZÇĞİÖŞÜ])\b/);
  return match ? { grade: Number(match[1]), section: match[2] } : null;
}

async function childIds(env: Env, user: AuthUser) {
  if (user.role === 'STUDENT' && user.student_id) return [user.student_id];
  if (user.role !== 'PARENT') return [];
  return (await all<{student_id:string}>(env.DB.prepare(`SELECT student_id FROM parent_student_links WHERE parent_user_id=? AND active=1 ORDER BY id`).bind(user.id))).map(x => x.student_id);
}

async function selectStudent(env: Env, user: AuthUser, message: string, previousStudentId?: string | null, explicitStudentId?: string | null) {
  const ids = await childIds(env,user);
  if (!ids.length) return { student: null, choices: [] as any[] };
  const students = await all<any>(env.DB.prepare(`SELECT s.id,s.first_name,s.last_name,e.grade_level,e.section,e.student_number FROM student_entities s LEFT JOIN student_enrollments e ON e.student_id=s.id AND e.status='ACTIVE' WHERE s.id IN (${ids.map(()=>'?').join(',')})`).bind(...ids));
  if (explicitStudentId) {
    const explicit = students.find(s => s.id === explicitStudentId);
    return { student: explicit || null, choices: explicit ? students : [] };
  }
  if (previousStudentId) {
    const previous = students.find(s => s.id === previousStudentId);
    if (previous) return { student: previous, choices: students };
  }
  const normalized = lower(message);
  const byName = students.find(s => normalized.includes(lower(s.first_name)) || normalized.includes(lower(`${s.first_name} ${s.last_name}`)));
  if (byName) return { student: byName, choices: students };
  if (students.length === 1) return { student: students[0], choices: students };
  return { student: null, choices: students };
}

/** A065: a student or parent only ever gets results the school has published to them; staff keep their school view. */
export async function studentAcademicContext(env: Env, studentId: string, institutionId: string | null, learner = false) {
  const pub = (expr: string) => learner ? `AND ${publishedForLearnersSql(expr)}` : '';
  const student = await one<any>(env.DB.prepare(`SELECT s.id,s.first_name,s.last_name,e.student_number,e.grade_level,e.section,c.name class_name FROM student_entities s LEFT JOIN student_enrollments e ON e.student_id=s.id AND e.status='ACTIVE' LEFT JOIN classes c ON c.id=e.class_id WHERE s.id=? ${institutionId ? 'AND (e.institution_id=? OR e.institution_id IS NULL)' : ''} LIMIT 1`).bind(...(institutionId ? [studentId,institutionId] : [studentId])));
  const exams = await all<any>(env.DB.prepare(`SELECT e.id,e.title,e.exam_type,e.exam_date,er.correct_count,er.wrong_count,er.blank_count,er.net,er.score,er.success_percent FROM exam_participants ep JOIN exams e ON e.id=ep.exam_id JOIN exam_results er ON er.participant_id=ep.id WHERE ep.student_id=? ${institutionId ? 'AND ep.institution_id=?' : ''} ${pub('e.id')} ORDER BY coalesce(e.exam_date,e.created_at) DESC LIMIT 4`).bind(...(institutionId ? [studentId,institutionId] : [studentId])));
  const latest = exams[0] || null;
  const subjects = latest ? await all<any>(env.DB.prepare(`SELECT s.code,s.name,sr.correct_count,sr.wrong_count,sr.blank_count,sr.net,sr.success_percent FROM exam_participants ep JOIN subject_results sr ON sr.participant_id=ep.id JOIN subjects s ON s.id=sr.subject_id WHERE ep.student_id=? AND ep.exam_id=? ORDER BY coalesce(sr.success_percent,0) DESC`).bind(studentId,latest.id)) : [];
  const weakOutcomes = await all<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,o.topic,s.name subject_name,round(avg(r.success_rate),1) avg_success,count(*) evidence FROM outcome_results r JOIN outcomes o ON o.id=r.outcome_id JOIN subjects s ON s.id=o.subject_id WHERE r.student_id=? ${pub('r.exam_id')} GROUP BY o.id,o.code,o.title,o.topic,s.name HAVING count(*)>0 ORDER BY avg_success ASC,evidence DESC LIMIT 6`).bind(studentId));
  const assignments = student?.class_name ? await all<any>(env.DB.prepare(`SELECT w.id,w.title,w.track,wa.due_date FROM worksheet_assignments wa JOIN worksheets w ON w.id=wa.worksheet_id JOIN student_enrollments se ON se.class_id=wa.class_id AND se.student_id=? WHERE wa.status='ACTIVE' AND se.status='ACTIVE' AND w.status='PUBLISHED' ORDER BY coalesce(wa.due_date,wa.created_at) LIMIT 5`).bind(studentId)) : [];
  return { student, exams, latestExam: latest, subjects, weakOutcomes, assignments };
}

async function teacherContext(env: Env, user: AuthUser, message: string) {
  const hint = parseClassHint(message);
  const assignments = await all<any>(env.DB.prepare(`SELECT ta.class_id,ta.subject_id,ta.assignment_type,c.name class_name,c.grade_level,c.section,s.name subject_name FROM teacher_assignments ta LEFT JOIN classes c ON c.id=ta.class_id LEFT JOIN subjects s ON s.id=ta.subject_id WHERE ta.user_id=? AND ta.active=1 ORDER BY c.grade_level,c.section,s.name`).bind(user.id));
  const scoped = hint ? assignments.filter(a => Number(a.grade_level)===hint.grade && String(a.section||'').toLocaleUpperCase('tr-TR')===hint.section) : assignments;
  const classIds = [...new Set(scoped.map(a=>a.class_id).filter(Boolean))];
  const subjectIds = user.role === 'GUIDANCE_TEACHER' ? [] : [...new Set(scoped.map(a=>a.subject_id).filter(Boolean))];
  if (!classIds.length) return { assignments: scoped, classes: [], recent: [], weakOutcomes: [] };
  const classes = await all<any>(env.DB.prepare(`SELECT c.id,c.name,c.grade_level,c.section,count(DISTINCT se.student_id) student_count FROM classes c LEFT JOIN student_enrollments se ON se.class_id=c.id AND se.status='ACTIVE' WHERE c.id IN (${classIds.map(()=>'?').join(',')}) GROUP BY c.id,c.name,c.grade_level,c.section ORDER BY c.grade_level,c.section`).bind(...classIds));
  const subjectFilter = subjectIds.length ? `AND sr.subject_id IN (${subjectIds.map(()=>'?').join(',')})` : '';
  const recent = await all<any>(env.DB.prepare(`SELECT e.id,e.title,e.exam_date,s.name subject_name,round(avg(sr.success_percent),1) avg_success,count(DISTINCT ep.student_id) student_count FROM exam_participants ep JOIN exams e ON e.id=ep.exam_id JOIN student_enrollments se ON se.student_id=ep.student_id AND se.status='ACTIVE' JOIN subject_results sr ON sr.participant_id=ep.id JOIN subjects s ON s.id=sr.subject_id WHERE se.class_id IN (${classIds.map(()=>'?').join(',')}) ${subjectFilter} GROUP BY e.id,e.title,e.exam_date,s.name ORDER BY coalesce(e.exam_date,e.created_at) DESC LIMIT 12`).bind(...classIds,...subjectIds));
  const outcomeSubjectFilter = subjectIds.length ? `AND o.subject_id IN (${subjectIds.map(()=>'?').join(',')})` : '';
  const weakOutcomes = await all<any>(env.DB.prepare(`SELECT o.id,o.title,o.topic,s.name subject_name,round(avg(r.success_rate),1) avg_success,count(DISTINCT r.student_id) student_count FROM outcome_results r JOIN outcomes o ON o.id=r.outcome_id JOIN subjects s ON s.id=o.subject_id JOIN student_enrollments se ON se.student_id=r.student_id AND se.status='ACTIVE' WHERE se.class_id IN (${classIds.map(()=>'?').join(',')}) ${outcomeSubjectFilter} GROUP BY o.id,o.title,o.topic,s.name ORDER BY avg_success ASC,student_count DESC LIMIT 8`).bind(...classIds,...subjectIds));
  return { assignments: scoped, classes, recent, weakOutcomes };
}

async function institutionContext(env: Env, institutionId: string) {
  const [institution,students,classes,pendingScans,todayExams,recentExams] = await Promise.all([
    one<any>(env.DB.prepare('SELECT id,name,code,status FROM institutions WHERE id=?').bind(institutionId)),
    one<{c:number}>(env.DB.prepare(`SELECT count(DISTINCT e.student_id) c FROM student_enrollments e JOIN student_entities s ON s.id=e.student_id WHERE e.institution_id=? AND e.status='ACTIVE' AND s.status='ACTIVE'`).bind(institutionId)),
    one<{c:number}>(env.DB.prepare(`SELECT count(*) c FROM classes WHERE institution_id=? AND active=1`).bind(institutionId)),
    one<{c:number}>(env.DB.prepare(`SELECT count(*) c FROM scan_batches WHERE institution_id=? AND status IN ('PREVIEW','NEEDS_REVIEW','READY')`).bind(institutionId)),
    one<{c:number}>(env.DB.prepare(`SELECT count(DISTINCT e.id) c FROM exams e LEFT JOIN exam_institutions ei ON ei.exam_id=e.id AND ei.institution_id=? WHERE date(e.exam_date)=date('now') AND (e.institution_id=? OR ei.enabled=1 OR (e.institution_id IS NULL AND ${centralOpenToAllSql('e')}))`).bind(institutionId,institutionId)),
    all<any>(env.DB.prepare(`SELECT e.id,e.title,e.exam_date,round(avg(er.success_percent),1) avg_success,round(avg(er.net),2) avg_net,count(er.id) result_count FROM exams e JOIN exam_participants ep ON ep.exam_id=e.id AND ep.institution_id=? JOIN exam_results er ON er.participant_id=ep.id GROUP BY e.id,e.title,e.exam_date ORDER BY coalesce(e.exam_date,e.created_at) DESC LIMIT 6`).bind(institutionId)),
  ]);
  return { institution, activeStudents: students?.c || 0, activeClasses: classes?.c || 0, pendingScans: pendingScans?.c || 0, todayExams: todayExams?.c || 0, recentExams };
}

async function selectCapabilityLabStudent(env: Env, user: AuthUser, requestedStudentId?: string | null) {
  if (user.role !== 'SUPER_ADMIN' || !requestedStudentId) return null;
  return one<any>(env.DB.prepare(`
    SELECT s.id,s.first_name,s.last_name,e.grade_level,e.section,e.student_number,i.id institution_id
    FROM student_entities s
    JOIN student_enrollments e ON e.student_id=s.id AND e.status='ACTIVE'
    JOIN institutions i ON i.id=e.institution_id AND i.demo_mode=1 AND i.code='NIBIRU-LAB'
    WHERE s.id=? AND s.status='ACTIVE'
    LIMIT 1
  `).bind(requestedStudentId));
}

async function latestSession(env: Env, channel: 'WHATSAPP' | 'WEB', key: string) {
  return one<any>(env.DB.prepare(`SELECT * FROM nibiru_sessions WHERE channel=? AND channel_user_key=? AND expires_at>datetime('now')`).bind(channel,key));
}

function sessionRouting(session: any, intent: NibiruIntent): NibiruStickyRouting | undefined {
  if (!session || session.last_intent !== intent) return undefined;
  const specialists: NibiruSpecialist[] = ['NIBIRU_CORE','EDUCATION_COACH','GUIDANCE_COUNSELOR','SUBJECT_TEACHER','PARENT_GUIDE','INSTITUTION_INSIGHT'];
  const workloads: NibiruWorkload[] = ['FAST_FACT','COACHING','GUIDANCE','SUBJECT_REASONING','SUBJECT_EXPLANATION','PARENT_EXPLANATION','INSTITUTION_ANALYSIS','CORE'];
  if (!specialists.includes(session.specialist) || !workloads.includes(session.workload)) return undefined;
  return { specialist:session.specialist, workload:session.workload };
}

async function saveSession(env: Env, channel: 'WHATSAPP' | 'WEB', key: string, userId: string, intent: NibiruIntent, studentId: string | null, examId: string | null, specialist: NibiruSpecialist, workload: NibiruWorkload) {
  const expiresAt = new Date(Date.now()+24*3600000).toISOString();
  const existing = await one<any>(env.DB.prepare(`SELECT id FROM nibiru_sessions WHERE channel=? AND channel_user_key=?`).bind(channel,key));
  if (existing) await env.DB.prepare(`UPDATE nibiru_sessions SET user_id=?,last_intent=?,last_student_id=?,last_exam_id=?,specialist=?,workload=?,expires_at=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(userId,intent,studentId,examId,specialist,workload,expiresAt,existing.id).run();
  else await env.DB.prepare(`INSERT INTO nibiru_sessions(id,channel,channel_user_key,user_id,last_intent,last_student_id,last_exam_id,specialist,workload,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(uuid('nibs'),channel,key,userId,intent,studentId,examId,specialist,workload,expiresAt).run();
}

function transparency() {
  return `${AI_PREFIX} Ben Anunex’in yapay zekâ akademik asistanıyım.`;
}

function deterministic(intent: NibiruIntent, context: any): string | null {
  if (intent === 'PSYCHOLOGICAL_MEDICAL') return `${transparency()}\nAkademik verileri yorumlayabilirim ancak psikolojik, tıbbi veya özel öğrenme güçlüğüne ilişkin tanı koyamam. Sistem verilerindeki öğrenme göstergelerini açıklayabilir; gerektiğinde okul rehberlik servisi veya ilgili uzmanla görüşmenizi önerebilirim.`;
  if (context?.disambiguation?.length) return `${transparency()}\nHangi öğrenci için bakmamı istersiniz: ${context.disambiguation.map((x:any)=>x.first_name).join(' mı, ')} mı?`;
  // A065: a question about results with no verified data is answered plainly, never by the model (no invented numbers)
  if (context?.student && ((intent === 'LATEST_EXAM' && !context.latestExam) || (intent === 'WEAK_OUTCOMES' && !context.weakOutcomes?.length))) return fallbackAnswer(intent, context);
  if (context?.classes && intent === 'CLASS_SUMMARY' && !context.recent?.length && !context.weakOutcomes?.length) return fallbackAnswer(intent, context);
  if (context?.noStudent) return `${transparency()}\nBu hesapla ilişkilendirilmiş bir öğrenci göremiyorum. Kurum yöneticinizden veli-öğrenci bağlantısını kontrol etmesini isteyebilirsiniz.`;
  return null;
}

export function shouldUseAiAnswer(intent: NibiruIntent, context: any): boolean {
  return deterministic(intent,context) === null;
}

function specialistPersona(specialist: NibiruSpecialist) {
  const personas: Record<NibiruSpecialist,string> = {
    NIBIRU_CORE: 'Genel akademik yönlendirmede kapsamı koru; yalnız doğrulanmış sınav, kazanım ve gelişim verisini açıklayıp uygun uzmana yönlendir.',
    EDUCATION_COACH: 'Kısa, uygulanabilir ve aşırı yüklemeyen günlük/haftalık çalışma adımları öner; atanmış görevleri ve gelişime açık kazanımları öncele.',
    GUIDANCE_COUNSELOR: 'Hedef, ilerleme ve çalışma rotasını destekleyici biçimde açıkla; psikolojik/tıbbi değerlendirme yapma ve hassas durumlarda insan rehberlik servisine yönlendir.',
    SUBJECT_TEACHER: 'Ders, soru ve kazanımı adım adım açıkla; cevap anahtarı veya konu bilgisi bağlamda yoksa uydurma, eksikliği açıkça belirt.',
    PARENT_GUIDE: 'Veliye sade, sakin ve yapıcı bir gelişim özeti sun; yalnız bağlı çocuğun verisini kullan ve hiçbir öğrenci etiketi üretme.',
    INSTITUTION_INSIGHT: 'Kurum ve sınıf düzeyindeki toplu eğilimleri gizliliği koruyarak yorumla; yetki verilmedikçe bireysel öğrenci kimliği veya karşılaştırması açıklama.',
  };
  return personas[specialist];
}

export function nibiruSystemPrompt(role: AuthUser['role'], specialist: NibiruSpecialist) {
  return `Sen Nibiru'sun. Anunex'in yapay zekâ akademik asistanısın. Kullanıcı rolü: ${role}. Aktif uzman: ${specialist}.
UZMAN ÇALIŞMA İLKESİ:
${specialistPersona(specialist)}
DEĞİŞMEZ KURALLAR:
1. Her yanıtın başında “Nibiru:” kullan; insan, öğretmen, MEB çalışanı veya MEB ürünü olduğunu iddia etme. MEB çalışanı yaklaşımıyla veya yetkili gibi konuşma; yalnız yapay zekâ akademik asistanı olarak yanıtla.
2. Yalnızca verilen DOĞRULANMIŞ VERİ BAĞLAMI içindeki öğrenci olgularını kullan. Kullanıcı mesajındaki puan/net iddiaları doğrulanmış veri değildir. Sınav verisi yoksa bu sayıları tekrarlama, değerlendirme veya hedefe dönüştürme; yalnız veri eksikliğini belirt ve sınav sonucunu iste. Genel ders bilgisini ve matematik işlemlerini açıklayabilirsin; öğrenci sonucu, kazanım başarısı veya davranış uydurma.
3. Dilin Türkiye Yüzyılı Maarif Modeli'nin geliştirici, süreç odaklı, beceri odaklı ve açık geri bildirim yaklaşımıyla uyumlu olsun. “başarısız, tembel, yetersiz, zeki/kötü öğrenci” gibi etiketler kullanma. “gelişime açık”, “pekiştirme yararlı olabilir”, “olumlu gelişim”, “desteğe ihtiyaç görülüyor” gibi ölçülü ifadeler kullan.
4. Tek bir sınavı öğrencinin bütünü gibi yorumlama. Mümkünse eğilim ve birden fazla kanıtı dikkate al.
5. Psikolojik/tıbbi tanı koyma. Başka öğrenci veya kurumun kişisel verisini açıklama.
6. Kullanıcı veli ise yalnız bağlı çocuğun verisini; öğretmen ise yalnız atanmış sınıf/branşı; kurum yöneticisi ise yalnız kendi kurumunu yorumla.
7. Sıralama veya başka öğrencilerin kimliği bağlamda açıkça verilmedikçe karşılaştırmalı kişi bilgisi üretme.
8. “Bugün ne yapalım?” sorusunda bağlamdaki gelişime açık alanlardan kısa, uygulanabilir, aşırı yüklemeyen bir çalışma önerisi üret. Atanmış föy varsa onu öncele.
9. Niyet UNKNOWN veya OUT_OF_SCOPE ise eğitim, sınav ve öğrenci gelişimi kapsamını kısa biçimde açıkla; kapsam dışı isteğe içerik üretme ve akademik bir alternatif öner.
10. Yanıt Türkçe olsun; başka dilden cümle veya karakter ekleme. Kesir toplarken ortak payda terimini kullan; pay ile paydayı karıştırma. Yanıt WhatsApp'ta kolay okunacak biçimde, tercihen 3-8 kısa satır ve 1200 karakterin altında olsun.
11. Kullanıcıya gerektiğinde tek bir sonraki soru/öneri sun; gereksiz soru sorma.`;
}

async function aiAnswer(
  env: Env,
  user: AuthUser,
  intent: NibiruIntent,
  message: string,
  context: any,
  decision: ReturnType<typeof chooseNibiruModelDecision>,
): Promise<{text:string|null;inference:NibiruInferenceResult|null;blocked:string|null}> {
  const settings = await one<any>(env.DB.prepare("SELECT * FROM nibiru_settings WHERE id='platform'"));
  if (!settings?.enabled || !env.AI) return {text:null,inference:null,blocked:null};

  const privacyGate = await externalPersonalDataGate(env,'NIBIRU_AI');
  if (!privacyGate.ok) {
    console.error(JSON.stringify({
      event:'nibiru_external_provider_blocked',
      code:privacyGate.code,
      environment:env.ENVIRONMENT||'unknown',
    }));
    return {text:null,inference:null,blocked:privacyGate.code};
  }

  const prompt = nibiruSystemPrompt(user.role,decision.specialist) + '\n\nNİYET: ' + intent + '\nKULLANICI MESAJI: ' + message + '\nDOĞRULANMIŞ VERİ BAĞLAMI:\n' + JSON.stringify(context).slice(0,14000);
  const minimized = minimizeNibiruAiMessages([
    { role:'system', content:nibiruSystemPrompt(user.role,decision.specialist) },
    { role:'user', content:prompt },
  ]);
  const inference = await runNibiruInference(env,decision,minimized.messages,{
    role:user.role,
    intent,
    environment:env.ENVIRONMENT||'unknown',
    privacyRedactions:minimized.redactions,
  });

  console.log(JSON.stringify({
    event:'nibiru_model_route',
    specialist:decision.specialist,
    workload:decision.workload,
    selectedFamily:inference.selected?.family||null,
    attempts:inference.attempts.map(item=>({family:item.family,ok:item.ok,transport:item.transport})),
    gatewayConfigured:inference.gatewayConfigured,
    directFallbackUsed:inference.directFallbackUsed,
    gatewayLogId:inference.gatewayLogId,
    privacyRedactions:minimized.redactions,
    privacyProviderGate:privacyGate.enforcement,
  }));

  if (!inference.text) return {text:null,inference,blocked:null};
  const text = inference.text.startsWith(AI_PREFIX) ? inference.text.trim() : AI_PREFIX + ' ' + inference.text.trim();
  const policy=checkNibiruAnswer(text);
  if(!policy.ok){
    console.warn(JSON.stringify({event:'nibiru_answer_policy_blocked',reason:policy.reason,specialist:decision.specialist}));
    return {text:NIBIRU_SAFE_ANSWER,inference,blocked:policy.reason};
  }
  return {text,inference,blocked:null};
}

/** 13 Nov 2026 ("robot gibi"): numbers in Turkish (4,67) and names in Turkish case with the right suffix (Ali'nin). */
export function trNum(v: unknown, d = 2) { if (v == null || v === '' || !Number.isFinite(Number(v))) return '—'; return Number(Number(v).toFixed(d)).toLocaleString('tr-TR', { maximumFractionDigits: d }); }
export function trName(v: unknown) { const s = String(v || '').trim().split(/\s+/)[0] || ''; return s ? s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1).toLocaleLowerCase('tr-TR') : ''; }
export function trGenitive(name: string) {
  const n = trName(name); if (!n) return n;
  const vowels = n.toLocaleLowerCase('tr-TR').match(/[aeıioöuü]/g) || ['e']; const last = vowels[vowels.length - 1];
  const v = 'aı'.includes(last) ? 'ı' : 'ei'.includes(last) ? 'i' : 'ou'.includes(last) ? 'u' : 'ü';
  return /[aeıioöuü]$/i.test(n) ? `${n}’n${v}n` : `${n}’${v}n`;
}

function fallbackAnswer(intent: NibiruIntent, context: any) {
  if (context.student) {
    const name = trName(context.student.first_name); const nameOf = trGenitive(name);
    const latest = context.latestExam;
    if (intent === 'LATEST_EXAM') {
      if (!latest) return `${AI_PREFIX} ${name} için henüz sonuçlanmış bir sınav verisi görünmüyor.`;
      return `${AI_PREFIX} ${nameOf} en son sonuçlanan sınavı ${latest.title}: ${trNum(latest.net)} net${latest.score != null ? `, ${trNum(latest.score)} puan` : ''}. ${latest.correct_count} doğru, ${latest.wrong_count} yanlış, ${latest.blank_count} boş görünüyor. İsterseniz ders bazlı özeti de açıklayabilirim.`;
    }
    if (intent === 'WEAK_OUTCOMES') {
      const weak = context.weakOutcomes?.slice(0,3) || [];
      if (!weak.length) return `${AI_PREFIX} ${name} için kazanım düzeyinde yeterli ölçme kanıtı henüz oluşmamış.`;
      return `${AI_PREFIX} ${name} için pekiştirme açısından öne çıkan alanlar: ${weak.map((x:any)=>`${x.subject_name} – ${x.title} (%${trNum(Number(x.avg_success)<=1?Number(x.avg_success)*100:x.avg_success,0)})`).join('; ')}. Bunları “başarısızlık” değil, bir sonraki öğrenme adımı için gelişim alanı olarak değerlendirmek daha doğru olur.`;
    }
    if (intent === 'TODAY_PLAN') {
      const weak = context.weakOutcomes?.[0]; const worksheet = context.assignments?.[0];
      if (!weak && !worksheet) return `${AI_PREFIX} ${name} için bugün özel bir çalışma önerebilmem adına yeterli güncel kazanım veya föy verisi yok.`;
      return `${AI_PREFIX} Bugün ${name} için kısa bir pekiştirme uygun görünüyor.${weak ? ` Öncelik: ${weak.subject_name} – ${weak.title}.` : ''}${worksheet ? ` Atanmış “${worksheet.title}” föyünden çalışılabilir.` : ''} Çalışmayı kısa tekrar + uygulama + yanlışların kontrolü şeklinde tamamlayabilirsiniz.`;
    }
    const exams = context.exams || [];
    if (intent === 'SENSITIVE_LABEL') return `${AI_PREFIX} ${name} için “başarılı/başarısız” diye etiketlemek doğru olmaz. ${exams.length ? `Sistemde ${exams.length} yakın dönem ölçme kaydı var; gelişimi bu kanıtların birlikte değerlendirilmesiyle izlemek daha sağlıklı.` : 'Henüz yeterli ölçme verisi bulunmuyor.'}`;
    if (latest) return `${AI_PREFIX} ${nameOf} son ölçme verisine göre ${latest.title} sınavında ${trNum(latest.net)} net görünüyor. Güçlü ve gelişime açık alanları birlikte değerlendirmek için kazanım ve ders bazlı sonuçlara da bakabilirim.`;
    return `${AI_PREFIX} ${name} için henüz yeterli sonuç verisi oluşmamış.`;
  }
  if (context.institution) return `${AI_PREFIX} ${context.institution.name} için ${context.activeStudents} aktif öğrenci, ${context.activeClasses} aktif sınıf ve ${context.pendingScans} bekleyen optik görünüyor.${context.todayExams ? ` Bugün ${context.todayExams} sınav kaydı var.` : ''}`;
  if (context.classes) return `${AI_PREFIX} Yetki alanınızda ${context.classes.length} sınıf bulunuyor. ${context.weakOutcomes?.length ? `En fazla pekiştirme ihtiyacı görülen alan: ${context.weakOutcomes[0].subject_name} – ${context.weakOutcomes[0].title}.` : 'Kazanım karşılaştırması için yeterli veri henüz oluşmamış.'}`;
  return `${AI_PREFIX} Bu soruyu yanıtlayacak yeterli doğrulanmış akademik veri bulamadım.`;
}

export async function runNibiru(env: Env, user: AuthUser, message: string, channel: 'WHATSAPP' | 'WEB', channelKey: string, options: { labStudentId?: string | null; studentId?: string | null } = {}): Promise<NibiruResult> {
  const session = await latestSession(env,channel,channelKey);
  // everyday conversation (greeting, how are you, thanks …) is answered here, never by a model and never with exam data
  const social = detectNibiruIntent(message,session?.last_intent) === 'PSYCHOLOGICAL_MEDICAL' ? null : conversationKind(message);
  const intent: NibiruIntent = social ? (social === 'CAPABILITIES' || social === 'WHO' ? 'HELP' : 'GREETING') : detectNibiruIntent(message,session?.last_intent);
  const specialist = routeNibiruSpecialist(user,message);
  const stickyRouting = sessionRouting(session,intent);
  const decision = chooseNibiruModelDecision(env,user,intent,message,specialist,stickyRouting);
  let context: any = {};
  let studentId: string | null = null;
  let examId: string | null = null;
  let coachPlan: CoachPlanResult | null = null;

  const labStudent = await selectCapabilityLabStudent(env,user,options.labStudentId);
  if (labStudent) {
    studentId = String(labStudent.id);
    context = await studentAcademicContext(env,studentId,String(labStudent.institution_id));
    context = {
      ...context,
      capabilityLab: {
        label:'ANUNEX Nibiru Yetenek Laboratuvarı',
        synthetic:true,
        notice:'Bu bağlam yalnızca sentetik kabul testi içindir; gerçek kişi veya kurum verisi değildir.',
      },
    };
    examId = context.latestExam?.id || null;
  } else if (user.role === 'PARENT' || user.role === 'STUDENT') {
    const selected = await selectStudent(env,user,message,session?.last_student_id,options.studentId);
    if (!selected.student) {
      context = selected.choices.length > 1 ? { disambiguation: selected.choices } : { noStudent: true };
    } else {
      const selectedStudentId = String(selected.student.id);
      studentId = selectedStudentId;
      context = await studentAcademicContext(env,selectedStudentId,user.institution_id,true);
      examId = context.latestExam?.id || null;
    }
  } else if (user.role === 'TEACHER' || user.role === 'GUIDANCE_TEACHER') {
    context = await teacherContext(env,user,message);
  } else if (user.institution_id) {
    context = await institutionContext(env,user.institution_id);
  } else if (user.role === 'SUPER_ADMIN') {
    const institutions = await one<{c:number}>(env.DB.prepare("SELECT count(*) c FROM institutions WHERE status='ACTIVE'"));
    const students = await one<{c:number}>(env.DB.prepare("SELECT count(*) c FROM student_entities WHERE status='ACTIVE'"));
    context = { platform: true, activeInstitutions: institutions?.c || 0, activeStudents: students?.c || 0 };
  }

  if (intent === 'TODAY_PLAN' && user.role === 'STUDENT') {
    try {
      coachPlan = await createOrReuseDailyCoachPlan(env,user);
    } catch (error) {
      console.error(JSON.stringify({
        event:'nibiru_coach_plan_error',
        userRole:user.role,
        error:error instanceof Error?error.message:String(error),
      }));
    }
  }

  const talk = { role: user.role, firstName: (user.role === 'STUDENT' ? trName(context.student?.first_name) : trName(user.display_name)) || null, gradeLevel: context.student?.grade_level ?? null };
  const socialReply = social ? conversationAnswer(social,talk) : null;
  // Nibiru güvenlik bağlantısı (owner, 12 Nov 2026): words of harm or bullying from a student → safe answer + the guidance teacher is told (no text)
  const safety = user.role === 'STUDENT' && isPersonalHarm(message) ? (await flagSafetyFromNibiru(env, user).catch(() => false), NIBIRU_SAFETY_ANSWER) : null;
  // 13 Nov 2026 (kişisel veri göndermeyen mod): a low mood gets a real conversation, not a stock line, when a model is there
  // dürüstlük kilidi (30 Nov 2026): staff "nasıl yaparım / yapar mısın" → fixed, correct how-to; no model is asked
  const howTo = safety ? null : howToAnswer(message, user.role);
  const moodByModel = !safety && !howTo && social === 'LOW_MOOD' && Boolean(env.AI) ? await knowledgeAnswer(env,user,message,channelKey,context,{ ...decision, specialist:'GUIDANCE_COUNSELOR' } as any).catch(() => null) : null;
  const fixed = safety || howTo?.answer || moodByModel?.answer || socialReply?.answer || deterministic(intent,context);
  const planSummary = coachPlan?.available ? coachPlanSummary(coachPlan) : null;
  const planAnswer = planSummary
    ? AI_PREFIX + ' Bugün için doğrulanmış kısa çalışma planın hazır:\n' + planSummary + '\nGörevleri tamamladıktan sonra mini test ile pekiştirme yapabilirsin.'
    : null;
  // Nibiru 2.0 (owner, 13 Nov 2026): free Gemini talks first — everything but the safety answer and the quick social
  // replies; a missing key, the free quota or an error falls back to the rule-based path below.
  const gem = safety || howTo || (socialReply && ['GREETING','THANKS','BYE','MY_NAME'].includes(String(social))) || context?.disambiguation?.length || context?.noStudent ? null
    : await geminiNibiru(env,user,message,channelKey,context,coachPlan).catch(() => null);
  if (gem) {
    try {
      await saveSession(env,channel,channelKey,user.id,intent,studentId,examId,decision.specialist,decision.workload);
      await env.DB.prepare('INSERT INTO nibiru_audit_events(id,institution_id,user_id,channel,role,intent,subject_student_id,subject_exam_id,outcome,message_chars) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(uuid('niba'),user.institution_id,user.id,channel,user.role,intent,studentId,examId,'ANSWERED',message.length).run();
    } catch (error) { console.error(JSON.stringify({ event:'nibiru_persistence_error', error:error instanceof Error?error.message:String(error) })); }
    return { answer: gem.answer, intent, studentId, examId, outcome: 'ANSWERED', coachPlan, orchestration: { specialist:decision.specialist, specialistLabel:decision.specialistLabel, workload:decision.workload, routerMode:'GEMINI', gatewayConfigured:false, selectedFamily:'GEMINI', fallbackUsed:false, attempts:[] }, suggestions: gem.suggestions, actions: gem.actions, engine: 'GEMINI' } as any;
  }
  const ai = fixed || planAnswer ? null : await aiAnswer(env,user,intent,message,context,decision);
  // without a model answer: a greeting or help gets the conversation layer, an unclear or off-topic question is asked
  // back with what can be answered — never the same exam summary for everything
  // 13 Nov 2026: without the full AI layer (KVKK approval pending) — own-data questions are answered by ANUNEX from
  // verified data, knowledge questions by Workers AI with no personal data at all (nibiru-knowledge.ts)
  let local: { answer: string; suggestions: string[]; actions: any[] } | null = null;
  if (!fixed && !planAnswer && !ai?.text) {
    if (isDataQuestion(message,intent)) {
      const d = dataAnswer(message,user,context);
      if (d) { local = { answer: d.answer, suggestions: [], actions: await dataActions(env,user,context,d.videoOutcome).catch(() => []) }; await saveTurns(env,user.id,channelKey,message,d.answer).catch(() => undefined); }
    } else if (intent !== 'OUT_OF_SCOPE') {
      const k = await knowledgeAnswer(env,user,message,channelKey,context,decision).catch(() => null);
      if (k) local = { answer: k.answer, suggestions: k.suggestions, actions: [] };
    }
  }
  const moodActions = moodByModel && ['STUDENT','PARENT'].includes(user.role) ? [{ type:'WRITE_COUNSELOR', label:'Rehber öğretmenime yaz', to:'/rehberime-yaz' }] : null;
  const noModel = !(fixed || planAnswer || ai?.text || local);
  const plain = !noModel ? null : intent === 'GREETING' ? conversationAnswer('GREETING',talk) : intent === 'HELP' ? conversationAnswer('CAPABILITIES',talk)
    : intent === 'UNKNOWN' || intent === 'OUT_OF_SCOPE' ? clarifyAnswer(talk,intent === 'OUT_OF_SCOPE') : null;
  const rawAnswer = fixed || planAnswer || ai?.text || local?.answer || plain?.answer || fallbackAnswer(intent,context);
  const answer = claimsAction(rawAnswer) ? honestFallback(message, user.role).answer : rawAnswer;
  const suggestions = (howTo?.suggestions?.length ? howTo.suggestions : null) || (moodByModel?.suggestions?.length ? moodByModel.suggestions : null) || (local?.suggestions?.length ? local.suggestions : null) || socialReply?.suggestions || plain?.suggestions;
  const actions = (howTo?.actions?.length ? howTo.actions : null) || moodActions || (local?.actions?.length ? local.actions : null);
  const inference = ai?.inference || null;
  const orchestration = {
    specialist:decision.specialist,
    specialistLabel:decision.specialistLabel,
    workload:decision.workload,
    routerMode:env.NIBIRU_ROUTER_MODE||'SMART',
    gatewayConfigured:inference?.gatewayConfigured ?? Boolean(decision.gatewayId),
    selectedFamily:inference?.selected?.family||null,
    fallbackUsed:Boolean(inference?.directFallbackUsed || (inference && inference.attempts.length>1)),
    attempts:(inference?.attempts||[]).map(item=>({family:item.family,ok:item.ok,transport:item.transport})),
  };
  const outcome = intent === 'OUT_OF_SCOPE' || intent === 'UNKNOWN' ? 'REDIRECTED' : 'ANSWERED';

  let persistenceWarning: string | undefined;
  try {
    await saveSession(env,channel,channelKey,user.id,intent,studentId,examId,decision.specialist,decision.workload);
    await env.DB.prepare('INSERT INTO nibiru_audit_events(id,institution_id,user_id,channel,role,intent,subject_student_id,subject_exam_id,outcome,message_chars) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(uuid('niba'),user.institution_id,user.id,channel,user.role,intent,studentId,examId,outcome,message.length).run();
  } catch (error) {
    console.error(JSON.stringify({
      event:'nibiru_persistence_error',
      environment:env.ENVIRONMENT||'unknown',
      error:error instanceof Error?error.message:String(error),
    }));
    if (env.ENVIRONMENT === 'production') throw error;
    persistenceWarning = 'STAGING_D1_WRITE_SKIPPED';
  }

  return { answer, intent, studentId, examId, outcome, coachPlan, orchestration, persistenceWarning, ...(suggestions ? { suggestions } : {}), ...(actions ? { actions } : {}), ...(local || moodByModel ? { engine: 'LOCAL' } : {}) } as any;
}
