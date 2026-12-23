/**
 * Ders akışı (owner, 1 Dec 2026): "5/C'ye girdi A konusunu anlattı, yoklamada hangi kazanımı anlattığı belli; daha
 * sonraki günlerde tekrar 5/C'ye geldiğinde sistem önceki dersinizde A'yı işlediniz, B'ye mi geçelim, A'ya mı devam
 * edelim diye geçmiş bilgiyi anında versin." Built on the lesson (PERIOD) attendance:
 *  - the teacher marks which outcome(s) the lesson covered (at most 5, of the class's grade and the lesson's subject);
 *  - context: the previous lesson of this class and subject, who missed it, the next outcome in the programme order;
 *  - my day: there is no timetable in ANUNEX, so the teacher's usual lessons for this weekday are learned from their
 *    lesson attendance of the last eight weeks.
 */
import type { AuthUser, Env } from '../types';
import { all, json, one } from './db';
import { loadPermissionScope } from './permissions';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
export const MAX_OUTCOMES = 5;
const okDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);

/** Programme order: M.5.1.10 after M.5.1.9. */
export function codeOrder(a: string, b: string) {
  const pa = String(a || '').split(/[.\-]/), pb = String(b || '').split(/[.\-]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? '', y = pb[i] ?? ''; const nx = Number(x), ny = Number(y);
    const c = Number.isFinite(nx) && Number.isFinite(ny) && x !== '' && y !== '' ? nx - ny : x.localeCompare(y, 'tr');
    if (c) return c;
  }
  return 0;
}

async function classFor(env: Env, user: AuthUser, classId: string) {
  const c = await one<any>(env.DB.prepare(`SELECT c.id,c.name,c.grade_level,c.institution_id,c.season_id,se.academic_year FROM classes c LEFT JOIN institution_seasons se ON se.id=c.season_id WHERE c.id=? AND c.active=1`).bind(classId));
  if (!c) return null;
  if (user.role === 'SUPER_ADMIN') return { c, subjects: null as string[] | null };
  if (user.institution_id !== c.institution_id) return null;
  if (user.role === 'INSTITUTION_MANAGER') return { c, subjects: null };
  if (!['TEACHER', 'GUIDANCE_TEACHER'].includes(user.role)) return null;
  const scope = await loadPermissionScope(env.DB, user, c.season_id);
  const own = scope.subjectClassAssignments.filter((a) => a.classId === classId).map((a) => a.subjectId);
  if (own.length) return { c, subjects: own };
  return scope.guidanceClassIds.includes(classId) ? { c, subjects: null } : null;
}

export async function outcomeCandidates(env: Env, subjectId: string, grade: number, year: string | null) {
  const q = (withYear: boolean) => all<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,o.unit,cv.academic_year FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id AND cv.verified=1
    WHERE o.subject_id=? AND o.grade_level=? AND o.active=1 AND coalesce(o.node_type,'OUTCOME')='OUTCOME'${withYear ? ' AND cv.academic_year=?' : ''} LIMIT 400`).bind(subjectId, grade, ...(withYear ? [year] : [])));
  let rows = year ? await q(true) : [];
  if (!rows.length) { const any = await q(false); const latest = any.map((r) => r.academic_year).sort().pop(); rows = any.filter((r) => r.academic_year === latest); }
  return rows.sort((a, b) => codeOrder(a.code, b.code)).map((r) => ({ id: r.id, code: r.code, title: r.title, unit: r.unit || null }));
}

/** Called after a lesson attendance is saved: the outcomes it covered replace the previous choice. */
export async function setSessionOutcomes(env: Env, user: AuthUser, sessionId: string, subjectId: string | null, grade: number | null, outcomeIds: unknown) {
  if (!Array.isArray(outcomeIds)) return { ok: true as const, count: null };
  const ids = [...new Set(outcomeIds.map(String).filter(Boolean))].slice(0, MAX_OUTCOMES + 1);
  if (ids.length > MAX_OUTCOMES) return { ok: false as const, message: `Bir derste en fazla ${MAX_OUTCOMES} kazanım seçilebilir.` };
  if (ids.length) {
    const rows = await all<any>(env.DB.prepare(`SELECT id,subject_id,grade_level FROM outcomes WHERE active=1 AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids));
    if (rows.length !== ids.length || rows.some((r) => (subjectId && r.subject_id !== subjectId) || (grade && Number(r.grade_level) !== Number(grade)))) return { ok: false as const, message: 'Seçilen kazanım bu sınıfın düzeyine ve dersine ait değil.' };
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM attendance_session_outcomes WHERE session_id=?').bind(sessionId),
    ...ids.map((id) => env.DB.prepare('INSERT INTO attendance_session_outcomes(session_id,outcome_id,created_by) VALUES(?,?,?)').bind(sessionId, id, user.id)),
  ]);
  return { ok: true as const, count: ids.length };
}

