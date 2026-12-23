/**
 * Destek (owner, 30 Nov 2026): which students of this institution are still developing an outcome in recent exams,
 * and the etüt / course / extra-lesson groups the institution sets up for them.
 *
 * Who: the institution manager (own institution) and the super admin. Students are this institution's active
 * enrollments in its active season only; a teacher picked for a group must belong to the same institution.
 */
import type { AuthUser, Env } from '../types';
import { all, audit, json, one, uuid } from './db';
import { groupReport, nextSession, readSchedule, scheduleText } from './support-schedule';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const KINDS = ['ETUT', 'KURS', 'EK_DERS'] as const;
/** Results newer than this many days count; a student counts for an outcome when the latest result is weak. */
export const SUPPORT_WINDOW_DAYS = 120;
export const WEAK_RATE = 0.5;

function institutionOf(user: AuthUser, url: URL) {
  return user.role === 'SUPER_ADMIN' ? url.searchParams.get('institutionId') || user.institution_id || null : user.institution_id || null;
}

export async function handleSupport(request: Request, env: Env, user: AuthUser, url: URL): Promise<Response | null> {
  const p = url.pathname;
  if (!p.startsWith('/api/v2/support/')) return null;
  if (user.role !== 'SUPER_ADMIN' && user.role !== 'INSTITUTION_MANAGER') return fail(403, 'FORBIDDEN', 'Destek gruplarını kurum yöneticisi kurar.');
  const inst = institutionOf(user, url);
  if (!inst) return fail(400, 'INSTITUTION_REQUIRED', 'Kurum seçilmelidir.');
  if (p === '/api/v2/support/needs' && request.method === 'GET') return needs(env, inst, url);
  if (p === '/api/v2/support/groups' && request.method === 'GET') return groups(env, inst);
  if (p === '/api/v2/support/groups' && request.method === 'POST') return createGroup(request, env, user, inst);
  const close = p.match(/^\/api\/v2\/support\/groups\/([^/]+)\/close$/);
  if (close && request.method === 'POST') return closeGroup(env, user, inst, close[1]);
  const sched = p.match(/^\/api\/v2\/support\/groups\/([^/]+)\/schedule$/);
  if (sched && request.method === 'POST') return setSchedule(request, env, user, inst, sched[1]);
  return fail(404, 'NOT_FOUND', 'İşlem bulunamadı.');
}

/** The active students of the institution's active season, with their class. */
const ACTIVE_STUDENTS = `SELECT e.student_id,e.class_id,c.name class_name,c.grade_level,s.first_name,s.last_name FROM student_enrollments e
  JOIN student_entities s ON s.id=e.student_id AND s.status='ACTIVE' JOIN institution_seasons se ON se.id=e.season_id AND se.status='ACTIVE'
  LEFT JOIN classes c ON c.id=e.class_id WHERE e.institution_id=? AND e.status='ACTIVE'`;

async function needs(env: Env, inst: string, url: URL) {
  const grade = Number(url.searchParams.get('grade')) || null;
  const rows = await all<any>(env.DB.prepare(`WITH st AS (${ACTIVE_STUDENTS}),
    latest AS (SELECT r.student_id,r.outcome_id,r.success_rate,r.mastery_status,ROW_NUMBER() OVER (PARTITION BY r.student_id,r.outcome_id ORDER BY coalesce(x.exam_date,x.created_at) DESC) n
      FROM outcome_results r JOIN exams x ON x.id=r.exam_id JOIN st ON st.student_id=r.student_id
      WHERE coalesce(x.exam_date,x.created_at)>=date('now','-${SUPPORT_WINDOW_DAYS} days'))
    SELECT l.outcome_id,o.code,o.title,o.grade_level outcome_grade,sb.name subject_name,st.student_id,st.first_name,st.last_name,st.class_id,st.class_name,st.grade_level,l.success_rate
    FROM latest l JOIN st ON st.student_id=l.student_id JOIN outcomes o ON o.id=l.outcome_id LEFT JOIN subjects sb ON sb.id=o.subject_id
    WHERE l.n=1 AND l.mastery_status='DEVELOPING' AND l.success_rate<? ${grade ? 'AND st.grade_level=?' : ''}
    ORDER BY o.code,st.class_name,st.last_name LIMIT 3000`).bind(inst, WEAK_RATE, ...(grade ? [grade] : [])));
  const map = new Map<string, any>();
  for (const r of rows) {
    if (!map.has(r.outcome_id)) map.set(r.outcome_id, { outcomeId: r.outcome_id, code: r.code, title: r.title, subject: r.subject_name || null, gradeLevel: r.outcome_grade ?? r.grade_level ?? null, students: [] as any[] });
    map.get(r.outcome_id).students.push({ id: r.student_id, name: `${r.first_name || ''} ${r.last_name || ''}`.trim(), classId: r.class_id, className: r.class_name || null, rate: Math.round(Number(r.success_rate) * 100) });
  }
  const outcomes = [...map.values()].sort((a, b) => b.students.length - a.students.length).slice(0, 60);
  const teachers = await all<any>(env.DB.prepare(`SELECT id,display_name FROM users WHERE institution_id=? AND active=1 AND role IN ('TEACHER','GUIDANCE_TEACHER') ORDER BY display_name`).bind(inst));
  return json({ ok: true, windowDays: SUPPORT_WINDOW_DAYS, outcomes, teachers: teachers.map((t) => ({ id: t.id, name: t.display_name })) });
}

