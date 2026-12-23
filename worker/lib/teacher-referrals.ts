/**
 * Öğretmenin rehbere bildirimi (owner, 1 Dec 2026): "rehbere bildir kısmı biraz öğrenci sayfası gibi olmuş, daha
 * öğretmenmiş gibi olmalı". A teacher picks a student of their own classes (or opens it from the student's card),
 * says what it is about, how pressing it is, what they saw and what they ask for, and follows it:
 * Gönderildi → Rehber aldı → Görüşüldü → Kapandı. Owner decision: only the guidance teacher and the school manager see
 * it, never the parent. The counsellor's notes and meeting summaries never reach the teacher; only a short reply the
 * counsellor writes for them.
 */
import type { AuthUser, Env } from '../types';
import { all, audit, json, one, uuid } from './db';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const TOPICS = ['ATTENDANCE', 'ACADEMIC', 'BEHAVIOR', 'PEER', 'FAMILY', 'HEALTH', 'OTHER'] as const;
export const PRIORITIES = ['NORMAL', 'HIGH', 'URGENT'] as const;
export const REQUESTS = ['MEET_STUDENT', 'MEET_PARENT', 'CLASS_ACTIVITY', 'ADVICE', 'INFO'] as const;
/** The counsellor's inbox keeps its own categories; a teacher topic files under the nearest one. */
export const CATEGORY_OF: Record<(typeof TOPICS)[number], string> = { ATTENDANCE: 'STUDY', ACADEMIC: 'STUDY', BEHAVIOR: 'WORRY', PEER: 'PEER_BULLYING', FAMILY: 'FAMILY', HEALTH: 'WORRY', OTHER: 'OTHER' };
export type Stage = 'SENT' | 'RECEIVED' | 'MET' | 'CLOSED';
export function stageOf(m: { status: string; met_at?: string | null; met?: number | null }): Stage {
  if (m.status === 'CLOSED') return 'CLOSED';
  if (m.met_at || Number(m.met || 0) > 0) return 'MET';
  return m.status === 'SEEN' ? 'RECEIVED' : 'SENT';
}
const MAX_PER_DAY = 20;

/** Students of the classes the teacher teaches now (substitute classes included). */
async function myStudents(env: Env, user: AuthUser) {
  return all<any>(env.DB.prepare(`SELECT DISTINCT s.id,s.first_name||' '||s.last_name name,c.id class_id,c.name class_name,e.student_number number FROM teacher_assignments ta
    JOIN student_enrollments e ON e.class_id=ta.class_id AND e.status='ACTIVE' JOIN student_entities s ON s.id=e.student_id JOIN classes c ON c.id=e.class_id
    WHERE ta.user_id=? AND ta.active=1 AND ta.institution_id=? ORDER BY c.grade_level,c.section,s.first_name,s.last_name`).bind(user.id, user.institution_id));
}

const listSql = (where: string) => `SELECT m.id,m.student_id,m.class_id,m.referral_topic topic,m.priority,m.request_kind request,m.body,m.status,m.urgent,m.created_at,m.feedback,m.feedback_at,m.met_at,
    s.first_name||' '||s.last_name student,c.name class_name,u.display_name teacher,
    (SELECT count(*) FROM guidance_meetings g WHERE g.source_message_id=m.id AND g.status='DONE') met,
    (SELECT min(g.scheduled_at) FROM guidance_meetings g WHERE g.source_message_id=m.id AND g.status='PLANNED') planned_at
  FROM guidance_messages m LEFT JOIN student_entities s ON s.id=m.student_id LEFT JOIN classes c ON c.id=m.class_id LEFT JOIN users u ON u.id=m.sender_user_id
  WHERE ${where} ORDER BY m.created_at DESC LIMIT 200`;
const view = (r: any, withBody = true) => ({ id: r.id, studentId: r.student_id, student: r.student, classId: r.class_id, className: r.class_name, teacher: r.teacher, topic: r.topic, priority: r.priority || 'NORMAL', request: r.request,
  ...(withBody ? { observation: r.body } : {}), stage: stageOf(r), plannedAt: r.planned_at || null, feedback: r.feedback || null, feedbackAt: r.feedback_at || null, createdAt: r.created_at });

