/**
 * Yoklama onayı ve veliye bildirim (owner, 1 Dec 2026). A teacher's attendance waits for the institution manager; on
 * approval the parents of students marked absent or late are told — in the panel and on the phone if they turned
 * notifications on. Students who were present are never mentioned. A manager's own attendance is approved at once.
 * A correction puts the attendance back in the queue; on re-approval only parents not yet told about that student and
 * that status are told. The lock screen shows only "Yoklama bilgisi" (never the child's name); the text is inside.
 */
import type { AuthUser, Env } from '../types';
import { all, json, one, uuid } from './db';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const MANAGERS = ['INSTITUTION_MANAGER', 'SUPER_ADMIN'];

const dayText = (d: string) => { const t = new Date(d + 'T12:00:00'); return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'Europe/Istanbul' }); };
export function parentMessage(s: { first_name: string; last_name: string; attendance_status: string; minutes_late?: number | null }, ses: { attendance_date: string; session_type: string; period_no: number; subject?: string | null }) {
  const who = `${s.first_name} ${s.last_name}`.trim();
  const when = ses.session_type === 'PERIOD' ? `${dayText(ses.attendance_date)}, ${ses.period_no}. ders${ses.subject ? ` (${ses.subject})` : ''}` : dayText(ses.attendance_date);
  if (s.attendance_status === 'LATE') return `${who} ${when} ${ses.session_type === 'PERIOD' ? 'derse' : 'okula'} ${s.minutes_late ? `${s.minutes_late} dakika ` : ''}geç kaldı.`;
  return `${who} ${when} ${ses.session_type === 'PERIOD' ? 'derste' : 'okulda'} yoktu.`;
}

/** After an attendance is saved: a teacher's waits for approval, a manager's is approved (and parents told) at once. */
export async function submitForApproval(env: Env, user: AuthUser, sessionId: string, institutionId: string) {
  if (MANAGERS.includes(user.role)) {
    await env.DB.prepare(`INSERT INTO attendance_session_approvals(session_id,institution_id,status,submitted_by,decided_by,decided_at) VALUES(?,?,'APPROVED',?,?,CURRENT_TIMESTAMP)
      ON CONFLICT(session_id) DO UPDATE SET status='APPROVED',submitted_by=excluded.submitted_by,submitted_at=CURRENT_TIMESTAMP,decided_by=excluded.decided_by,decided_at=CURRENT_TIMESTAMP,note=NULL`).bind(sessionId, institutionId, user.id, user.id).run();
    const told = await tellParents(env, sessionId);
    return { approval: 'APPROVED' as const, notified: told };
  }
  await env.DB.prepare(`INSERT INTO attendance_session_approvals(session_id,institution_id,status,submitted_by) VALUES(?,?,'PENDING',?)
    ON CONFLICT(session_id) DO UPDATE SET status='PENDING',submitted_by=excluded.submitted_by,submitted_at=CURRENT_TIMESTAMP,decided_by=NULL,decided_at=NULL,note=NULL`).bind(sessionId, institutionId, user.id).run();
  return { approval: 'PENDING' as const, notified: 0 };
}

