/**
 * Özet kartları (owner, 30 Nov 2026): "öğrenciye, sınıfa, şubeye, öğretmene tıklanınca küçük özetler … rehber panelinde
 * rehber öğretmen, branş öğretmeni de nasıl görecek ona göre kurgula". One short summary per thing, with Nibiru's
 * suggestions. The suggestions are worked out by rules from the data shown on the card (never invented by a model),
 * so every sentence can be checked on the card itself.
 *
 * Who sees what:
 *  - Institution manager: everything in the own institution; guidance shows only "takipte" (no topic, no note).
 *  - Branch teacher: own classes, own subjects only (exam success is the average of the own subjects).
 *  - Guidance teacher: guidance classes in full, plus meetings (count, next, follow-up) and a link to the guidance file.
 *  - Teacher card: the manager for any teacher of the institution; a teacher only for themself.
 *  - Grade (sınıf düzeyi) card: the manager only. Super admin: like a manager, any institution.
 * Only published exam results count. Classes and teachers are compared, never ranked.
 */
import type { AuthUser, Env } from '../types';
import { all, json, one } from './db';
import { loadPermissionScope } from './permissions';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const r1 = (v: unknown) => (v == null || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 10) / 10);
const PUB = (ep: string) => `EXISTS(SELECT 1 FROM exam_delivery_profiles p WHERE p.exam_id=${ep}.exam_id AND p.result_freeze_status='PUBLISHED' AND p.published_at IS NOT NULL AND (p.result_publish_at IS NULL OR datetime(p.result_publish_at)<=CURRENT_TIMESTAMP))`;
const DATE = `coalesce(x.exam_date,substr(x.created_at,1,10))`;
export const DROP = 8, RISE = 5, GAP = 15, ABSENT_DAYS = 3, WEAK = 0.5;

export type Suggestion = { text: string; tone: 'warn' | 'good' | 'info'; to?: string; label?: string };
type View = { full: boolean; subjects: string[] | null; guidance: 'NONE' | 'FLAG' | 'FULL'; manager: boolean };

function trendOf(values: Array<number | null>) {
  const v = values.filter((x): x is number => x != null);
  if (v.length < 2) return null;
  const d = v[v.length - 1] - v[v.length - 2];
  return d <= -DROP ? 'down' : d >= RISE ? 'up' : 'flat';
}
const inList = (n: number) => Array(n).fill('?').join(',');

async function classView(env: Env, user: AuthUser, classId: string, institutionId: string, seasonId: string | null): Promise<View | null> {
  if (user.role === 'SUPER_ADMIN') return { full: true, subjects: null, guidance: 'FLAG', manager: true };
  if (user.role === 'INSTITUTION_MANAGER') return user.institution_id === institutionId ? { full: true, subjects: null, guidance: 'FLAG', manager: true } : null;
  if (user.role !== 'TEACHER' && user.role !== 'GUIDANCE_TEACHER') return null;
  if (user.institution_id !== institutionId) return null;
  const scope = await loadPermissionScope(env.DB, user, seasonId || undefined);
  if (scope.guidanceClassIds.includes(classId)) return { full: true, subjects: null, guidance: 'FULL', manager: false };
  const subjects = scope.subjectClassAssignments.filter((a) => a.classId === classId).map((a) => a.subjectId);
  return subjects.length ? { full: false, subjects, guidance: 'NONE', manager: false } : null;
}

/** Success of one participant: the whole exam, or the average of the viewer's own subjects. */
function successSql(view: View) {
  return view.subjects ? `(SELECT avg(sr.success_percent) FROM subject_results sr WHERE sr.participant_id=ep.id AND sr.subject_id IN (${inList(view.subjects.length)}))` : 'r.success_percent';
}
const subjArgs = (view: View) => view.subjects || [];

