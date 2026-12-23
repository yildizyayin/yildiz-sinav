/**
 * Etüt takvimi (owner, 1 Dec 2026 — priority "raporlar": etüt grupları takvimlerde). A support group (etüt, kurs, ek
 * ders) meets on a weekday at a time. It appears in the calendars of its teacher, the manager and its students; its
 * teacher marks who came; the manager sees attendance and whether the outcome moved since the group started.
 */
import type { AuthUser, Env } from '../types';
import { all, audit, json, one } from './db';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
export const DAYS = ['', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const istanbulToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const okDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(`${d}T12:00:00Z`));
const isoDay = (d: string) => { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); return w === 0 ? 7 : w; };
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

export type Schedule = { weekday: number; startTime: string; duration: number; startsOn: string; endsOn: string | null; place: string | null };
/** Reads the weekly day and time; returns null when none was given, or an error message. */
export function readSchedule(b: any, today = istanbulToday()): Schedule | null | { error: string } {
  if (b?.weekday == null && !b?.startTime) return null;
  const weekday = Number(b.weekday), duration = Number(b.duration ?? 40);
  const startTime = String(b.startTime || '');
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) return { error: 'Haftanın gününü seçin.' };
  const m = startTime.match(/^(\d{2}):(\d{2})$/);
  if (!m || Number(m[1]) < 7 || Number(m[1]) > 22 || Number(m[2]) > 59) return { error: 'Saat 07:00 ile 22:59 arasında olmalı.' };
  if (!Number.isInteger(duration) || duration < 15 || duration > 240) return { error: 'Süre 15 ile 240 dakika arasında olmalı.' };
  const startsOn = okDate(b.startsOn) ? b.startsOn : today;
  const endsOn = b.endsOn ? (okDate(b.endsOn) ? b.endsOn : null) : null;
  if (b.endsOn && !endsOn) return { error: 'Bitiş tarihi geçersiz.' };
  if (endsOn && endsOn < startsOn) return { error: 'Bitiş tarihi başlangıçtan önce olamaz.' };
  if (endsOn && Date.parse(endsOn) - Date.parse(startsOn) > 366 * 86400000) return { error: 'Bir grup en fazla bir yıl sürebilir.' };
  const place = String(b.place || '').trim().slice(0, 60) || null;
  return { weekday, startTime, duration, startsOn, endsOn, place };
}
export const scheduleText = (s: { weekday?: number | null; start_time?: string | null; duration_minutes?: number | null; place?: string | null }) =>
  s.weekday && s.start_time ? `${DAYS[s.weekday]} ${s.start_time.replace(':', '.')}${s.duration_minutes ? ` · ${s.duration_minutes} dk` : ''}${s.place ? ` · ${s.place}` : ''}` : '';

/** Meeting days of a group between from (inclusive) and to (exclusive). */
export function sessionDates(g: { weekday: number | null; starts_on: string | null; ends_on: string | null; closed_at?: string | null }, from: string, to: string) {
  if (!g.weekday) return [] as string[];
  let d = from < (g.starts_on || from) ? g.starts_on! : from;
  const shift = (g.weekday - isoDay(d) + 7) % 7; d = addDays(d, shift);
  const out: string[] = []; const last = [to, g.ends_on ? addDays(g.ends_on, 1) : null, g.closed_at ? addDays(String(g.closed_at).slice(0, 10), 1) : null].filter(Boolean).sort()[0] as string;
  for (; d < last && out.length < 60; d = addDays(d, 7)) out.push(d);
  return out;
}
/** The next meeting day from today, or null. */
export const nextSession = (g: any, today = istanbulToday()) => sessionDates(g, today, addDays(today, 400))[0] || null;