async function groups(env: Env, inst: string) {
  const rows = await all<any>(env.DB.prepare(`SELECT g.*,u.display_name teacher_name,o.code outcome_code,o.title outcome_title,(SELECT count(*) FROM support_group_students s WHERE s.group_id=g.id) student_count
    FROM support_groups g LEFT JOIN users u ON u.id=g.teacher_user_id LEFT JOIN outcomes o ON o.id=g.outcome_id WHERE g.institution_id=? ORDER BY g.status,g.created_at DESC LIMIT 200`).bind(inst));
  const extra = new Map<string, any>();
  for (const g of rows.filter((x) => x.status === 'ACTIVE').slice(0, 60)) extra.set(g.id, { weekday: g.weekday, startTime: g.start_time, duration: g.duration_minutes, place: g.place, startsOn: g.starts_on, endsOn: g.ends_on, next: nextSession(g), report: await groupReport(env, g) });
  return json({ ok: true, groups: rows.map((g) => ({ ...(extra.get(g.id) || {}), id: g.id, title: g.title, kind: g.kind, status: g.status, schedule: g.schedule_text, teacherName: g.teacher_name || null, outcome: g.outcome_id ? { code: g.outcome_code, title: g.outcome_title } : null, studentCount: Number(g.student_count || 0), createdAt: g.created_at })) });
}

async function createGroup(request: Request, env: Env, user: AuthUser, inst: string) {
  const b: any = await request.json().catch(() => null);
  if (!b) return fail(400, 'INVALID_BODY', 'İstek okunamadı.');
  const title = String(b.title || '').trim(), kind = String(b.kind || 'ETUT'), schedule = String(b.schedule || '').trim();
  if (title.length < 3 || title.length > 120) return fail(400, 'TITLE_REQUIRED', 'Grubun adını yazın (3–120 karakter).');
  if (!(KINDS as readonly string[]).includes(kind)) return fail(400, 'INVALID_KIND', 'Tür etüt, kurs ya da ek ders olmalı.');
  if (schedule.length > 120) return fail(400, 'SCHEDULE_TOO_LONG', 'Gün ve saat en çok 120 karakter.');
  const plan = readSchedule(b);
  if (plan && 'error' in plan) return fail(400, 'INVALID_SCHEDULE', plan.error);
  const ids: string[] = Array.isArray(b.studentIds) ? [...new Set<string>(b.studentIds.map((x: unknown) => String(x)))] : [];
  if (!ids.length || ids.length > 200) return fail(400, 'STUDENTS_REQUIRED', 'Gruba 1–200 öğrenci seçin.');
  if (b.teacherUserId && !(await one(env.DB.prepare(`SELECT 1 x FROM users WHERE id=? AND institution_id=? AND active=1 AND role IN ('TEACHER','GUIDANCE_TEACHER')`).bind(b.teacherUserId, inst))))
    return fail(400, 'TEACHER_NOT_IN_INSTITUTION', 'Seçilen öğretmen bu kurumda değil.');
  if (b.outcomeId && !(await one(env.DB.prepare('SELECT 1 x FROM outcomes WHERE id=?').bind(b.outcomeId)))) return fail(400, 'OUTCOME_NOT_FOUND', 'Kazanım bulunamadı.');
  const mine = new Set<string>();
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const rows = await all<any>(env.DB.prepare(`SELECT st.student_id FROM (${ACTIVE_STUDENTS}) st WHERE st.student_id IN (${part.map(() => '?').join(',')})`).bind(inst, ...part));
    for (const r of rows) mine.add(r.student_id);
  }
  if (mine.size !== ids.length) return fail(400, 'STUDENT_NOT_IN_INSTITUTION', 'Seçilen öğrencilerden biri bu kurumun aktif öğrencisi değil.');
  const id = uuid('sgr');
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO support_groups(id,institution_id,title,kind,outcome_id,teacher_user_id,schedule_text,created_by,weekday,start_time,duration_minutes,starts_on,ends_on,place) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(id, inst, title, kind, b.outcomeId || null, b.teacherUserId || null, schedule || (plan ? scheduleText({ weekday: plan.weekday, start_time: plan.startTime, duration_minutes: plan.duration, place: plan.place }) : '') || null, user.id,
        plan?.weekday ?? null, plan?.startTime ?? null, plan?.duration ?? null, plan?.startsOn ?? null, plan?.endsOn ?? null, plan?.place ?? null),
    ...ids.map((s) => env.DB.prepare('INSERT INTO support_group_students(group_id,student_id) VALUES(?,?)').bind(id, s)),
  ]);
  await audit(env.DB, user.id, inst, 'SUPPORT_GROUP_CREATED', 'support_group', id, { kind, students: ids.length, outcomeId: b.outcomeId || null });
  return json({ ok: true, id, students: ids.length }, 201);
}

