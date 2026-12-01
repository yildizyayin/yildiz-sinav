/**
 * Öğretmen atamaları (owner, 1 Dec 2026): "bir matematik öğretmeni 1'den 12'ye kadar sınıflara girebilir, hem matematik
 * hem fizik dersine girebilir ya da sadece 5/A ve 7/C matematiğe girebilir … öğretmen izin aldı, başka öğretmen 1 ya da
 * 5 defaya mahsus o derse girdi, öğretmen o sınıftan alınıp başka sınıflara atandı ya da okuldan tamamen gitti."
 *
 * Kararlar (owner): vekil süresi "sadece bugün / tarih aralığı / X ders"; izindeki öğretmen şubesini görmeye devam eder;
 * okuldan ayrılan öğretmenin hesabı dondurulur, silinmez.
 *
 * Every permission check in ANUNEX reads teacher_assignments.active, so this module only opens and closes those rows
 * (with dates, a reason and who covered for whom); the rest of the system follows on its own.
 */
import type { AuthUser, Env } from '../types';
import { all, audit, json, one, uuid } from './db';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const okDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
export const MAX_SUBSTITUTE_DAYS = 120;
export const MAX_SUBSTITUTE_LESSONS = 50;

export function istanbulToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function daysBetween(a: string, b: string) { return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000); }

export type SubstituteMode = 'TODAY' | 'RANGE' | 'LESSONS';
/** Turns the manager's choice into dates and a lesson limit, or an error message. */
export function substituteWindow(b: { mode?: unknown; startsOn?: unknown; endsOn?: unknown; lessonLimit?: unknown }, today: string):
  { startsOn: string; endsOn: string | null; lessonLimit: number | null } | { error: string } {
  if (b.mode === 'TODAY') return { startsOn: today, endsOn: today, lessonLimit: null };
  if (b.mode === 'RANGE') {
    if (!okDate(b.startsOn) || !okDate(b.endsOn)) return { error: 'Başlangıç ve bitiş tarihi seçilmelidir.' };
    if (b.endsOn < b.startsOn) return { error: 'Bitiş tarihi başlangıçtan önce olamaz.' };
    if (b.endsOn < today) return { error: 'Geçmiş bir tarih aralığı için vekil atanamaz.' };
    if (daysBetween(b.startsOn, b.endsOn) > MAX_SUBSTITUTE_DAYS) return { error: `Vekillik en fazla ${MAX_SUBSTITUTE_DAYS} gün olabilir. Daha uzun süreler için dersi kalıcı olarak atayın.` };
    return { startsOn: b.startsOn < today ? today : b.startsOn, endsOn: b.endsOn, lessonLimit: null };
  }
  if (b.mode === 'LESSONS') {
    const n = Number(b.lessonLimit);
    if (!Number.isInteger(n) || n < 1 || n > MAX_SUBSTITUTE_LESSONS) return { error: `Ders sayısı 1 ile ${MAX_SUBSTITUTE_LESSONS} arasında olmalıdır.` };
    return { startsOn: okDate(b.startsOn) && b.startsOn > today ? b.startsOn : today, endsOn: null, lessonLimit: n };
  }
  return { error: 'Vekillik süresi seçilmelidir.' };
}

/** Wanted vs. current classes of one subject: what to open and what to close. */
export function planDiff(current: { id: string; classId: string }[], wanted: string[]) {
  const want = new Set(wanted), have = new Set(current.map((r) => r.classId));
  return { add: [...want].filter((c) => !have.has(c)), close: current.filter((r) => !want.has(r.classId)).map((r) => r.id) };
}