/** Tells the parents of absent and late students who have not been told yet. Returns how many notices went out. */
async function tellParents(env: Env, sessionId: string) {
  const ses = await one<any>(env.DB.prepare(`SELECT s.id,s.institution_id,s.attendance_date,s.session_type,s.period_no,sb.name subject FROM attendance_period_sessions s LEFT JOIN subjects sb ON sb.id=s.subject_id WHERE s.id=?`).bind(sessionId));
  if (!ses) return 0;
  const rows = await all<any>(env.DB.prepare(`SELECT r.student_id,r.attendance_status,r.minutes_late,st.first_name,st.last_name,l.parent_user_id FROM attendance_period_records r
    JOIN student_entities st ON st.id=r.student_id JOIN parent_student_links l ON l.student_id=r.student_id AND l.active=1 JOIN users u ON u.id=l.parent_user_id AND u.active=1
    WHERE r.session_id=? AND r.attendance_status IN ('ABSENT','LATE')
      AND NOT EXISTS(SELECT 1 FROM attendance_parent_notices n WHERE n.session_id=r.session_id AND n.student_id=r.student_id AND n.status=r.attendance_status)`).bind(sessionId));
  if (!rows.length) return 0;
  const stmts: D1PreparedStatement[] = []; const parents = new Set<string>(); const students = new Map<string, string>();
  for (const r of rows) {
    stmts.push(env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,?,?,?,?,?,?)`)
      .bind(uuid('not'), r.parent_user_id, ses.institution_id, 'ATTENDANCE', 'Yoklama bilgisi', parentMessage(r, ses), '/attendance', 'ATTENDANCE_SESSION', sessionId));
    parents.add(r.parent_user_id); students.set(r.student_id, r.attendance_status);
  }
  for (const [sid, st] of students) stmts.push(env.DB.prepare(`INSERT OR IGNORE INTO attendance_parent_notices(session_id,student_id,status) VALUES(?,?,?)`).bind(sessionId, sid, st));
  stmts.push(env.DB.prepare(`UPDATE attendance_session_approvals SET notified_count=notified_count+? WHERE session_id=?`).bind(rows.length, sessionId));
  await env.DB.batch(stmts);
  try { const { notifyPhones } = await import('./nibiru-companion'); await notifyPhones(env, parents, new Set()); } catch { /* phone notice is best effort */ }
  return rows.length;
}

async function pending(env: Env, user: AuthUser, url: URL) {
  if (!MANAGERS.includes(user.role)) return fail(403, 'FORBIDDEN', 'Yoklama onayı kurum yöneticisinindir.');
  const inst = user.role === 'SUPER_ADMIN' ? url.searchParams.get('institutionId') || user.institution_id : user.institution_id;
  if (!inst) return fail(400, 'INSTITUTION_REQUIRED', 'Kurum seçilmelidir.');
  const rows = await all<any>(env.DB.prepare(`SELECT a.session_id,a.submitted_at,s.attendance_date,s.session_type,s.period_no,c.name class_name,sb.name subject,u.display_name teacher,
      (SELECT count(*) FROM attendance_period_records r WHERE r.session_id=s.id AND r.attendance_status='ABSENT') absent,
      (SELECT count(*) FROM attendance_period_records r WHERE r.session_id=s.id AND r.attendance_status='LATE') late,
      (SELECT count(*) FROM attendance_period_records r WHERE r.session_id=s.id) total
    FROM attendance_session_approvals a JOIN attendance_period_sessions s ON s.id=a.session_id JOIN classes c ON c.id=s.class_id LEFT JOIN subjects sb ON sb.id=s.subject_id LEFT JOIN users u ON u.id=a.submitted_by
    WHERE a.institution_id=? AND a.status='PENDING' ORDER BY s.attendance_date DESC,s.period_no,c.name LIMIT 300`).bind(inst));
  return json({ ok: true, pending: rows.map((r) => ({ sessionId: r.session_id, date: r.attendance_date, type: r.session_type, periodNo: Number(r.period_no), className: r.class_name, subject: r.subject || null, teacher: r.teacher || null, absent: Number(r.absent), late: Number(r.late), total: Number(r.total), submittedAt: r.submitted_at })) });
}

async function decide(request: Request, env: Env, user: AuthUser) {
  if (!MANAGERS.includes(user.role)) return fail(403, 'FORBIDDEN', 'Yoklama onayı kurum yöneticisinindir.');
  const body = await request.json<any>().catch(() => ({}));
  const ids = [...new Set((Array.isArray(body.sessionIds) ? body.sessionIds : []).map(String))].slice(0, 300) as string[];
  const action = body.action === 'REJECT' ? 'REJECTED' : body.action === 'APPROVE' ? 'APPROVED' : null;
  if (!ids.length || !action) return fail(400, 'VALIDATION_ERROR', 'Yoklama ve işlem seçilmelidir.');
  const note = String(body.note || '').trim().slice(0, 300) || null;
  if (action === 'REJECTED' && !note) return fail(400, 'NOTE_REQUIRED', 'Geri gönderirken öğretmene kısa bir not yazın.');
  const rows = await all<any>(env.DB.prepare(`SELECT a.session_id,a.institution_id,a.submitted_by,c.name class_name,s.attendance_date,s.period_no FROM attendance_session_approvals a JOIN attendance_period_sessions s ON s.id=a.session_id JOIN classes c ON c.id=s.class_id
    WHERE a.status='PENDING' AND a.session_id IN (${ids.map(() => '?').join(',')})`).bind(...ids));
  const mine = rows.filter((r) => user.role === 'SUPER_ADMIN' || r.institution_id === user.institution_id);
  let notified = 0;
  for (const r of mine) {
    await env.DB.prepare(`UPDATE attendance_session_approvals SET status=?,decided_by=?,decided_at=CURRENT_TIMESTAMP,note=? WHERE session_id=? AND status='PENDING'`).bind(action, user.id, note, r.session_id).run();
    if (action === 'APPROVED') notified += await tellParents(env, r.session_id);
    else if (r.submitted_by) await env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,?,?,?,?,?,?)`)
      .bind(uuid('not'), r.submitted_by, r.institution_id, 'ATTENDANCE_RETURNED', 'Yoklama geri gönderildi', `${r.class_name} · ${r.attendance_date}${r.period_no ? ` · ${r.period_no}. ders` : ''}: ${note}`, '/attendance', 'ATTENDANCE_SESSION', r.session_id).run();
  }
  await env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,?,?,?,?)`).bind(uuid('aud'), user.id, user.institution_id, action === 'APPROVED' ? 'ATTENDANCE_APPROVED' : 'ATTENDANCE_RETURNED', 'ATTENDANCE_SESSION', mine[0]?.session_id || null, JSON.stringify({ count: mine.length, notified })).run();
  return json({ ok: true, decided: mine.length, notified, skipped: ids.length - mine.length });
}

export async function approvalStatus(env: Env, sessionId: string) {
  const r = await one<any>(env.DB.prepare('SELECT status,note,decided_at,notified_count FROM attendance_session_approvals WHERE session_id=?').bind(sessionId));
  return r ? { status: r.status, note: r.note || null, decidedAt: r.decided_at || null, notified: Number(r.notified_count || 0) } : null;
}

export async function handleAttendanceApproval(env: Env, user: AuthUser, request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== '/api/school/attendance/approvals') return null;
  if (request.method === 'GET') return pending(env, user, url);
  if (request.method === 'POST') return decide(request, env, user);
  return null;
}