async function context(env: Env, user: AuthUser, url: URL) {
  const classId = String(url.searchParams.get('classId') || ''); const date = String(url.searchParams.get('date') || ''); const periodNo = Number(url.searchParams.get('periodNo') || 0);
  if (!classId || !okDate(date)) return fail(400, 'VALIDATION_ERROR', 'Sınıf ve tarih seçilmelidir.');
  const access = await classFor(env, user, classId);
  if (!access) return fail(403, 'FORBIDDEN', 'Bu sınıfa erişemezsiniz.');
  const { c } = access;
  const subjects = access.subjects
    ? await all<any>(env.DB.prepare(`SELECT id,name FROM subjects WHERE id IN (${access.subjects.map(() => '?').join(',')}) ORDER BY name`).bind(...access.subjects))
    : await all<any>(env.DB.prepare(`SELECT DISTINCT s.id,s.name FROM teacher_assignments ta JOIN subjects s ON s.id=ta.subject_id WHERE ta.class_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT' ORDER BY s.name`).bind(classId));
  const wanted = url.searchParams.get('subjectId');
  const subjectId = subjects.find((s) => s.id === wanted)?.id || (subjects.length === 1 ? subjects[0].id : wanted && !access.subjects ? wanted : null);
  if (!subjectId) return json({ ok: true, class: { id: c.id, name: c.name, gradeLevel: c.grade_level }, subjects, subjectId: null, candidates: [], selected: [], last: null, suggestion: null, coverage: null });
  const candidates = await outcomeCandidates(env, subjectId, Number(c.grade_level), c.academic_year || null);
  const current = periodNo ? await one<any>(env.DB.prepare(`SELECT id FROM attendance_period_sessions WHERE class_id=? AND attendance_date=? AND session_type='PERIOD' AND period_no=?`).bind(classId, date, periodNo)) : null;
  const selected = current ? (await all<any>(env.DB.prepare('SELECT outcome_id FROM attendance_session_outcomes WHERE session_id=?').bind(current.id))).map((r) => r.outcome_id) : [];
  const last = await one<any>(env.DB.prepare(`SELECT s.id,s.attendance_date d,s.period_no p FROM attendance_period_sessions s WHERE s.class_id=? AND s.session_type='PERIOD' AND s.subject_id=?
    AND (s.attendance_date<? OR (s.attendance_date=? AND s.period_no<?)) AND EXISTS(SELECT 1 FROM attendance_session_outcomes x WHERE x.session_id=s.id)
    ORDER BY s.attendance_date DESC,s.period_no DESC LIMIT 1`).bind(classId, subjectId, date, date, periodNo || 99));
  let lastOut: any = null, suggestion: any = null;
  if (last) {
    const outs = await all<any>(env.DB.prepare(`SELECT o.id,o.code,o.title FROM attendance_session_outcomes x JOIN outcomes o ON o.id=x.outcome_id WHERE x.session_id=?`).bind(last.id));
    outs.sort((a, b) => codeOrder(a.code, b.code));
    const absent = await all<any>(env.DB.prepare(`SELECT st.id,st.first_name,st.last_name FROM attendance_period_records r JOIN student_entities st ON st.id=r.student_id WHERE r.session_id=? AND r.attendance_status IN ('ABSENT','EXCUSED','MEDICAL') ORDER BY st.first_name`).bind(last.id));
    const perf = outs.length ? await one<any>(env.DB.prepare(`SELECT avg(r.success_rate) a,count(DISTINCT r.student_id) n FROM outcome_results r JOIN student_enrollments e ON e.student_id=r.student_id AND e.class_id=? AND e.status='ACTIVE' WHERE r.outcome_id IN (${outs.map(() => '?').join(',')}) AND r.mastery_status!='INSUFFICIENT_EVIDENCE'`).bind(classId, ...outs.map((o) => o.id))) : null;
    lastOut = { date: last.d, periodNo: last.p, outcomes: outs, absent: absent.map((s) => ({ id: s.id, name: `${s.first_name} ${s.last_name}`.trim() })), success: perf?.n ? Math.round(Number(perf.a) * 1000) / 10 : null };
    const lastIdx = Math.max(...outs.map((o) => candidates.findIndex((x) => x.id === o.id)));
    suggestion = { continue: outs.map((o) => o.id), next: lastIdx >= 0 && candidates[lastIdx + 1] ? candidates[lastIdx + 1] : null };
  } else suggestion = { continue: [], next: candidates[0] || null };
  const taught = await one<any>(env.DB.prepare(`SELECT count(DISTINCT x.outcome_id) n FROM attendance_session_outcomes x JOIN attendance_period_sessions s ON s.id=x.session_id WHERE s.class_id=? AND s.subject_id=?`).bind(classId, subjectId));
  return json({ ok: true, class: { id: c.id, name: c.name, gradeLevel: c.grade_level }, subjects, subjectId, candidates, selected, last: lastOut, suggestion, coverage: { taught: Number(taught?.n || 0), total: candidates.length } });
}