/** Calendar rows for support groups the user may see: the manager all, the teacher their own, students and parents theirs. */
export async function supportCalendar(env: Env, user: AuthUser, from: string, to: string) {
  if (!user.institution_id || user.role === 'SUPER_ADMIN') return [];
  const who = user.role === 'INSTITUTION_MANAGER' ? { sql: '1=1', p: [] as unknown[] }
    : user.role === 'TEACHER' || user.role === 'GUIDANCE_TEACHER' ? { sql: 'g.teacher_user_id=?', p: [user.id] }
      : user.role === 'STUDENT' ? { sql: 'EXISTS(SELECT 1 FROM support_group_students s WHERE s.group_id=g.id AND s.student_id=?)', p: [user.student_id || ''] }
        : user.role === 'PARENT' ? { sql: 'EXISTS(SELECT 1 FROM support_group_students s JOIN parent_student_links l ON l.student_id=s.student_id AND l.parent_user_id=? AND l.active=1 WHERE s.group_id=g.id)', p: [user.id] }
          : null;
  if (!who) return [];
  const rows = await all<any>(env.DB.prepare(`SELECT g.* FROM support_groups g WHERE g.institution_id=? AND g.status='ACTIVE' AND g.weekday IS NOT NULL AND (${who.sql}) LIMIT 100`).bind(user.institution_id, ...who.p)).catch(() => [] as any[]);
  const KIND: Record<string, string> = { ETUT: 'Etüt', KURS: 'Kurs', EK_DERS: 'Ek ders' };
  const staff = ['INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER'].includes(user.role);
  return rows.flatMap((g) => sessionDates(g, from, to).map((d) => {
    const start = Date.parse(`${d}T${g.start_time}:00+03:00`);
    return { id: `support:${g.id}`, occurrenceId: `support:${g.id}:${d}`, kind: 'STUDY', title: `${KIND[g.kind] || 'Etüt'}: ${g.title}`, description: g.place ? `Yer: ${g.place}` : null,
      starts_at: new Date(start).toISOString(), ends_at: new Date(start + (g.duration_minutes || 40) * 60000).toISOString(), status: 'PLANNED', source: 'SUPPORT', url: staff ? '/etutlerim' : '/calendar', editable: false };
  }));
}

/** Teacher: own groups, each with members and the attendance of a day (default: today or the latest meeting). */
async function mine(env: Env, user: AuthUser, url: URL) {
  const where = user.role === 'INSTITUTION_MANAGER' ? 'g.institution_id=?' : 'g.teacher_user_id=?';
  const groups = await all<any>(env.DB.prepare(`SELECT g.*,o.code outcome_code,o.title outcome_title FROM support_groups g LEFT JOIN outcomes o ON o.id=g.outcome_id WHERE ${where} AND g.status='ACTIVE' ORDER BY g.weekday,g.start_time LIMIT 60`).bind(user.role === 'INSTITUTION_MANAGER' ? user.institution_id : user.id));
  const today = istanbulToday();
  const out = [];
  for (const g of groups) {
    const past = sessionDates(g, addDays(today, -56), addDays(today, 1));
    const day = okDate(url.searchParams.get('date')) ? url.searchParams.get('date')! : past.includes(today) ? today : past[past.length - 1] || null;
    const students = await all<any>(env.DB.prepare(`SELECT s.id,s.first_name||' '||s.last_name name,c.name class_name,a.present FROM support_group_students gs JOIN student_entities s ON s.id=gs.student_id
      LEFT JOIN student_enrollments e ON e.student_id=s.id AND e.status='ACTIVE' LEFT JOIN classes c ON c.id=e.class_id
      LEFT JOIN support_group_attendance a ON a.group_id=gs.group_id AND a.student_id=s.id AND a.session_date=? WHERE gs.group_id=? ORDER BY s.first_name,s.last_name`).bind(day || '', g.id));
    out.push({ id: g.id, title: g.title, kind: g.kind, schedule: scheduleText(g) || g.schedule_text || null, outcome: g.outcome_id ? { code: g.outcome_code, title: g.outcome_title } : null,
      today: past.includes(today), day, next: nextSession(g, today), pastDays: past.slice(-8).reverse(), taken: students.some((s) => s.present != null),
      students: students.map((s) => ({ id: s.id, name: s.name, className: s.class_name, present: s.present == null ? null : Boolean(s.present) })) });
  }
  return json({ ok: true, today, groups: out });
}

