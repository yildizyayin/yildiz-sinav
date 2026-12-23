import type { Env } from '../types';
import { one } from './db';

/** Fen döngüsü runs for Fen Bilimleri outcomes of grades 5–8 (first stage, owner 2 Dec 2026). */
export function isFenFlow(o: { grade_level?: unknown; subject_code?: unknown; code?: unknown } | null | undefined) {
  if (!o) return false;
  const g = Number(o.grade_level);
  if (!(g >= 5 && g <= 8)) return false;
  return ['FEN', 'NBL-FEN'].includes(String(o.subject_code || '').toUpperCase()) || /^FB\./i.test(String(o.code || ''));
}

/**
 * Çalışma akışı (owner, 16 Dec 2026: video access left to us → the fen model for Matematik and Türkçe too). A story,
 * the teacher's story homework and Nibiru's own studies run for Fen, Matematik and Türkçe outcomes of grades 5–8.
 */
export function isStudyFlow(o: { grade_level?: unknown; subject_code?: unknown; code?: unknown } | null | undefined) {
  if (isFenFlow(o)) return true;
  const g = Number(o?.grade_level);
  if (!(g >= 5 && g <= 8)) return false;
  return ['MAT', 'NBL-MAT', 'TUR', 'NBL-TUR'].includes(String(o?.subject_code || '').toUpperCase());
}

/**
 * Owner, 2 Dec 2026: "hikayeli videoları münferit öğrenci izleyemeyecek". A story of a fen-flow outcome opens for a
 * student only inside a Nibiru study: the running one that holds it, or one where the student already watched it
 * (watched stories may be watched again). Since 16 Dec 2026 Matematik and Türkçe follow the same rule (isStudyFlow).
 */
export async function studentMayOpenStory(env: Env, studentId: string, storyId: string, outcomeId: string) {
  const o = await one<any>(env.DB.prepare(`SELECT o.code,o.grade_level,s.code subject_code FROM outcomes o LEFT JOIN subjects s ON s.id=o.subject_id WHERE o.id=?`).bind(outcomeId));
  if (!isStudyFlow(o)) return true;
  const held = await one<any>(env.DB.prepare(`SELECT 1 x FROM nibiru_outcome_loops WHERE student_id=? AND story_id=? AND (status='ACTIVE' OR story_done_at IS NOT NULL) LIMIT 1`).bind(studentId, storyId));
  return !!held;
}
