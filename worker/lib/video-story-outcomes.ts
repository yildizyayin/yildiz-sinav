import type { AuthUser, Env } from '../types';
import { all, json, one } from './db';

/**
 * Videolu Hikâye ↔ kazanım, eğitim yılına göre (owner, 1 Dec 2026: "müfredat değişirse … bu kazanım videoları ile
 * ilgili bir değişim yapabilir miyiz, yer değişimi gibi ona uydurabilir miyiz?"). The video does not carry a code or a
 * grade; which outcome it serves is a link per academic year:
 *  - a story with confirmed links is shown, in a year, to the grade its linked outcome belongs to that year;
 *  - a story with no links yet keeps its original outcome and grade (nothing changes until the editor links it);
 *  - for a new program the editor gets suggestions (same code first, then the closest wording in the same subject)
 *    and confirms, marks partial, or rejects; only confirmed links reach students; old years are left as they were.
 */
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const STOP = new Set(['ve', 'ile', 'ilgili', 'bir', 'bu', 'de', 'da', 'için', 'olan', 'gibi', 'veya', 'ya', 'en', 'çok', 'her', 'kendi', 'bilgi', 'toplayabilme', 'açıklayabilme', 'yapabilme', 'edebilme']);
/** words of an outcome sentence, Turkish-lowercased, cut to a stem so "Güneş’in" and "Güneş" meet */
export function words(text: string) {
  return new Set(String(text || '').toLocaleLowerCase('tr-TR').replace(/[’'`]/g, ' ').split(/[^a-zçğıöşü0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 5)));
}
export function similarity(a: string, b: string) {
  const x = words(a), y = words(b); if (!x.size || !y.size) return 0;
  let n = 0; for (const w of x) if (y.has(w)) n++;
  return n / (x.size + y.size - n);
}

/** The outcome this story serves for a student of `grade` in `academicYear`; null when the story is not for them. */
export async function storyOutcomeFor(env: Env, story: { id: string; outcome_id: string; grade_level: number }, academicYear: string | null, grade: number) {
  const links = await all<any>(env.DB.prepare(`SELECT academic_year,outcome_id,grade_level FROM video_story_outcomes WHERE story_id=? AND status='CONFIRMED'`).bind(story.id));
  if (!links.length) return Number(story.grade_level) === Number(grade) ? story.outcome_id : null;         // not linked yet: as made
  // the student's year decides; a season with no program of its own (e.g. 2026–2027 using the 2027–2028 program) uses the newest
  const year = links.some((l) => l.academic_year === academicYear) ? academicYear : links.map((l) => l.academic_year).sort().pop();
  const hit = links.find((l) => l.academic_year === year && Number(l.grade_level) === Number(grade));
  return hit ? hit.outcome_id : null;
}

/** SQL piece for "approved stories for this grade in this year", the same rule as storyOutcomeFor. */
/** SQL piece for "approved stories for this grade in this year", the same rule as storyOutcomeFor. Binds: year, grade, year, grade, grade. */
export const forGradeSql = `(EXISTS(SELECT 1 FROM video_story_outcomes m WHERE m.story_id=v.id AND m.status='CONFIRMED' AND m.academic_year=? AND m.grade_level=?)
  OR (NOT EXISTS(SELECT 1 FROM video_story_outcomes m WHERE m.story_id=v.id AND m.status='CONFIRMED' AND m.academic_year=?)
      AND EXISTS(SELECT 1 FROM video_story_outcomes m WHERE m.story_id=v.id AND m.status='CONFIRMED' AND m.grade_level=?
        AND m.academic_year=(SELECT max(academic_year) FROM video_story_outcomes x WHERE x.story_id=v.id AND x.status='CONFIRMED')))
  OR (NOT EXISTS(SELECT 1 FROM video_story_outcomes m WHERE m.story_id=v.id AND m.status='CONFIRMED') AND v.grade_level=?))`;

export async function suggestions(env: Env, story: any, academicYear: string, limit = 5) {
  const base = await one<any>(env.DB.prepare(`SELECT o.code,o.title,o.subject_id FROM outcomes o WHERE o.id=?`).bind(story.outcome_id));
  if (!base) return [];
  const pool = await all<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,o.grade_level,s.name subject FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id
    LEFT JOIN subjects s ON s.id=o.subject_id WHERE cv.academic_year=? AND cv.verified=1 AND o.active=1 AND o.subject_id=? LIMIT 2000`).bind(academicYear, base.subject_id));
  return pool.map((o) => ({ ...o, score: o.code === base.code ? 1 : Math.round(similarity(base.title, o.title) * 100) / 100 }))
    .filter((o) => o.score >= .15).sort((a, b) => b.score - a.score).slice(0, limit);
}

export async function handleVideoStoryOutcomes(request: Request, env: Env, user: AuthUser, story: any): Promise<Response> {
  if (user.role !== 'SUPER_ADMIN') return fail(403, 'FORBIDDEN', 'Kazanım bağlantılarını platform editörü yönetir.');
  const url = new URL(request.url);
  if (request.method === 'GET') {
    const links = await all<any>(env.DB.prepare(`SELECT m.academic_year,m.outcome_id,m.grade_level,m.relation,m.status,m.score,m.decided_at,o.code,o.title FROM video_story_outcomes m JOIN outcomes o ON o.id=m.outcome_id
      WHERE m.story_id=? ORDER BY m.academic_year DESC,m.status,o.code`).bind(story.id));
    const years = (await all<any>(env.DB.prepare(`SELECT DISTINCT academic_year FROM curriculum_versions WHERE verified=1 ORDER BY academic_year DESC LIMIT 6`))).map((r) => r.academic_year);
    const year = url.searchParams.get('academicYear') || years[0] || null;
    return json({ ok: true, links, years, academicYear: year, suggestions: year ? await suggestions(env, story, year) : [] });
  }
  if (request.method === 'POST') {
    const b = await request.json().catch(() => ({})) as any;
    const year = String(b.academicYear || ''), relation = String(b.relation || 'SAME'), status = b.reject ? 'REJECTED' : 'CONFIRMED';
    if (!/^\d{4}-\d{4}$/.test(year)) return fail(400, 'YEAR_INVALID', 'Eğitim yılını seçin.');
    if (!['SAME', 'EQUIVALENT', 'PARTIAL'].includes(relation)) return fail(400, 'RELATION_INVALID', 'İlişki türü geçersiz.');
    const o = await one<any>(env.DB.prepare(`SELECT o.id,o.grade_level FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.id=? AND cv.academic_year=? AND cv.verified=1 AND o.active=1`).bind(String(b.outcomeId || ''), year));
    if (!o) return fail(400, 'OUTCOME_NOT_IN_YEAR', 'Bu kazanım o yılın doğrulanmış programında yok.');
    await env.DB.prepare(`INSERT INTO video_story_outcomes(story_id,academic_year,outcome_id,grade_level,relation,status,score,decided_by,decided_at) VALUES(?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
      ON CONFLICT(story_id,academic_year,outcome_id) DO UPDATE SET relation=excluded.relation,status=excluded.status,decided_by=excluded.decided_by,decided_at=excluded.decided_at`)
      .bind(story.id, year, o.id, o.grade_level, relation, status, b.score ?? null, user.id).run();
    return json({ ok: true, status });
  }
  return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
}
