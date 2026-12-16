import type { AuthUser, Env } from '../types';
import { one } from './db';

/**
 * Branş öğretmeninin içerik kapsamı (owner, 15–16 Dec 2026: "branş öğretmeni tüm evrendeki hikâyeleri görüyor, aslında
 * kendi branşı ile ilgili görmeli … canlı kitaplarda … oyunlarda da sadece kendi branşındakini görsün").
 * A TEACHER sees content of the grades and subjects they are assigned to; a guidance-type assignment (no subject)
 * opens every subject of that grade. Without any assignment yet: the grades of the school's classes. Others: no limit.
 * Returns an SQL condition on the given grade and subject expressions, or null for "everything".
 */
export async function teacherScope(env: Env, user: AuthUser, gradeExpr: string, subjectExpr: string): Promise<{ sql: string; args: unknown[] } | null> {
  if (user.role !== 'TEACHER') return null;
  const own = await one<{ n: number }>(env.DB.prepare(`SELECT count(*) n FROM teacher_assignments ta JOIN classes c ON c.id=ta.class_id AND c.active=1 WHERE ta.user_id=? AND ta.active=1`).bind(user.id));
  if (Number(own?.n || 0)) return { sql: `EXISTS (SELECT 1 FROM teacher_assignments ta_s JOIN classes c_s ON c_s.id=ta_s.class_id AND c_s.active=1 WHERE ta_s.user_id=? AND ta_s.active=1 AND c_s.grade_level=${gradeExpr} AND (ta_s.subject_id IS NULL OR ta_s.subject_id=${subjectExpr}))`, args: [user.id] };
  if (user.institution_id && Number((await one<{ n: number }>(env.DB.prepare(`SELECT count(*) n FROM classes WHERE institution_id=? AND active=1`).bind(user.institution_id)))?.n || 0))
    return { sql: `EXISTS (SELECT 1 FROM classes c_s WHERE c_s.institution_id=? AND c_s.active=1 AND c_s.grade_level=${gradeExpr})`, args: [user.institution_id] };
  return null;
}
