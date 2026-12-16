import type { Env } from '../types';
import { one } from './db';

/**
 * Hangi yılın MEB programı (owner, 16 Dec 2026: "aynı kuralı uygula"). A season's own verified program decides; a season
 * with no verified program for that grade (e.g. 2026–2027 while only the 2027–2028 Maarif program is verified, the same
 * program for grades 5–7 and 9–11) uses the newest verified program of that grade. Only verified programs are ever used —
 * the same rule the video stories already follow (video-story-outcomes.ts).
 */
export async function programYear(env: Env, seasonYear: string | null | undefined, grade: number | string | null | undefined): Promise<string | null> {
  if (!seasonYear || grade == null) return seasonYear ?? null;
  const own = await one<{ n: number }>(env.DB.prepare(`SELECT count(*) n FROM curriculum_versions WHERE verified=1 AND academic_year=? AND grade_level=?`).bind(seasonYear, Number(grade)));
  if (Number(own?.n || 0)) return seasonYear;
  const newest = await one<{ y: string }>(env.DB.prepare(`SELECT max(academic_year) y FROM curriculum_versions WHERE verified=1 AND grade_level=?`).bind(Number(grade)));
  return newest?.y || seasonYear;
}

/** The same row with its academic_year replaced by the program year (the season year is kept as season_year). */
export async function withProgramYear<T extends { academic_year?: string | null; grade_level?: number | string | null }>(env: Env, row: T | null): Promise<(T & { season_year?: string | null }) | null> {
  if (!row) return row;
  return { ...row, season_year: row.academic_year ?? null, academic_year: await programYear(env, row.academic_year, row.grade_level) };
}