async function list(env: Env, user: AuthUser) {
  if (user.role === 'TEACHER') {
    const [students, rows] = await Promise.all([myStudents(env, user), all<any>(env.DB.prepare(listSql(`m.sender_user_id=? AND m.sender_role='TEACHER'`)).bind(user.id))]);
    return json({ ok: true, students, referrals: rows.map((r) => view(r)) });
  }
  if (user.role === 'INSTITUTION_MANAGER') {
    const rows = await all<any>(env.DB.prepare(listSql(`m.institution_id=? AND m.sender_role='TEACHER' AND m.referral_topic IS NOT NULL`)).bind(user.institution_id));
    return json({ ok: true, students: [], referrals: rows.map((r) => view(r)) });
  }
  return fail(403, 'FORBIDDEN', 'Bu bölüm öğretmen ve kurum yöneticisi içindir.');
}

async function send(request: Request, env: Env, user: AuthUser) {
  if (user.role !== 'TEACHER' || !user.institution_id) return fail(403, 'FORBIDDEN', 'Rehbere bildirimi öğretmen gönderir.');
  const b = await request.json().catch(() => ({})) as any;
  const topic = TOPICS.includes(b?.topic) ? b.topic as (typeof TOPICS)[number] : null;
  const priority = PRIORITIES.includes(b?.priority) ? b.priority : 'NORMAL';
  const req = REQUESTS.includes(b?.request) ? b.request : null;
  const observation = text(b?.observation, 2000);
  if (!topic) return fail(400, 'VALIDATION_ERROR', 'Konu seçin.');
  if (!req) return fail(400, 'VALIDATION_ERROR', 'Rehberden ne istediğinizi seçin.');
  if (observation.length < 10) return fail(400, 'VALIDATION_ERROR', 'Gözleminizi birkaç cümleyle yazın.');
  const own = await one<any>(env.DB.prepare(`SELECT e.student_id,e.class_id FROM student_enrollments e JOIN teacher_assignments ta ON ta.class_id=e.class_id AND ta.user_id=? AND ta.active=1 WHERE e.student_id=? AND e.institution_id=? AND e.status='ACTIVE' LIMIT 1`).bind(user.id, text(b?.studentId, 80), user.institution_id));
  if (!own) return fail(403, 'FORBIDDEN', 'Yalnız derse girdiğiniz şubelerdeki öğrenciler için bildirim yapabilirsiniz.');
  const recent = await one<any>(env.DB.prepare(`SELECT count(*) n FROM guidance_messages WHERE sender_user_id=? AND created_at>=datetime('now','-1 day')`).bind(user.id));
  if (Number(recent?.n || 0) >= MAX_PER_DAY) return fail(429, 'TOO_MANY', 'Bugün çok bildirim gönderdiniz; acil bir durumsa rehber öğretmenle yüz yüze görüşün.');
  const { isUrgentMessage } = await import('./guidance-center');
  const category = CATEGORY_OF[topic];
  const urgent = priority === 'URGENT' || isUrgentMessage(category, observation) ? 1 : 0;
  const id = uuid('gms');
  await env.DB.prepare(`INSERT INTO guidance_messages(id,institution_id,class_id,student_id,sender_user_id,sender_role,anonymous,category,body,urgent,referral_topic,priority,request_kind) VALUES(?,?,?,?,?,'TEACHER',0,?,?,?,?,?,?)`)
    .bind(id, user.institution_id, own.class_id, own.student_id, user.id, category, observation, urgent, topic, priority, req).run();
  const counselors = await all<{ user_id: string }>(env.DB.prepare(`SELECT DISTINCT ta.user_id FROM teacher_assignments ta JOIN users u ON u.id=ta.user_id AND u.active=1 AND u.role='GUIDANCE_TEACHER'
    WHERE ta.institution_id=? AND ta.assignment_type='GUIDANCE' AND ta.active=1 AND (ta.class_id IS NULL OR ta.class_id=?)`).bind(user.institution_id, own.class_id));
  if (counselors.length) await env.DB.batch(counselors.map((c) => env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,?,?,?,?,?,?)`)
    .bind(uuid('ntf'), c.user_id, user.institution_id, 'GUIDANCE_MESSAGE', urgent ? 'Acil öğretmen bildirimi' : 'Öğretmenden bildirim', urgent ? 'Bir öğretmen acil olarak bir öğrenciyi bildirdi. Lütfen hemen bakın.' : 'Bir öğretmen bir öğrenciyle ilgili bildirim gönderdi.', '/', 'guidance_message', id)));
  await audit(env.DB, user.id, user.institution_id, 'TEACHER_REFERRAL_SENT', 'guidance_message', id, { topic, priority, request: req, urgent: !!urgent });
  return json({ ok: true, id, urgent: !!urgent, counselors: counselors.length }, 201);
}

/** The counsellor's short reply for the teacher, and "görüşüldü". Nothing else of the counsellor's work is shared. */
async function reply(request: Request, env: Env, user: AuthUser, id: string) {
  if (user.role !== 'GUIDANCE_TEACHER') return fail(403, 'FORBIDDEN', 'Bu işlemi rehber öğretmen yapar.');
  const { visibleMessageIds } = await import('./guidance-center');
  if (!(await visibleMessageIds(env, user)).includes(id)) return fail(404, 'NOT_FOUND', 'Bildirim bulunamadı.');
  const m = await one<any>(env.DB.prepare(`SELECT id,sender_user_id,sender_role,status,institution_id FROM guidance_messages WHERE id=? AND sender_role='TEACHER'`).bind(id));
  if (!m) return fail(404, 'NOT_FOUND', 'Bildirim bulunamadı.');
  const b = await request.json().catch(() => ({})) as any;
  const feedback = text(b?.feedback, 600);
  if (!feedback && !b?.met) return fail(400, 'VALIDATION_ERROR', 'Öğretmene kısa bir dönüş yazın ya da görüşüldü olarak işaretleyin.');
  await env.DB.batch([
    env.DB.prepare(`UPDATE guidance_messages SET feedback=coalesce(?,feedback),feedback_at=CASE WHEN ? IS NULL THEN feedback_at ELSE CURRENT_TIMESTAMP END,met_at=CASE WHEN ? THEN coalesce(met_at,CURRENT_TIMESTAMP) ELSE met_at END,status=CASE WHEN status='NEW' THEN 'SEEN' ELSE status END,handled_by=?,handled_at=CURRENT_TIMESTAMP WHERE id=?`)
      .bind(feedback || null, feedback || null, b?.met ? 1 : 0, user.id, id),
    ...(m.sender_user_id ? [env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,?,?,?,?,?,?)`)
      .bind(uuid('ntf'), m.sender_user_id, m.institution_id, 'GUIDANCE_REFERRAL_REPLY', 'Rehberden dönüş', b?.met ? 'Bildirdiğiniz öğrenciyle görüşüldü.' : 'Rehber öğretmen bildiriminize dönüş yaptı.', '/rehberime-yaz', 'guidance_message', id)] : []),
  ]);
  await audit(env.DB, user.id, user.institution_id, 'TEACHER_REFERRAL_REPLY', 'guidance_message', id, { met: !!b?.met, feedback: !!feedback });
  return json({ ok: true });
}

export async function handleReferrals(request: Request, env: Env, user: AuthUser, path: string): Promise<Response | null> {
  if (path === '/api/guidance-center/referrals') return request.method === 'GET' ? list(env, user) : request.method === 'POST' ? send(request, env, user) : fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
  const m = path.match(/^\/api\/guidance-center\/referrals\/([^/]+)\/reply$/);
  if (m && request.method === 'POST') return reply(request, env, user, decodeURIComponent(m[1]));
  return null;
}