/** Opens substitutions whose day came, closes the ones whose day or lesson count ran out. Cheap; safe to call often. */
export async function syncStaffing(env: Env, today = istanbulToday()) {
  const r1 = await env.DB.prepare(`UPDATE teacher_assignments SET active=1,pending=0 WHERE pending=1 AND ended_at IS NULL AND starts_on<=?`).bind(today).run();
  const r2 = await env.DB.prepare(`UPDATE teacher_assignments SET active=0,pending=0,ended_at=CURRENT_TIMESTAMP,end_reason='EXPIRED' WHERE ended_at IS NULL AND ends_on IS NOT NULL AND ends_on<?`).bind(today).run();
  // "X ders": closes the day after the Xth lesson, so the substitute can still fix that day's attendance.
  const r3 = await env.DB.prepare(`UPDATE teacher_assignments SET active=0,ended_at=CURRENT_TIMESTAMP,end_reason='LIMIT'
    WHERE active=1 AND ended_at IS NULL AND role_kind='SUBSTITUTE' AND lesson_limit IS NOT NULL
      AND (SELECT count(*) FROM attendance_period_sessions s WHERE s.created_by=teacher_assignments.user_id AND s.class_id=teacher_assignments.class_id
           AND s.session_type='PERIOD' AND (teacher_assignments.subject_id IS NULL OR s.subject_id=teacher_assignments.subject_id)
           AND s.attendance_date>=coalesce(teacher_assignments.starts_on,'0000') AND s.attendance_date<?)>=lesson_limit`).bind(today).run();
  return Number(r1.meta?.changes || 0) + Number(r2.meta?.changes || 0) + Number(r3.meta?.changes || 0);
}

const lessonsUsedSql = `(SELECT count(*) FROM attendance_period_sessions s WHERE s.created_by=ta.user_id AND s.class_id=ta.class_id AND s.session_type='PERIOD'
  AND (ta.subject_id IS NULL OR s.subject_id=ta.subject_id) AND s.attendance_date>=coalesce(ta.starts_on,'0000'))`;

async function scope(env: Env, user: AuthUser, url: URL, bodyInstitution?: unknown) {
  if (!['SUPER_ADMIN', 'INSTITUTION_MANAGER'].includes(user.role)) return null;
  const institutionId = user.role === 'SUPER_ADMIN' ? String(bodyInstitution || url.searchParams.get('institutionId') || '') : String(user.institution_id || '');
  if (!institutionId) return null;
  if (user.role === 'SUPER_ADMIN' && !(await one(env.DB.prepare('SELECT id FROM institutions WHERE id=?').bind(institutionId)))) return null;
  return institutionId;
}

async function seasonOf(env: Env, institutionId: string, seasonId?: unknown) {
  return seasonId
    ? one<any>(env.DB.prepare('SELECT id,academic_year,status FROM institution_seasons WHERE id=? AND institution_id=?').bind(String(seasonId), institutionId))
    : one<any>(env.DB.prepare(`SELECT id,academic_year,status FROM institution_seasons WHERE institution_id=? ORDER BY CASE status WHEN 'ACTIVE' THEN 0 ELSE 1 END, academic_year DESC LIMIT 1`).bind(institutionId));
}

async function staffMember(env: Env, institutionId: string, id: string, activeOnly = true) {
  return one<any>(env.DB.prepare(`SELECT id,display_name,role,active FROM users WHERE id=? AND institution_id=? AND role IN ('TEACHER','GUIDANCE_TEACHER')${activeOnly ? ' AND active=1' : ''}`).bind(id, institutionId));
}