// -------------------------------------------------------------------------------------------------------- student
async function studentCard(env: Env, user: AuthUser, id: string) {
  const st = await one<any>(env.DB.prepare(`SELECT s.id,s.first_name,s.last_name,e.institution_id,e.season_id,e.class_id,e.student_number,coalesce(c.grade_level,e.grade_level) grade_level,coalesce(c.name,e.grade_level||'/'||coalesce(e.section,'')) class_name
    FROM student_entities s JOIN student_enrollments e ON e.student_id=s.id AND e.status='ACTIVE' LEFT JOIN classes c ON c.id=e.class_id WHERE s.id=? AND s.status='ACTIVE' ORDER BY e.created_at DESC LIMIT 1`).bind(id));
  if (!st || (user.role !== 'SUPER_ADMIN' && user.institution_id !== st.institution_id)) return fail(404, 'NOT_FOUND', 'Öğrenci bulunamadı.');
  const view = st.class_id ? await classView(env, user, st.class_id, st.institution_id, st.season_id) : (user.role === 'INSTITUTION_MANAGER' || user.role === 'SUPER_ADMIN' ? { full: true, subjects: null, guidance: 'FLAG', manager: true } as View : null);
  if (!view) return fail(403, 'FORBIDDEN', 'Bu öğrenciyi göremezsiniz.');
  const S = successSql(view);
  const exams = (await all<any>(env.DB.prepare(`SELECT ep.exam_id,x.title,${DATE} d,${S} success FROM exam_participants ep JOIN exams x ON x.id=ep.exam_id JOIN exam_results r ON r.participant_id=ep.id
    WHERE ep.student_id=? AND ep.institution_id=? AND ${PUB('ep')} ORDER BY d DESC LIMIT 5`).bind(...subjArgs(view), id, st.institution_id))).reverse();
  for (const e of exams) {
    const avg = st.class_id ? await one<any>(env.DB.prepare(`SELECT avg(${S}) a FROM exam_participants ep JOIN exam_results r ON r.participant_id=ep.id JOIN student_enrollments en ON en.student_id=ep.student_id AND en.status='ACTIVE' AND en.class_id=? WHERE ep.exam_id=? AND ep.institution_id=?`).bind(...subjArgs(view), st.class_id, e.exam_id, st.institution_id)) : null;
    e.classAvg = r1(avg?.a); e.success = r1(e.success);
  }
  const last = exams[exams.length - 1], prev = exams[exams.length - 2];
  const subjFilter = view.subjects ? `AND sr.subject_id IN (${inList(view.subjects.length)})` : '';
  const subjRows = last ? await all<any>(env.DB.prepare(`SELECT sb.name,sr.subject_id,sr.success_percent v,ep.exam_id FROM subject_results sr JOIN exam_participants ep ON ep.id=sr.participant_id JOIN subjects sb ON sb.id=sr.subject_id
    WHERE ep.student_id=? AND ep.exam_id IN (${inList(prev ? 2 : 1)}) ${subjFilter}`).bind(id, last.exam_id, ...(prev ? [prev.exam_id] : []), ...subjArgs(view))) : [];
  const schoolAvg = last ? await all<any>(env.DB.prepare(`SELECT sr.subject_id,avg(sr.success_percent) a FROM subject_results sr JOIN exam_participants ep ON ep.id=sr.participant_id WHERE ep.exam_id=? AND ep.institution_id=? GROUP BY sr.subject_id`).bind(last.exam_id, st.institution_id)) : [];
  const subjects = subjRows.filter((s) => s.exam_id === last?.exam_id).map((s) => ({ name: s.name, success: r1(s.v), previous: r1(subjRows.find((p) => p.exam_id === prev?.exam_id && p.subject_id === s.subject_id)?.v), schoolAvg: r1(schoolAvg.find((a) => a.subject_id === s.subject_id)?.a) }))
    .sort((a, b) => (a.success ?? 0) - (b.success ?? 0));
  const outcomes = (await all<any>(env.DB.prepare(`WITH l AS (SELECT r.outcome_id,r.success_rate,r.mastery_status,ROW_NUMBER() OVER (PARTITION BY r.outcome_id ORDER BY ${DATE} DESC) n FROM outcome_results r JOIN exams x ON x.id=r.exam_id WHERE r.student_id=?)
    SELECT o.id,o.code,o.title,sb.name subject,l.success_rate rate FROM l JOIN outcomes o ON o.id=l.outcome_id LEFT JOIN subjects sb ON sb.id=o.subject_id
    WHERE l.n=1 AND l.mastery_status!='INSUFFICIENT_EVIDENCE' AND l.success_rate<? ${view.subjects ? `AND o.subject_id IN (${inList(view.subjects.length)})` : ''} ORDER BY l.success_rate LIMIT 5`).bind(id, WEAK, ...subjArgs(view))))
    .map((o) => ({ id: o.id, code: o.code, title: o.title, subject: o.subject, success: r1(Number(o.rate) * 100) }));
  const att = await one<any>(env.DB.prepare(`SELECT sum(r.attendance_status='ABSENT') absent,sum(r.attendance_status='LATE') late FROM attendance_period_records r JOIN attendance_period_sessions s ON s.id=r.session_id
    WHERE r.student_id=? AND s.session_type='DAILY' AND s.attendance_date>=date('now','-30 days')`).bind(id)).catch(() => null);
  const [studentAcc, parentAcc, groups] = await Promise.all([
    one<any>(env.DB.prepare(`SELECT 1 x FROM users WHERE student_id=? AND role='STUDENT' AND active=1`).bind(id)).catch(() => null),
    one<any>(env.DB.prepare(`SELECT 1 x FROM parent_student_links WHERE student_id=? AND active=1`).bind(id)).catch(() => null),
    all<any>(env.DB.prepare(`SELECT g.title,g.kind,g.schedule_text FROM support_group_students s JOIN support_groups g ON g.id=s.group_id AND g.status='ACTIVE' WHERE s.student_id=?`).bind(id)).catch(() => [] as any[]),
  ]);
  let guidance: any = null;
  if (view.guidance !== 'NONE') {
    const g = await one<any>(env.DB.prepare(`SELECT count(CASE WHEN m.status='DONE' THEN 1 END) done,min(CASE WHEN m.status='PLANNED' AND m.scheduled_at>=datetime('now') THEN m.scheduled_at END) next,
      max(m.follow_up_date) follow FROM guidance_meetings m JOIN guidance_meeting_students ms ON ms.meeting_id=m.id WHERE ms.student_id=? AND m.institution_id=? AND m.created_at>=datetime('now','-180 days')`).bind(id, st.institution_id)).catch(() => null);
    const following = Boolean(Number(g?.done || 0) || g?.next || g?.follow);
    guidance = view.guidance === 'FULL' ? { following, meetings: Number(g?.done || 0), nextMeeting: g?.next || null, followUp: g?.follow || null, to: `/rehberlik/ogrenciler/${id}` } : { following };
  }
  // Giriş bilgileri (30 Nov 2026): the manager sees the student's and parents' user names to reset a password or open an account
  const access = view.manager ? {
    student: await one<any>(env.DB.prepare(`SELECT id,username,email,active FROM users WHERE student_id=? AND role='STUDENT' LIMIT 1`).bind(id)).then((u) => u ? { userId: u.id, username: u.username || u.email || null, active: Boolean(u.active) } : null).catch(() => null),
    parents: (await all<any>(env.DB.prepare(`SELECT u.id,u.display_name,u.username,u.email,u.active FROM parent_student_links l JOIN users u ON u.id=l.parent_user_id WHERE l.student_id=? AND l.active=1 ORDER BY u.display_name`).bind(id)).catch(() => [] as any[]))
      .map((u) => ({ userId: u.id, name: u.display_name, username: u.username || u.email || null, active: Boolean(u.active) })),
  } : null;
  const trend = trendOf(exams.map((e) => e.success));
  const absent = Number(att?.absent || 0);
  const tips: Suggestion[] = [];
  const name = String(st.first_name || '').split(/\s+/)[0];
  if (!exams.length) tips.push({ text: 'Henüz sonucu açıklanmış bir sınavı yok; ilk sınavdan sonra öneriler burada çıkar.', tone: 'info' });
  if (trend === 'down') tips.push({ text: `Son sınavda ${Math.abs((last.success ?? 0) - (prev.success ?? 0)).toLocaleString('tr-TR')} puan düştü. Kısa bir sohbet ne olduğunu anlamaya yardım eder.`, tone: 'warn' });
  if (trend === 'up') tips.push({ text: `Son sınavda ${((last.success ?? 0) - (prev.success ?? 0)).toLocaleString('tr-TR')} puan yükseldi. ${name ? name + '’i' : 'Öğrenciyi'} tebrik etmek motive eder.`, tone: 'good' });
  if (outcomes[0]) tips.push(groups.length
    ? { text: `${outcomes[0].code} kazanımında destek gerekiyor; öğrenci zaten “${groups[0].title}” grubunda.`, tone: 'info' }
    : view.manager ? { text: `${outcomes[0].code} kazanımında destek gerekiyor (%${outcomes[0].success}). Bir etüt grubuna eklenebilir.`, tone: 'warn', to: '/kazanim-destek', label: 'Destek grubu' }
      : { text: `${outcomes[0].code} kazanımında destek gerekiyor (%${outcomes[0].success}). Bu kazanımdan kısa bir ödev verilebilir.`, tone: 'warn', to: '/soru-havuzu/hazirla', label: 'Ödev hazırla' });
  const gap = subjects.find((s) => s.success != null && s.schoolAvg != null && s.schoolAvg - s.success >= GAP);
  if (gap) tips.push({ text: `${gap.name} okul ortalamasının ${Math.round(gap.schoolAvg! - gap.success!)} puan altında.`, tone: 'warn' });
  if (absent >= ABSENT_DAYS) tips.push(view.guidance === 'FULL'
    ? { text: `Son 30 günde ${absent} gün devamsızlık var. Bir görüşme planlanabilir.`, tone: 'warn', to: '/rehberlik/gorusmeler', label: 'Görüşme planla' }
    : { text: `Son 30 günde ${absent} gün devamsızlık var. Rehber öğretmenle paylaşmak iyi olur.`, tone: 'warn' });
  if (view.manager && !parentAcc) tips.push({ text: 'Velinin hesabı yok; veliye bilgi ulaşmıyor.', tone: 'info', to: '/students', label: 'Öğrenciler' });
  if (!tips.length) tips.push({ text: 'Öne çıkan bir sorun görünmüyor; düzenli takip yeterli.', tone: 'good' });
  return json({
    ok: true, kind: 'student',
    student: { id, name: `${st.first_name || ''} ${st.last_name || ''}`.trim(), number: st.student_number || null, className: st.class_name, classId: st.class_id || null, gradeLevel: Number(st.grade_level) || null },
    view: { restricted: !view.full, guidance: view.guidance, subjects: view.subjects ? (await subjectNames(env, view.subjects)) : null, canRefer: user.role === 'TEACHER' },
    exams: exams.map((e) => ({ id: e.exam_id, title: e.title, date: e.d, success: e.success, classAvg: e.classAvg })), trend,
    subjects, outcomes, attendance: { absent30: absent, late30: Number(att?.late || 0) },
    missedOutcomes: await (await import('./missed-outcomes')).missedOutcomes(env, id, view.subjects || null, 6),
    flags: { studentAccount: Boolean(studentAcc), parentAccount: Boolean(parentAcc), supportGroups: groups.map((g) => g.title) },
    guidance, access, suggestions: tips.slice(0, 3),
  });
}
async function subjectNames(env: Env, ids: string[]) {
  return (await all<any>(env.DB.prepare(`SELECT name FROM subjects WHERE id IN (${inList(ids.length)}) ORDER BY name`).bind(...ids))).map((s) => s.name);
}

