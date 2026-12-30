import type { AuthUser, Env } from '../types';
import { all, one } from './db';
import calendar from '../../data/akademik-takvim/2026-2027.json';

/**
 * Akademik takvim kilidi (owner, 30 Dec 2026: "5-ve6.sınıf ders kazanımlarının tarihe akademik takvime uygun ilerlemesi …
 * videolar takvim gelmeden aktifleşmemeli. öğretmen veya kurum isterse ancak görebilmeli"; "takvim kilidi soruları
 * kitlemesin"; erken açma "ikisinde de olsun"). Only video stories are gated: a student sees a story once its outcome's
 * week has come (Europe/Istanbul date), or earlier when the class's teacher or the school opened it, or when the story
 * reached the student through a Nibiru study or homework. An outcome with no date is never locked.
 */
type Entry = { grade: number; code: string; startsOn: string };
const STARTS = new Map<string, string>((calendar as { entries: Entry[] }).entries.map((e) => [`${e.grade}|${e.code}`, e.startsOn]));

export function startsOn(code: string | null | undefined, grade: number | string | null | undefined): string | null {
  if (!code || grade === null || grade === undefined) return null;
  return STARTS.get(`${Number(grade)}|${code}`) ?? null;
}

/** Today's date in Türkiye (UTC+3, no daylight saving) as YYYY-MM-DD. */
export function todayTR(now = Date.now()): string { return new Date(now + 3 * 3600_000).toISOString().slice(0, 10); }

export function notYet(code: string | null | undefined, grade: number | string | null | undefined, now = Date.now()): string | null {
  const s = startsOn(code, grade); return s && s > todayTR(now) ? s : null;
}

type Enrollment = { institution_id?: string | null; class_id?: string | null } | null;

/** May this student open the story today? */
export async function calendarOpen(env: Env, studentId: string, storyId: string, code: string, grade: number, e: Enrollment, now = Date.now()): Promise<boolean> {
  if (!notYet(code, grade, now)) return true;
  if (e?.institution_id) {
    const u = await one<any>(env.DB.prepare(`SELECT 1 x FROM video_story_early_unlocks WHERE story_id=? AND institution_id=? AND (class_id IS NULL OR class_id=?) LIMIT 1`).bind(storyId, e.institution_id, e.class_id ?? ''));
    if (u) return true;
  }
  const held = await one<any>(env.DB.prepare(`SELECT 1 x FROM nibiru_outcome_loops WHERE student_id=? AND story_id=? LIMIT 1`).bind(studentId, storyId)).catch(() => null);
  return !!held;
}

/** What staff see on a story card: the opening date, and the classes (or the whole school) already opened early. */
export async function calendarInfo(env: Env, user: AuthUser, story: { id: string; outcome_code: string; grade_level: number }, now = Date.now()) {
  const s = startsOn(story.outcome_code, story.grade_level); if (!s) return null;
  const locked = s > todayTR(now);
  const opened = user.institution_id ? await all<any>(env.DB.prepare(`SELECT u.class_id classId,c.name className FROM video_story_early_unlocks u LEFT JOIN classes c ON c.id=u.class_id WHERE u.story_id=? AND u.institution_id=? ORDER BY c.name`).bind(story.id, user.institution_id)) : [];
  return { startsOn: s, locked, openedFor: opened.map((o) => ({ classId: o.classId || null, name: o.classId ? o.className : 'Bütün okul' })) };
}

/** The classes this teacher may open a story for (their own classes of the story's grade); a school manager: every class of that grade. */
export async function openableClasses(env: Env, user: AuthUser, grade: number) {
  if (user.role === 'INSTITUTION_MANAGER' && user.institution_id) return all<any>(env.DB.prepare(`SELECT id,name FROM classes WHERE institution_id=? AND grade_level=? AND active=1 ORDER BY name`).bind(user.institution_id, grade));
  if (user.role === 'TEACHER') return all<any>(env.DB.prepare(`SELECT DISTINCT c.id,c.name FROM teacher_assignments ta JOIN classes c ON c.id=ta.class_id AND c.active=1 WHERE ta.user_id=? AND ta.active=1 AND c.grade_level=? ORDER BY c.name`).bind(user.id, grade));
  return [];
}

/** Open a story early: a teacher for one of their classes, a school manager for a class or the whole school. */
export async function openEarly(env: Env, user: AuthUser, story: { id: string; grade_level: number }, classId: string | null): Promise<{ ok: true } | { ok: false; status: number; code: string; message: string }> {
  if (!user.institution_id || !['TEACHER', 'INSTITUTION_MANAGER'].includes(user.role)) return { ok: false, status: 403, code: 'FORBIDDEN', message: 'Erken açmayı sınıfın öğretmeni ya da kurum yöneticisi yapar.' };
  if (!classId && user.role !== 'INSTITUTION_MANAGER') return { ok: false, status: 400, code: 'CLASS_REQUIRED', message: 'Hangi sınıf için açılacağını seçin.' };
  if (classId && !(await openableClasses(env, user, Number(story.grade_level))).some((c) => c.id === classId)) return { ok: false, status: 403, code: 'FORBIDDEN', message: 'Bu sınıf için açma yetkiniz yok.' };
  await env.DB.prepare(`INSERT OR IGNORE INTO video_story_early_unlocks(id,story_id,institution_id,class_id,unlocked_by) VALUES(?,?,?,?,?)`).bind(crypto.randomUUID(), story.id, user.institution_id, classId, user.id).run();
  return { ok: true };
}
