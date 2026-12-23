/**
 * Kaçırılan kazanımlar (owner, 1 Dec 2026): "yoklamada öğretmen kazanımı seçmeli; öğrenci bu dersin kazanımını almış
 * mı, ders olarak bilmemiz gerekli". From the lesson attendance (which outcomes a lesson covered, who was absent):
 *  - a student's missed outcomes (the card shows them);
 *  - for a struggling outcome, whether the student missed the lesson or was there and still struggles;
 *  - for the teacher, a make-up suggestion: "3 öğrenci 24 Kasım'daki M.5.1.2 dersini kaçırdı".
 * Owner decision: the card shows it and the teacher gets a suggestion; parents are not told.
 */
import type { AuthUser, Env } from '../types';
import { all, json } from './db';

export const ABSENT = ['ABSENT', 'EXCUSED', 'MEDICAL'];
const absentSql = `('ABSENT','EXCUSED','MEDICAL')`;

/** Outcomes taught in lessons this student did not attend (last 120 days), newest first, with what they reached since. */
export async function missedOutcomes(env: Env, studentId: string, subjectIds: string[] | null = null, limit = 8) {
  const rows = await all<any>(env.DB.prepare(`
    SELECT o.id,o.code,o.title,sj.name subject,max(s.attendance_date) date,
      (SELECT round(avg(r.success_rate)*100,1) FROM outcome_results r WHERE r.student_id=? AND r.outcome_id=o.id AND r.mastery_status!='INSUFFICIENT_EVIDENCE') success
    FROM attendance_period_records ar JOIN attendance_period_sessions s ON s.id=ar.session_id AND s.session_type='PERIOD'
      JOIN attendance_session_outcomes x ON x.session_id=s.id JOIN outcomes o ON o.id=x.outcome_id LEFT JOIN subjects sj ON sj.id=s.subject_id
    WHERE ar.student_id=? AND ar.attendance_status IN ${absentSql} AND s.attendance_date>=date('now','-120 days')
      ${subjectIds ? `AND s.subject_id IN (${subjectIds.map(() => '?').join(',') || "''"})` : ''}
    GROUP BY o.id ORDER BY date DESC LIMIT ?`).bind(studentId, studentId, ...(subjectIds || []), limit));
  return rows.map((r) => ({ id: r.id, code: r.code, title: r.title, subject: r.subject, date: r.date, success: r.success == null ? null : Number(r.success) }));
}

/** For each (student, outcome): MISSED when the student was absent from a lesson that taught it, PRESENT when attended. */
export async function lessonPresence(env: Env, pairs: { studentId: string; outcomeId: string }[]) {
  const out = new Map<string, { lesson: 'MISSED' | 'PRESENT'; date: string }>();
  if (!pairs.length) return out;
  const students = [...new Set(pairs.map((p) => p.studentId))].slice(0, 300), outcomes = [...new Set(pairs.map((p) => p.outcomeId))].slice(0, 300);
  const rows = await all<any>(env.DB.prepare(`SELECT ar.student_id,x.outcome_id,ar.attendance_status st,max(s.attendance_date) d FROM attendance_period_records ar
    JOIN attendance_period_sessions s ON s.id=ar.session_id AND s.session_type='PERIOD' JOIN attendance_session_outcomes x ON x.session_id=s.id
    WHERE ar.student_id IN (${students.map(() => '?').join(',')}) AND x.outcome_id IN (${outcomes.map(() => '?').join(',')})
    GROUP BY ar.student_id,x.outcome_id,ar.attendance_status IN ${absentSql}`).bind(...students, ...outcomes));
  for (const r of rows) {
    const k = `${r.student_id}|${r.outcome_id}`; const missed = ABSENT.includes(r.st);
    const cur = out.get(k);
    // Missing even one lesson of it is what the teacher needs to know.
    if (missed) out.set(k, { lesson: 'MISSED', date: r.d });
    else if (!cur) out.set(k, { lesson: 'PRESENT', date: r.d });
  }
  return out;
}

/** The teacher's own recent lessons (14 days) whose outcomes some students missed. */
export async function makeupSuggestions(env: Env, user: AuthUser, days = 14) {
  const rows = await all<any>(env.DB.prepare(`
    SELECT s.id session_id,s.attendance_date date,s.period_no,c.id class_id,c.name class_name,sj.id subject_id,sj.name subject,o.id outcome_id,o.code,o.title,
      st.id student_id,st.first_name||' '||st.last_name student
    FROM attendance_period_sessions s JOIN attendance_session_outcomes x ON x.session_id=s.id JOIN outcomes o ON o.id=x.outcome_id
      JOIN attendance_period_records ar ON ar.session_id=s.id AND ar.attendance_status IN ${absentSql}
      JOIN student_entities st ON st.id=ar.student_id JOIN classes c ON c.id=s.class_id LEFT JOIN subjects sj ON sj.id=s.subject_id
    WHERE s.created_by=? AND s.session_type='PERIOD' AND s.attendance_date>=date('now',?)
      AND EXISTS(SELECT 1 FROM student_enrollments e WHERE e.student_id=st.id AND e.class_id=s.class_id AND e.status='ACTIVE')
      AND NOT EXISTS(SELECT 1 FROM lu_task_recipients tr JOIN lu_tasks t ON t.id=tr.task_id AND t.status='ACTIVE' WHERE tr.student_id=st.id AND t.outcome_id=o.id AND t.created_at>=s.attendance_date)
    ORDER BY s.attendance_date DESC,c.name LIMIT 300`).bind(user.id, `-${days} days`));
  const groups = new Map<string, any>();
  for (const r of rows) {
    const k = `${r.class_id}|${r.outcome_id}`;
    const g = groups.get(k) || groups.set(k, { classId: r.class_id, className: r.class_name, subjectId: r.subject_id, subject: r.subject, outcome: { id: r.outcome_id, code: r.code, title: r.title }, date: r.date, students: [] as any[] }).get(k)!;
    if (!g.students.some((s: any) => s.id === r.student_id)) g.students.push({ id: r.student_id, name: r.student });
  }
  return [...groups.values()].slice(0, 12);
}

export async function handleMissedOutcomes(env: Env, user: AuthUser, request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname === '/api/school/lesson/makeup' && request.method === 'GET') {
    if (!['TEACHER', 'GUIDANCE_TEACHER'].includes(user.role)) return json({ ok: false, error: { code: 'FORBIDDEN', message: 'Bu bilgi öğretmen içindir.' } }, 403);
    return json({ ok: true, items: await makeupSuggestions(env, user) });
  }
  return null;
}