/** Gives an existing group its weekly day and time (owner, 1 Dec 2026: etüt takvimi). */
async function setSchedule(request: Request, env: Env, user: AuthUser, inst: string, id: string) {
  const g = await one<any>(env.DB.prepare('SELECT id,status FROM support_groups WHERE id=? AND institution_id=?').bind(id, inst));
  if (!g) return fail(404, 'NOT_FOUND', 'Grup bulunamadı.');
  const b: any = await request.json().catch(() => ({}));
  const plan = readSchedule(b);
  if (!plan) return fail(400, 'INVALID_SCHEDULE', 'Gün ve saati seçin.');
  if ('error' in plan) return fail(400, 'INVALID_SCHEDULE', plan.error);
  if (b.teacherUserId && !(await one(env.DB.prepare(`SELECT 1 x FROM users WHERE id=? AND institution_id=? AND active=1 AND role IN ('TEACHER','GUIDANCE_TEACHER')`).bind(b.teacherUserId, inst)))) return fail(400, 'TEACHER_NOT_IN_INSTITUTION', 'Seçilen öğretmen bu kurumda değil.');
  await env.DB.prepare(`UPDATE support_groups SET weekday=?,start_time=?,duration_minutes=?,starts_on=?,ends_on=?,place=?,schedule_text=?,teacher_user_id=coalesce(?,teacher_user_id) WHERE id=?`)
    .bind(plan.weekday, plan.startTime, plan.duration, plan.startsOn, plan.endsOn, plan.place, scheduleText({ weekday: plan.weekday, start_time: plan.startTime, duration_minutes: plan.duration, place: plan.place }), b.teacherUserId || null, id).run();
  await audit(env.DB, user.id, inst, 'SUPPORT_GROUP_SCHEDULED', 'support_group', id, { weekday: plan.weekday, startTime: plan.startTime });
  return json({ ok: true });
}

async function closeGroup(env: Env, user: AuthUser, inst: string, id: string) {
  const g = await one<any>(env.DB.prepare('SELECT id,status FROM support_groups WHERE id=? AND institution_id=?').bind(id, inst));
  if (!g) return fail(404, 'NOT_FOUND', 'Grup bulunamadı.');
  if (g.status === 'CLOSED') return json({ ok: true, alreadyClosed: true });
  await env.DB.prepare(`UPDATE support_groups SET status='CLOSED',closed_at=CURRENT_TIMESTAMP WHERE id=?`).bind(id).run();
  await audit(env.DB, user.id, inst, 'SUPPORT_GROUP_CLOSED', 'support_group', id, {});
  return json({ ok: true });
}