/** The teacher's usual lessons on this weekday, learned from their lesson attendance of the last eight weeks. */
async function myDay(env: Env, user: AuthUser, url: URL) {
  if (!['TEACHER', 'GUIDANCE_TEACHER'].includes(user.role)) return fail(403, 'FORBIDDEN', 'Bu bilgi öğretmen içindir.');
  const date = String(url.searchParams.get('date') || '');
  if (!okDate(date)) return fail(400, 'VALIDATION_ERROR', 'Tarih geçersiz.');
  const rows = await all<any>(env.DB.prepare(`SELECT s.period_no p,s.class_id,c.name class_name,c.grade_level,s.subject_id,sb.name subject,count(*) n,
      max(CASE WHEN s.attendance_date=? THEN s.status END) today_status
    FROM attendance_period_sessions s JOIN classes c ON c.id=s.class_id LEFT JOIN subjects sb ON sb.id=s.subject_id
    WHERE s.created_by=? AND s.session_type='PERIOD' AND s.attendance_date BETWEEN date(?,'-56 days') AND ? AND strftime('%w',s.attendance_date)=strftime('%w',?)
    GROUP BY s.period_no,s.class_id,s.subject_id ORDER BY s.period_no,n DESC`).bind(date, user.id, date, date, date));
  const byPeriod = new Map<number, any>();
  for (const r of rows) if (!byPeriod.has(Number(r.p))) byPeriod.set(Number(r.p), r);
  const scope = await loadPermissionScope(env.DB, user);
  const classes = scope.subjectClassAssignments.length ? await all<any>(env.DB.prepare(`SELECT DISTINCT c.id,c.name,c.grade_level,s.id subject_id,s.name subject FROM teacher_assignments ta JOIN classes c ON c.id=ta.class_id AND c.active=1 JOIN subjects s ON s.id=ta.subject_id
    JOIN institution_seasons se ON se.id=c.season_id AND se.status='ACTIVE' WHERE ta.user_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT' ORDER BY c.grade_level,c.name`).bind(user.id)) : [];
  return json({ ok: true, date,
    lessons: [...byPeriod.values()].map((r) => ({ periodNo: Number(r.p), classId: r.class_id, className: r.class_name, gradeLevel: Number(r.grade_level) || null, subjectId: r.subject_id, subject: r.subject, seenWeeks: Number(r.n), taken: Boolean(r.today_status) })),
    classes: classes.map((c) => ({ classId: c.id, className: c.name, gradeLevel: Number(c.grade_level) || null, subjectId: c.subject_id, subject: c.subject })) });
}

/** Branş teması (owner, 1 Dec 2026): the teacher's branch from their most-assigned subject, for the colour and motif. */
export function branchOf(subject: string | null | undefined): string | null {
  const s = String(subject || '').toLocaleLowerCase('tr-TR');
  if (!s) return null;
  if (/matematik|geometri/.test(s)) return 'mat';
  if (/fen|fizik|kimya|biyoloji/.test(s)) return 'fen';
  if (/sosyal|tarih|coğrafya|inkılap|felsefe|vatandaşlık/.test(s)) return 'sos';
  if (/türkçe|edebiyat|türk dili/.test(s)) return 'tur';
  if (/ingilizce|almanca|arapça|fransızca|yabancı dil|ispanyolca|rusça/.test(s)) return 'dil';
  return null;
}
async function myBranch(env: Env, user: AuthUser) {
  if (user.role !== 'TEACHER') return json({ ok: true, branch: null, subject: null });
  const r = await one<any>(env.DB.prepare(`SELECT s.name,count(*) n FROM teacher_assignments ta JOIN subjects s ON s.id=ta.subject_id JOIN classes c ON c.id=ta.class_id
    JOIN institution_seasons se ON se.id=c.season_id AND se.status='ACTIVE' WHERE ta.user_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT' GROUP BY s.id ORDER BY n DESC,s.name LIMIT 1`).bind(user.id));
  return json({ ok: true, subject: r?.name || null, branch: branchOf(r?.name) });
}

export async function handleLessonFlow(env: Env, user: AuthUser, request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (request.method !== 'GET') return null;
  if (url.pathname === '/api/school/lesson/context') return context(env, user, url);
  if (url.pathname === '/api/school/lesson/my-day') return myDay(env, user, url);
  if (url.pathname === '/api/school/lesson/my-branch') return myBranch(env, user);
  return null;
}