function notify(env: Env, to: string, institutionId: string, type: string, title: string, body: string, url = '/') {
  return env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,?,?,?,?,?,?)`)
    .bind(uuid('not'), to, institutionId, type, title, body, url, 'USER', to);
}

/** Slots (class + subject) a teacher left behind that nobody teaches now. */
async function openSlots(env: Env, institutionId: string, seasonId: string) {
  return all<any>(env.DB.prepare(`
    SELECT ta.class_id classId,c.name className,c.grade_level gradeLevel,ta.subject_id subjectId,coalesce(s.name,'Rehberlik') subjectName,ta.assignment_type type,
           u.display_name lastTeacher,ta.end_reason endReason,max(ta.ended_at) endedAt
    FROM teacher_assignments ta JOIN classes c ON c.id=ta.class_id AND c.active=1 JOIN users u ON u.id=ta.user_id LEFT JOIN subjects s ON s.id=ta.subject_id
    WHERE ta.institution_id=? AND ta.season_id=? AND ta.role_kind='REGULAR' AND ta.ended_at IS NOT NULL AND ta.end_reason IN ('MANUAL','MOVED','LEFT')
      AND NOT EXISTS(SELECT 1 FROM teacher_assignments x WHERE x.class_id=ta.class_id AND x.assignment_type=ta.assignment_type AND coalesce(x.subject_id,'')=coalesce(ta.subject_id,'')
                     AND x.role_kind='REGULAR' AND (x.active=1 OR x.pending=1))
    GROUP BY ta.class_id,ta.subject_id,ta.assignment_type
    ORDER BY c.grade_level,c.section,subjectName LIMIT 200`).bind(institutionId, seasonId));
}

async function overview(env: Env, institutionId: string, url: URL) {
  await syncStaffing(env);
  const season = await seasonOf(env, institutionId, url.searchParams.get('seasonId'));
  const seasons = await all<any>(env.DB.prepare('SELECT id,academic_year,status FROM institution_seasons WHERE institution_id=? ORDER BY academic_year DESC').bind(institutionId));
  if (!season) return json({ ok: true, season: null, seasons, classes: [], subjects: [], teachers: [], openSlots: [], substitutes: [], history: [] });
  const today = istanbulToday();
  const [classes, subjects, teachers, rows, open, history] = await Promise.all([
    all<any>(env.DB.prepare(`SELECT id,name,grade_level gradeLevel,section FROM classes WHERE institution_id=? AND season_id=? AND active=1 ORDER BY grade_level,section`).bind(institutionId, season.id)),
    all<any>(env.DB.prepare(`SELECT id,code,name FROM subjects WHERE active=1 ORDER BY name`)),
    all<any>(env.DB.prepare(`SELECT id,display_name name,role,active FROM users WHERE institution_id=? AND role IN ('TEACHER','GUIDANCE_TEACHER') ORDER BY active DESC,display_name`).bind(institutionId)),
    all<any>(env.DB.prepare(`SELECT ta.id,ta.user_id userId,ta.class_id classId,ta.subject_id subjectId,ta.assignment_type type,ta.role_kind kind,ta.substitute_for_user_id forUserId,
        su.display_name forName,ta.starts_on startsOn,ta.ends_on endsOn,ta.lesson_limit lessonLimit,ta.pending,${lessonsUsedSql} lessonsUsed
      FROM teacher_assignments ta LEFT JOIN users su ON su.id=ta.substitute_for_user_id
      WHERE ta.institution_id=? AND ta.season_id=? AND (ta.active=1 OR ta.pending=1)`).bind(institutionId, season.id)),
    openSlots(env, institutionId, season.id),
    all<any>(env.DB.prepare(`SELECT ta.id,u.display_name teacher,c.name className,coalesce(s.name,'Rehberlik') subjectName,ta.role_kind kind,su.display_name forName,
        coalesce(ta.starts_on,substr(ta.created_at,1,10)) startsOn,substr(ta.ended_at,1,10) endedOn,ta.end_reason endReason
      FROM teacher_assignments ta JOIN users u ON u.id=ta.user_id LEFT JOIN classes c ON c.id=ta.class_id LEFT JOIN subjects s ON s.id=ta.subject_id LEFT JOIN users su ON su.id=ta.substitute_for_user_id
      WHERE ta.institution_id=? AND ta.season_id=? AND ta.ended_at IS NOT NULL ORDER BY ta.ended_at DESC LIMIT 60`).bind(institutionId, season.id)),
  ]);
  const byUser = new Map<string, any[]>();
  for (const r of rows) { r.lessonsUsed = Number(r.lessonsUsed || 0); r.pending = Boolean(r.pending); (byUser.get(r.userId) || byUser.set(r.userId, []).get(r.userId)!).push(r); }
  const substitutes = rows.filter((r) => r.kind === 'SUBSTITUTE').map((r) => ({ ...r, today: !r.pending && (!r.startsOn || r.startsOn <= today) }));
  return json({ ok: true, today, season, seasons, classes, subjects, openSlots: open, substitutes, history,
    teachers: teachers.map((t) => ({ ...t, active: Boolean(t.active), assignments: byUser.get(t.id) || [] })) });
}

/** One save of the class grid: for each listed subject (null = rehberlik), the classes the teacher should have. */
async function savePlan(env: Env, actor: AuthUser, institutionId: string, userId: string, body: any) {
  const teacher = await staffMember(env, institutionId, userId);
  if (!teacher) return fail(404, 'TEACHER_NOT_FOUND', 'Öğretmen bulunamadı.');
  const season = await seasonOf(env, institutionId, body?.seasonId);
  if (!season) return fail(404, 'SEASON_NOT_FOUND', 'Akademik yıl bulunamadı.');
  const items: any[] = Array.isArray(body?.items) ? body.items.slice(0, 40) : [];
  if (!items.length) return fail(400, 'VALIDATION_ERROR', 'En az bir ders seçilmelidir.');
  const classIds = new Set((await all<any>(env.DB.prepare('SELECT id FROM classes WHERE institution_id=? AND season_id=? AND active=1').bind(institutionId, season.id))).map((c) => c.id));
  const subjectIds = new Set((await all<any>(env.DB.prepare('SELECT id FROM subjects WHERE active=1'))).map((s) => s.id));
  const stmts: D1PreparedStatement[] = []; let added = 0, closed = 0;
  for (const it of items) {
    const subjectId = it?.subjectId ? String(it.subjectId) : null;
    if (subjectId && !subjectIds.has(subjectId)) return fail(404, 'SUBJECT_NOT_FOUND', 'Ders bulunamadı.');
    const wanted: string[] = Array.isArray(it?.classIds) ? [...new Set<string>(it.classIds.map(String))] : [];
    if (wanted.some((c) => !classIds.has(c))) return fail(404, 'CLASS_NOT_FOUND', 'Şube bulunamadı.');
    const type = subjectId ? 'SUBJECT' : 'GUIDANCE';
    const current = await all<any>(env.DB.prepare(`SELECT id,class_id classId FROM teacher_assignments WHERE user_id=? AND season_id=? AND assignment_type=? AND coalesce(subject_id,'')=coalesce(?,'') AND role_kind='REGULAR' AND active=1`).bind(userId, season.id, type, subjectId));
    const diff = planDiff(current, wanted);
    const reason = diff.add.length && diff.close.length ? 'MOVED' : 'MANUAL';
    for (const id of diff.close) stmts.push(env.DB.prepare(`UPDATE teacher_assignments SET active=0,ended_at=CURRENT_TIMESTAMP,end_reason=? WHERE id=?`).bind(reason, id));
    for (const c of diff.add) stmts.push(env.DB.prepare(`INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active,role_kind,created_at,created_by,starts_on) VALUES(?,?,?,?,?,?,?,1,'REGULAR',CURRENT_TIMESTAMP,?,?)`)
      .bind(uuid('tassign'), userId, institutionId, season.id, c, subjectId, type, actor.id, istanbulToday()));
    added += diff.add.length; closed += diff.close.length;
  }
  if (stmts.length) await env.DB.batch(stmts);
  await audit(env.DB, actor.id, institutionId, 'TEACHER_PLAN_SAVED', 'user', userId, { added, closed });
  return json({ ok: true, added, closed });
}

async function addSubstitute(env: Env, actor: AuthUser, institutionId: string, body: any) {
  const absent = await staffMember(env, institutionId, String(body?.absentUserId || ''), false);
  const sub = await staffMember(env, institutionId, String(body?.substituteUserId || ''));
  if (!absent) return fail(404, 'TEACHER_NOT_FOUND', 'İzindeki öğretmen bulunamadı.');
  if (!sub) return fail(404, 'TEACHER_NOT_FOUND', 'Vekil öğretmen bulunamadı.');
  if (absent.id === sub.id) return fail(400, 'SAME_TEACHER', 'Öğretmen kendisine vekil olamaz.');
  const today = istanbulToday();
  const w = substituteWindow(body || {}, today);
  if ('error' in w) return fail(400, 'VALIDATION_ERROR', w.error);
  const ids: string[] = Array.isArray(body?.assignmentIds) ? body.assignmentIds.map(String).slice(0, 60) : [];
  if (!ids.length) return fail(400, 'VALIDATION_ERROR', 'Vekilin gireceği en az bir ders seçilmelidir.');
  const src = await all<any>(env.DB.prepare(`SELECT ta.*,c.name class_name,coalesce(s.name,'Rehberlik') subject_name FROM teacher_assignments ta JOIN classes c ON c.id=ta.class_id LEFT JOIN subjects s ON s.id=ta.subject_id
    WHERE ta.id IN (${ids.map(() => '?').join(',')}) AND ta.user_id=? AND ta.institution_id=? AND ta.role_kind='REGULAR' AND ta.active=1`).bind(...ids, absent.id, institutionId));
  if (src.length !== new Set(ids).size) return fail(404, 'ASSIGNMENT_NOT_FOUND', 'Seçilen derslerden biri bu öğretmene ait değil.');
  const pending = w.startsOn > today ? 1 : 0;
  const stmts: D1PreparedStatement[] = []; const made: string[] = []; let skipped = 0;
  for (const a of src) {
    const has = await one(env.DB.prepare(`SELECT id FROM teacher_assignments WHERE user_id=? AND class_id=? AND assignment_type=? AND coalesce(subject_id,'')=coalesce(?,'') AND (active=1 OR pending=1)`).bind(sub.id, a.class_id, a.assignment_type, a.subject_id));
    if (has) { skipped++; continue; }
    const id = uuid('tassign'); made.push(`${a.class_name} ${a.subject_name}`);
    stmts.push(env.DB.prepare(`INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active,role_kind,substitute_for_user_id,starts_on,ends_on,lesson_limit,pending,created_at,created_by)
      VALUES(?,?,?,?,?,?,?,?,'SUBSTITUTE',?,?,?,?,?,CURRENT_TIMESTAMP,?)`).bind(id, sub.id, institutionId, a.season_id, a.class_id, a.subject_id, a.assignment_type, pending ? 0 : 1, absent.id, w.startsOn, w.endsOn, w.lessonLimit, pending, actor.id));
  }
  if (!stmts.length) return fail(409, 'ALREADY_ASSIGNED', 'Vekil öğretmen bu derslere zaten giriyor.');
  const span = w.lessonLimit ? `${w.lessonLimit} ders` : w.startsOn === w.endsOn ? `${w.startsOn} günü` : `${w.startsOn} – ${w.endsOn}`;
  stmts.push(notify(env, sub.id, institutionId, 'STAFFING', 'Vekil ders', `${absent.display_name} yerine ${span} şu derslere gireceksiniz: ${made.join(', ')}.`, '/'));
  await env.DB.batch(stmts);
  await audit(env.DB, actor.id, institutionId, 'SUBSTITUTE_ASSIGNED', 'user', sub.id, { absent: absent.id, count: made.length, ...w });
  return json({ ok: true, created: made.length, skipped }, 201);
}

async function endAssignment(env: Env, actor: AuthUser, institutionId: string, id: string) {
  const a = await one<any>(env.DB.prepare(`SELECT id,user_id,role_kind FROM teacher_assignments WHERE id=? AND institution_id=? AND ended_at IS NULL AND (active=1 OR pending=1)`).bind(id, institutionId));
  if (!a) return fail(404, 'ASSIGNMENT_NOT_FOUND', 'Atama bulunamadı.');
  await env.DB.prepare(`UPDATE teacher_assignments SET active=0,pending=0,ended_at=CURRENT_TIMESTAMP,end_reason='MANUAL' WHERE id=?`).bind(id).run();
  await audit(env.DB, actor.id, institutionId, a.role_kind === 'SUBSTITUTE' ? 'SUBSTITUTE_ENDED' : 'TEACHER_ASSIGNMENT_ENDED', 'teacher_assignment', id, { teacherId: a.user_id });
  return json({ ok: true });
}

/** "Okuldan ayrıldı": account frozen (not deleted), sessions closed, every class handed back as an open slot. */
async function leave(env: Env, actor: AuthUser, institutionId: string, userId: string) {
  const t = await staffMember(env, institutionId, userId, false);
  if (!t) return fail(404, 'TEACHER_NOT_FOUND', 'Öğretmen bulunamadı.');
  if (t.id === actor.id) return fail(400, 'SELF', 'Kendi hesabınızı bu ekrandan kapatamazsınız.');
  const r = await env.DB.batch([
    env.DB.prepare(`UPDATE teacher_assignments SET active=0,pending=0,ended_at=CURRENT_TIMESTAMP,end_reason='LEFT' WHERE user_id=? AND ended_at IS NULL AND (active=1 OR pending=1)`).bind(t.id),
    env.DB.prepare('UPDATE users SET active=0,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(t.id),
    env.DB.prepare('UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL').bind(t.id),
  ]);
  await audit(env.DB, actor.id, institutionId, 'TEACHER_LEFT', 'user', t.id, { closed: Number(r[0].meta?.changes || 0) });
  return json({ ok: true, closed: Number(r[0].meta?.changes || 0) });
}

/** Gives open slots to teachers in one go: [{classId, subjectId|null, toUserId}]. */
async function handover(env: Env, actor: AuthUser, institutionId: string, body: any) {
  const slots: any[] = Array.isArray(body?.slots) ? body.slots.slice(0, 200) : [];
  if (!slots.length) return fail(400, 'VALIDATION_ERROR', 'Devredilecek ders seçilmelidir.');
  const stmts: D1PreparedStatement[] = []; const per = new Map<string, string[]>(); let skipped = 0;
  for (const s of slots) {
    const to = await staffMember(env, institutionId, String(s?.toUserId || ''));
    if (!to) return fail(404, 'TEACHER_NOT_FOUND', 'Devredilecek öğretmen bulunamadı.');
    const c = await one<any>(env.DB.prepare('SELECT id,name,season_id FROM classes WHERE id=? AND institution_id=? AND active=1').bind(String(s?.classId || ''), institutionId));
    if (!c) return fail(404, 'CLASS_NOT_FOUND', 'Şube bulunamadı.');
    const subjectId = s?.subjectId ? String(s.subjectId) : null;
    const subj = subjectId ? await one<any>(env.DB.prepare('SELECT id,name FROM subjects WHERE id=? AND active=1').bind(subjectId)) : { name: 'Rehberlik' };
    if (!subj) return fail(404, 'SUBJECT_NOT_FOUND', 'Ders bulunamadı.');
    const type = subjectId ? 'SUBJECT' : 'GUIDANCE';
    if (await one(env.DB.prepare(`SELECT id FROM teacher_assignments WHERE user_id=? AND class_id=? AND assignment_type=? AND coalesce(subject_id,'')=coalesce(?,'') AND role_kind='REGULAR' AND active=1`).bind(to.id, c.id, type, subjectId))) { skipped++; continue; }
    stmts.push(env.DB.prepare(`INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active,role_kind,created_at,created_by,starts_on) VALUES(?,?,?,?,?,?,?,1,'REGULAR',CURRENT_TIMESTAMP,?,?)`)
      .bind(uuid('tassign'), to.id, institutionId, c.season_id, c.id, subjectId, type, actor.id, istanbulToday()));
    (per.get(to.id) || per.set(to.id, []).get(to.id)!).push(`${c.name} ${subj.name}`);
  }
  for (const [uid, list] of per) stmts.push(notify(env, uid, institutionId, 'STAFFING', 'Yeni dersler', `Size şu dersler verildi: ${list.join(', ')}.`, '/'));
  if (stmts.length) await env.DB.batch(stmts);
  const created = [...per.values()].reduce((n, l) => n + l.length, 0);
  await audit(env.DB, actor.id, institutionId, 'TEACHER_HANDOVER', 'institution', institutionId, { created, skipped });
  return json({ ok: true, created, skipped });
}

/** For the teacher back from leave: what substitutes did in their classes (last 30 days). */
async function whileAway(env: Env, user: AuthUser) {
  if (!['TEACHER', 'GUIDANCE_TEACHER'].includes(user.role)) return fail(403, 'FORBIDDEN', 'Bu bilgi öğretmen içindir.');
  await syncStaffing(env);
  const rows = await all<any>(env.DB.prepare(`
    SELECT ta.id,u.display_name substitute,c.id classId,c.name className,coalesce(sj.name,'Rehberlik') subjectName,ta.subject_id subjectId,ta.starts_on startsOn,ta.ends_on endsOn,ta.ended_at endedAt,ta.active,ta.lesson_limit lessonLimit
    FROM teacher_assignments ta JOIN users u ON u.id=ta.user_id JOIN classes c ON c.id=ta.class_id LEFT JOIN subjects sj ON sj.id=ta.subject_id
    WHERE ta.substitute_for_user_id=? AND ta.role_kind='SUBSTITUTE' AND (ta.active=1 OR ta.ended_at>=datetime('now','-30 days'))
    ORDER BY ta.starts_on DESC LIMIT 20`).bind(user.id));
  const out: any[] = [];
  for (const r of rows) {
    const lessons = await all<any>(env.DB.prepare(`SELECT s.id,s.attendance_date d,s.period_no p FROM attendance_period_sessions s JOIN teacher_assignments ta ON ta.id=?
      WHERE s.created_by=ta.user_id AND s.class_id=ta.class_id AND s.session_type='PERIOD' AND (ta.subject_id IS NULL OR s.subject_id=ta.subject_id)
        AND s.attendance_date>=coalesce(ta.starts_on,'0000') AND (ta.ended_at IS NULL OR s.attendance_date<=substr(ta.ended_at,1,10)) ORDER BY s.attendance_date,s.period_no LIMIT 50`).bind(r.id));
    const outcomes = lessons.length ? await all<any>(env.DB.prepare(`SELECT DISTINCT o.code,o.title FROM attendance_session_outcomes x JOIN outcomes o ON o.id=x.outcome_id WHERE x.session_id IN (${lessons.map(() => '?').join(',')}) ORDER BY o.code`).bind(...lessons.map((l) => l.id))) : [];
    out.push({ substitute: r.substitute, classId: r.classId, className: r.className, subjectId: r.subjectId, subjectName: r.subjectName, startsOn: r.startsOn, endsOn: r.endsOn, ongoing: Boolean(r.active), lessons: lessons.length, outcomes });
  }
  return json({ ok: true, items: out });
}

/** The manager's Bugün card: lessons without a teacher and today's substitutes. */
async function todayCard(env: Env, institutionId: string) {
  await syncStaffing(env);
  const season = await seasonOf(env, institutionId);
  if (!season) return json({ ok: true, openSlots: [], substitutes: [] });
  const today = istanbulToday();
  const [open, subs] = await Promise.all([openSlots(env, institutionId, season.id), all<any>(env.DB.prepare(`
    SELECT ta.id,u.display_name teacher,su.display_name forName,c.name className,coalesce(s.name,'Rehberlik') subjectName,ta.starts_on startsOn,ta.ends_on endsOn,ta.lesson_limit lessonLimit,${lessonsUsedSql} lessonsUsed
    FROM teacher_assignments ta JOIN users u ON u.id=ta.user_id LEFT JOIN users su ON su.id=ta.substitute_for_user_id JOIN classes c ON c.id=ta.class_id LEFT JOIN subjects s ON s.id=ta.subject_id
    WHERE ta.institution_id=? AND ta.season_id=? AND ta.role_kind='SUBSTITUTE' AND ta.active=1 AND coalesce(ta.starts_on,'0000')<=?
    ORDER BY c.grade_level,c.section LIMIT 30`).bind(institutionId, season.id, today))]);
  return json({ ok: true, openSlots: open.slice(0, 8), openCount: open.length, substitutes: subs });
}

export async function handleStaffing(env: Env, user: AuthUser, request: Request): Promise<Response | null> {
  const url = new URL(request.url); const p = url.pathname; const m = request.method;
  if (p === '/api/staffing/while-away' && m === 'GET') return whileAway(env, user);
  const body = m === 'POST' ? await request.json<any>().catch(() => ({})) : {};
  const inst = await scope(env, user, url, body?.institutionId);
  if (!inst) return fail(403, 'FORBIDDEN', 'Öğretmen atamalarını yalnız kurum yöneticisi yapabilir.');
  if (p === '/api/staffing/overview' && m === 'GET') return overview(env, inst, url);
  if (p === '/api/staffing/today' && m === 'GET') return todayCard(env, inst);
  if (p === '/api/staffing/substitute' && m === 'POST') return addSubstitute(env, user, inst, body);
  if (p === '/api/staffing/handover' && m === 'POST') return handover(env, user, inst, body);
  let x = p.match(/^\/api\/staffing\/teacher\/([^/]+)\/plan$/);
  if (x && m === 'POST') return savePlan(env, user, inst, x[1], body);
  x = p.match(/^\/api\/staffing\/teacher\/([^/]+)\/leave$/);
  if (x && m === 'POST') return leave(env, user, inst, x[1]);
  x = p.match(/^\/api\/staffing\/assignment\/([^/]+)\/end$/);
  if (x && m === 'POST') return endAssignment(env, user, inst, x[1]);
  return null;
}