// ---------------------------------------------------------------------------------------------- class (şube)
async function classStudents(env: Env, classId: string) {
  return all<any>(env.DB.prepare(`SELECT s.id,s.first_name,s.last_name FROM student_enrollments e JOIN student_entities s ON s.id=e.student_id AND s.status='ACTIVE' WHERE e.class_id=? AND e.status='ACTIVE' ORDER BY s.first_name,s.last_name`).bind(classId));
}
async function classCard(env: Env, user: AuthUser, id: string) {
  const c = await one<any>(env.DB.prepare(`SELECT c.id,c.name,c.grade_level,c.institution_id,c.season_id,(SELECT u.display_name FROM teacher_assignments ta JOIN users u ON u.id=ta.user_id WHERE ta.class_id=c.id AND ta.active=1 AND ta.assignment_type='GUIDANCE' LIMIT 1) guidance_teacher FROM classes c WHERE c.id=?`).bind(id));
  if (!c || (user.role !== 'SUPER_ADMIN' && user.institution_id !== c.institution_id)) return fail(404, 'NOT_FOUND', 'Şube bulunamadı.');
  const view = await classView(env, user, id, c.institution_id, c.season_id);
  if (!view) return fail(403, 'FORBIDDEN', 'Bu şubeyi göremezsiniz.');
  const S = successSql(view);
  const students = await classStudents(env, id);
  const exams = await all<any>(env.DB.prepare(`SELECT ep.exam_id,x.title,${DATE} d FROM exam_participants ep JOIN exams x ON x.id=ep.exam_id JOIN student_enrollments en ON en.student_id=ep.student_id AND en.class_id=? AND en.status='ACTIVE'
    WHERE ep.institution_id=? AND ${PUB('ep')} GROUP BY ep.exam_id ORDER BY d DESC LIMIT 2`).bind(id, c.institution_id));
  const [last, prev] = exams;
  const per = async (examId: string) => all<any>(env.DB.prepare(`SELECT ep.student_id,${S} v FROM exam_participants ep JOIN exam_results r ON r.participant_id=ep.id JOIN student_enrollments en ON en.student_id=ep.student_id AND en.class_id=? AND en.status='ACTIVE' WHERE ep.exam_id=? AND ep.institution_id=?`).bind(...subjArgs(view), id, examId, c.institution_id));
  const nowRows = last ? await per(last.exam_id) : [], prevRows = prev ? await per(prev.exam_id) : [];
  const avg = (rows: any[]) => { const v = rows.map((r) => Number(r.v)).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const gradeAvg = last ? await one<any>(env.DB.prepare(`SELECT avg(${S}) a FROM exam_participants ep JOIN exam_results r ON r.participant_id=ep.id JOIN student_enrollments en ON en.student_id=ep.student_id AND en.status='ACTIVE' JOIN classes cc ON cc.id=en.class_id AND cc.grade_level=? WHERE ep.exam_id=? AND ep.institution_id=?`).bind(...subjArgs(view), c.grade_level, last.exam_id, c.institution_id)) : null;
  const subjFilter = view.subjects ? `AND sr.subject_id IN (${inList(view.subjects.length)})` : '';
  const subjects = last ? (await all<any>(env.DB.prepare(`SELECT sb.name,avg(CASE WHEN en.class_id=? THEN sr.success_percent END) mine,avg(sr.success_percent) grade
    FROM subject_results sr JOIN exam_participants ep ON ep.id=sr.participant_id JOIN subjects sb ON sb.id=sr.subject_id JOIN student_enrollments en ON en.student_id=ep.student_id AND en.status='ACTIVE' JOIN classes cc ON cc.id=en.class_id AND cc.grade_level=?
    WHERE ep.exam_id=? AND ep.institution_id=? ${subjFilter} GROUP BY sb.name ORDER BY sb.name`).bind(id, c.grade_level, last.exam_id, c.institution_id, ...subjArgs(view))))
    .map((s) => ({ name: s.name, success: r1(s.mine), gradeAvg: r1(s.grade) })).filter((s) => s.success != null) : [];
  const outcomes = (await all<any>(env.DB.prepare(`WITH l AS (SELECT r.student_id,r.outcome_id,r.success_rate,r.mastery_status,ROW_NUMBER() OVER (PARTITION BY r.student_id,r.outcome_id ORDER BY ${DATE} DESC) n
      FROM outcome_results r JOIN exams x ON x.id=r.exam_id JOIN student_enrollments en ON en.student_id=r.student_id AND en.class_id=? AND en.status='ACTIVE')
    SELECT o.id,o.code,o.title,sb.name subject,avg(l.success_rate) rate,count(DISTINCT CASE WHEN l.success_rate<? AND l.mastery_status!='INSUFFICIENT_EVIDENCE' THEN l.student_id END) needing
    FROM l JOIN outcomes o ON o.id=l.outcome_id LEFT JOIN subjects sb ON sb.id=o.subject_id WHERE l.n=1 ${view.subjects ? `AND o.subject_id IN (${inList(view.subjects.length)})` : ''}
    GROUP BY o.id HAVING needing>0 ORDER BY rate LIMIT 5`).bind(id, WEAK, ...subjArgs(view)))).map((o) => ({ id: o.id, code: o.code, title: o.title, subject: o.subject, success: r1(Number(o.rate) * 100), needing: Number(o.needing) }));
  const absentRows = await all<any>(env.DB.prepare(`SELECT r.student_id,count(*) n FROM attendance_period_records r JOIN attendance_period_sessions s ON s.id=r.session_id WHERE s.class_id=? AND s.session_type='DAILY' AND r.attendance_status='ABSENT' AND s.attendance_date>=date('now','-30 days') GROUP BY r.student_id`).bind(id)).catch(() => [] as any[]);
  const nowBy = new Map(nowRows.map((r) => [r.student_id, Number(r.v)])), prevBy = new Map(prevRows.map((r) => [r.student_id, Number(r.v)])), absBy = new Map(absentRows.map((r) => [r.student_id, Number(r.n)]));
  const list = students.map((s) => { const now = nowBy.get(s.id), before = prevBy.get(s.id); return { id: s.id, name: `${s.first_name || ''} ${s.last_name || ''}`.trim(), success: r1(now), change: now != null && before != null && Number.isFinite(now) && Number.isFinite(before) ? r1(now - before) : null, absent30: absBy.get(s.id) || 0, tookLast: last ? nowBy.has(s.id) : null }; });
  const success = r1(avg(nowRows)), previous = r1(avg(prevRows)), gAvg = r1(gradeAvg?.a);
  const dropping = list.filter((s) => s.change != null && s.change <= -DROP), missed = list.filter((s) => s.tookLast === false), absentMany = list.filter((s) => s.absent30 >= ABSENT_DAYS);
  const tips: Suggestion[] = [];
  if (!last) tips.push({ text: 'Bu şubenin sonucu açıklanmış sınavı yok.', tone: 'info' });
  const behind = subjects.filter((s) => s.gradeAvg != null && s.gradeAvg - (s.success ?? 0) >= 10).sort((a, b) => (b.gradeAvg! - b.success!) - (a.gradeAvg! - a.success!))[0];
  if (behind) tips.push({ text: `${behind.name} bu şubede ${c.grade_level}. sınıflar ortalamasının ${Math.round(behind.gradeAvg! - behind.success!)} puan altında.`, tone: 'warn' });
  if (outcomes[0] && students.length && outcomes[0].needing / students.length >= 0.3) tips.push(view.manager
    ? { text: `${outcomes[0].code} kazanımında ${outcomes[0].needing} öğrenci zorlanıyor; şubeye bir etüt açılabilir.`, tone: 'warn', to: '/kazanim-destek', label: 'Destek grubu' }
    : { text: `${outcomes[0].code} kazanımında ${outcomes[0].needing} öğrenci zorlanıyor; derste kısa bir tekrar ya da ödev iyi gelir.`, tone: 'warn', to: '/soru-havuzu/hazirla', label: 'Ödev hazırla' });
  if (dropping.length) tips.push({ text: `${dropping.length} öğrencinin başarısı son sınavda ${DROP} puandan fazla düştü.`, tone: 'warn' });
  if (success != null && previous != null && success - previous >= RISE) tips.push({ text: `Şube son sınavda ${r1(success - previous)!.toLocaleString('tr-TR')} puan yükseldi; sınıfla paylaşmak motive eder.`, tone: 'good' });
  if (absentMany.length) tips.push({ text: `${absentMany.length} öğrencinin son 30 günde ${ABSENT_DAYS} ve üzeri gün devamsızlığı var.`, tone: 'warn' });
  if (!tips.length) tips.push({ text: 'Şubede öne çıkan bir sorun görünmüyor.', tone: 'good' });
  return json({
    ok: true, kind: 'class', class: { id, name: c.name, gradeLevel: Number(c.grade_level) || null, studentCount: students.length, guidanceTeacher: c.guidance_teacher || null },
    view: { restricted: !view.full, guidance: view.guidance, subjects: view.subjects ? await subjectNames(env, view.subjects) : null },
    exam: last ? { id: last.exam_id, title: last.title, date: last.d } : null, success, previous, gradeAvg: gAvg,
    subjects, outcomes, students: list,
    attention: { dropping: dropping.map((s) => ({ id: s.id, name: s.name, change: s.change })), missedLast: missed.map((s) => ({ id: s.id, name: s.name })), absent: absentMany.map((s) => ({ id: s.id, name: s.name, days: s.absent30 })) },
    suggestions: tips.slice(0, 3),
  });
}

// -------------------------------------------------------------------------------------------- grade (sınıf düzeyi)
async function gradeCard(env: Env, user: AuthUser, grade: number, url: URL) {
  if (user.role !== 'INSTITUTION_MANAGER' && user.role !== 'SUPER_ADMIN') return fail(403, 'FORBIDDEN', 'Sınıf düzeyi özetini kurum yöneticisi görür.');
  const inst = user.role === 'SUPER_ADMIN' ? url.searchParams.get('institutionId') || user.institution_id : user.institution_id;
  if (!inst || !(grade >= 1 && grade <= 12)) return fail(400, 'VALIDATION_ERROR', 'Sınıf düzeyi seçilmelidir.');
  const classes = await all<any>(env.DB.prepare(`SELECT c.id,c.name,(SELECT count(*) FROM student_enrollments e JOIN student_entities s ON s.id=e.student_id AND s.status='ACTIVE' WHERE e.class_id=c.id AND e.status='ACTIVE') students
    FROM classes c JOIN institution_seasons se ON se.id=c.season_id AND se.status='ACTIVE' WHERE c.institution_id=? AND c.active=1 AND c.grade_level=? ORDER BY c.section,c.name`).bind(inst, grade));
  const exams = await all<any>(env.DB.prepare(`SELECT ep.exam_id,x.title,${DATE} d FROM exam_participants ep JOIN exams x ON x.id=ep.exam_id JOIN student_enrollments en ON en.student_id=ep.student_id AND en.status='ACTIVE' JOIN classes cc ON cc.id=en.class_id AND cc.grade_level=?
    WHERE ep.institution_id=? AND ${PUB('ep')} GROUP BY ep.exam_id ORDER BY d DESC LIMIT 2`).bind(grade, inst));
  const [last, prev] = exams;
  const byClass = async (examId?: string) => examId ? all<any>(env.DB.prepare(`SELECT en.class_id,avg(r.success_percent) a,count(*) n FROM exam_participants ep JOIN exam_results r ON r.participant_id=ep.id JOIN student_enrollments en ON en.student_id=ep.student_id AND en.status='ACTIVE' JOIN classes cc ON cc.id=en.class_id AND cc.grade_level=? WHERE ep.exam_id=? AND ep.institution_id=? GROUP BY en.class_id`).bind(grade, examId, inst)) : [];
  const now = await byClass(last?.exam_id), before = await byClass(prev?.exam_id);
  const rows = classes.map((c) => { const a = now.find((x) => x.class_id === c.id), b = before.find((x) => x.class_id === c.id); return { id: c.id, name: c.name, studentCount: Number(c.students), participants: Number(a?.n || 0), success: r1(a?.a), change: a && b ? r1(Number(a.a) - Number(b.a)) : null }; });
  const total = now.reduce((s, x) => s + Number(x.n), 0);
  const success = total ? r1(now.reduce((s, x) => s + Number(x.a) * Number(x.n), 0) / total) : null;
  const outcomes = (await all<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,sb.name subject,avg(r.success_rate) rate,count(DISTINCT CASE WHEN r.success_rate<? AND r.mastery_status!='INSUFFICIENT_EVIDENCE' THEN r.student_id END) needing
    FROM outcome_results r JOIN student_enrollments en ON en.student_id=r.student_id AND en.status='ACTIVE' JOIN classes cc ON cc.id=en.class_id AND cc.grade_level=? AND cc.institution_id=? JOIN outcomes o ON o.id=r.outcome_id LEFT JOIN subjects sb ON sb.id=o.subject_id
    WHERE r.exam_id=? GROUP BY o.id HAVING needing>0 ORDER BY rate LIMIT 5`).bind(WEAK, grade, inst, last?.exam_id || ''))).map((o) => ({ id: o.id, code: o.code, title: o.title, subject: o.subject, success: r1(Number(o.rate) * 100), needing: Number(o.needing) }));
  const tips: Suggestion[] = [];
  if (!last) tips.push({ text: `${grade}. sınıfların sonucu açıklanmış sınavı yok.`, tone: 'info' });
  const scored = rows.filter((r) => r.success != null);
  if (scored.length > 1 && success != null) { const low = scored.reduce((a, b) => (a.success! < b.success! ? a : b)); if (success - low.success! >= 10) tips.push({ text: `${low.name}, ${grade}. sınıflar ortalamasının ${Math.round(success - low.success!)} puan altında; şubeye özel bir destek düşünülebilir.`, tone: 'warn' }); }
  if (outcomes[0]) tips.push({ text: `${outcomes[0].code} kazanımında ${outcomes[0].needing} öğrenci zorlanıyor; düzey genelinde bir etüt açılabilir.`, tone: 'warn', to: '/kazanim-destek', label: 'Destek grubu' });
  const dropped = rows.filter((r) => r.change != null && r.change <= -DROP);
  if (dropped.length) tips.push({ text: `${dropped.map((d) => d.name).join(', ')} son sınavda belirgin düştü.`, tone: 'warn' });
  if (!tips.length) tips.push({ text: 'Düzeyde öne çıkan bir sorun görünmüyor.', tone: 'good' });
  return json({ ok: true, kind: 'grade', gradeLevel: grade, exam: last ? { id: last.exam_id, title: last.title, date: last.d } : null, studentCount: rows.reduce((s, r) => s + r.studentCount, 0), success, classes: rows, outcomes, suggestions: tips.slice(0, 3) });
}

// --------------------------------------------------------------------------------------------------- teacher
async function teacherCard(env: Env, user: AuthUser, id: string) {
  const t = await one<any>(env.DB.prepare(`SELECT id,display_name,role,institution_id FROM users WHERE id=? AND active=1 AND role IN ('TEACHER','GUIDANCE_TEACHER')`).bind(id));
  const allowed = t && (user.id === id || (user.role === 'INSTITUTION_MANAGER' && user.institution_id === t.institution_id) || user.role === 'SUPER_ADMIN');
  if (!allowed) return fail(t ? 403 : 404, t ? 'FORBIDDEN' : 'NOT_FOUND', t ? 'Bu öğretmen kartını göremezsiniz.' : 'Öğretmen bulunamadı.');
  const assign = await all<any>(env.DB.prepare(`SELECT ta.class_id,ta.subject_id,ta.assignment_type,c.name class_name,c.grade_level,sb.name subject FROM teacher_assignments ta JOIN classes c ON c.id=ta.class_id
    JOIN institution_seasons se ON se.id=c.season_id AND se.status='ACTIVE' LEFT JOIN subjects sb ON sb.id=ta.subject_id WHERE ta.user_id=? AND ta.active=1 ORDER BY c.grade_level,c.name,sb.name`).bind(id));
  const lessons = [];
  for (const a of assign.filter((x) => x.assignment_type === 'SUBJECT' && x.subject_id)) {
    const pts = (await all<any>(env.DB.prepare(`SELECT x.title,${DATE} d,avg(sr.success_percent) v FROM subject_results sr JOIN exam_participants ep ON ep.id=sr.participant_id JOIN exams x ON x.id=ep.exam_id
      JOIN student_enrollments en ON en.student_id=ep.student_id AND en.class_id=? AND en.status='ACTIVE' WHERE sr.subject_id=? AND ${PUB('ep')} GROUP BY ep.exam_id ORDER BY d DESC LIMIT 3`).bind(a.class_id, a.subject_id))).reverse();
    lessons.push({ classId: a.class_id, className: a.class_name, gradeLevel: Number(a.grade_level) || null, subject: a.subject, points: pts.map((p) => ({ title: p.title, date: p.d, success: r1(p.v) })), trend: trendOf(pts.map((p) => r1(p.v))) });
  }
  const guidanceClasses = assign.filter((x) => x.assignment_type === 'GUIDANCE').map((x) => ({ id: x.class_id, name: x.class_name }));
  const [groups, att] = await Promise.all([
    all<any>(env.DB.prepare(`SELECT g.title,g.kind,(SELECT count(*) FROM support_group_students s WHERE s.group_id=g.id) n FROM support_groups g WHERE g.teacher_user_id=? AND g.status='ACTIVE'`).bind(id)).catch(() => [] as any[]),
    one<any>(env.DB.prepare(`SELECT count(*) n FROM attendance_period_sessions WHERE created_by=? AND attendance_date>=date('now','-30 days') AND status IN ('COMPLETED','CORRECTED')`).bind(id)).catch(() => null),
  ]);
  const tips: Suggestion[] = [];
  const self = user.id === id;
  const down = lessons.find((l) => l.trend === 'down'), up = lessons.find((l) => l.trend === 'up');
  if (down) tips.push({ text: self ? `${down.className} ${down.subject} başarısı son sınavda düştü; kısa bir tekrar ya da ödev iyi gelir.` : `${down.className} ${down.subject} başarısı son sınavda düştü; öğretmenle kısa bir görüşme ve etüt düşünülebilir.`, tone: 'warn', ...(self ? { to: '/soru-havuzu/hazirla', label: 'Ödev hazırla' } : { to: '/kazanim-destek', label: 'Destek grubu' }) });
  if (up) tips.push({ text: self ? `${up.className} ${up.subject} başarısı yükseldi; emeğiniz görünüyor.` : `${up.className} ${up.subject} başarısı yükseldi; bir teşekkür notu iyi gelir.`, tone: 'good' });
  if (!lessons.length && !guidanceClasses.length) tips.push({ text: 'Aktif dönemde ders ya da şube ataması görünmüyor.', tone: 'info', ...(user.role === 'INSTITUTION_MANAGER' ? { to: '/teacher-assignments', label: 'Atama yap' } : {}) });
  if (!tips.length) tips.push({ text: 'Öne çıkan bir durum görünmüyor.', tone: 'good' });
  return json({ ok: true, kind: 'teacher', teacher: { id, name: t.display_name, role: t.role }, self, lessons, guidanceClasses, supportGroups: groups.map((g) => ({ title: g.title, kind: g.kind, studentCount: Number(g.n) })), attendance: { taken30: Number(att?.n || 0) }, suggestions: tips.slice(0, 3) });
}

export async function handlePeekCards(env: Env, user: AuthUser, url: URL): Promise<Response | null> {
  const m = url.pathname.match(/^\/api\/v2\/cards\/(student|class|grade|teacher)\/([^/]+)$/);
  if (!m) return null;
  if (!['SUPER_ADMIN', 'INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER'].includes(user.role)) return fail(403, 'FORBIDDEN', 'Bu özet personel içindir.');
  const id = decodeURIComponent(m[2]);
  if (m[1] === 'student') return studentCard(env, user, id);
  if (m[1] === 'class') return classCard(env, user, id);
  if (m[1] === 'grade') return gradeCard(env, user, Number(id), url);
  return teacherCard(env, user, id);
}