async function takeAttendance(request: Request, env: Env, user: AuthUser, id: string) {
  const g = await one<any>(env.DB.prepare('SELECT * FROM support_groups WHERE id=? AND institution_id=?').bind(id, user.institution_id));
  if (!g || (user.role !== 'INSTITUTION_MANAGER' && g.teacher_user_id !== user.id)) return fail(404, 'NOT_FOUND', 'Grup bulunamadı.');
  if (g.status !== 'ACTIVE') return fail(409, 'CLOSED', 'Bu grup kapandı.');
  const b: any = await request.json().catch(() => ({}));
  const date = String(b?.date || ''); const today = istanbulToday();
  if (!okDate(date) || date > today) return fail(400, 'VALIDATION_ERROR', 'Yoklama bugün ya da geçmiş bir etüt günü için alınır.');
  if (g.weekday && !sessionDates(g, date, addDays(date, 1)).length) return fail(400, 'NOT_A_SESSION_DAY', 'Bu tarih grubun etüt günü değil.');
  const members = (await all<any>(env.DB.prepare('SELECT student_id FROM support_group_students WHERE group_id=?').bind(id))).map((r) => r.student_id);
  const present = new Set<string>(Array.isArray(b?.present) ? b.present.map(String) : []);
  if ([...present].some((s) => !members.includes(s))) return fail(400, 'VALIDATION_ERROR', 'Gruba kayıtlı olmayan öğrenci işaretlenemez.');
  await env.DB.batch(members.map((s) => env.DB.prepare(`INSERT INTO support_group_attendance(group_id,session_date,student_id,present,recorded_by) VALUES(?,?,?,?,?)
    ON CONFLICT(group_id,session_date,student_id) DO UPDATE SET present=excluded.present,recorded_by=excluded.recorded_by,recorded_at=CURRENT_TIMESTAMP`).bind(id, date, s, present.has(s) ? 1 : 0, user.id)));
  await audit(env.DB, user.id, user.institution_id, 'SUPPORT_ATTENDANCE_SAVED', 'support_group', id, { date, present: present.size, members: members.length });
  return json({ ok: true, present: present.size, absent: members.length - present.size });
}

/** For the manager's group list: meetings held, attendance rate, and the outcome before the group and now. */
export async function groupReport(env: Env, g: any) {
  const att = await one<any>(env.DB.prepare(`SELECT count(DISTINCT session_date) sessions,round(avg(present)*100) rate FROM support_group_attendance WHERE group_id=?`).bind(g.id));
  let before: number | null = null, after: number | null = null;
  if (g.outcome_id) {
    const r = await one<any>(env.DB.prepare(`WITH m AS (SELECT student_id FROM support_group_students WHERE group_id=?),
      res AS (SELECT r.student_id,r.success_rate,coalesce(x.exam_date,x.created_at) d FROM outcome_results r JOIN exams x ON x.id=r.exam_id JOIN m ON m.student_id=r.student_id WHERE r.outcome_id=?)
      SELECT (SELECT round(avg(success_rate)*100) FROM res WHERE d<?) before,(SELECT round(avg(success_rate)*100) FROM res WHERE d>=?) after`).bind(g.id, g.outcome_id, g.created_at, g.created_at));
    before = r?.before ?? null; after = r?.after ?? null;
  }
  return { sessions: Number(att?.sessions || 0), attendanceRate: att?.rate == null ? null : Number(att.rate), outcomeBefore: before, outcomeAfter: after };
}

export async function handleEtut(request: Request, env: Env, user: AuthUser, url: URL): Promise<Response | null> {
  if (!url.pathname.startsWith('/api/v2/etut/')) return null;
  if (!['TEACHER', 'GUIDANCE_TEACHER', 'INSTITUTION_MANAGER'].includes(user.role) || !user.institution_id) return fail(403, 'FORBIDDEN', 'Etüt yoklamasını grubun öğretmeni alır.');
  if (url.pathname === '/api/v2/etut/mine' && request.method === 'GET') return mine(env, user, url);
  const m = url.pathname.match(/^\/api\/v2\/etut\/([^/]+)\/attendance$/);
  if (m && request.method === 'POST') return takeAttendance(request, env, user, decodeURIComponent(m[1]));
  return fail(404, 'NOT_FOUND', 'İşlem bulunamadı.');
}
