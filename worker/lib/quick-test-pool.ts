/**
 * Karma sınav: havuzdan soru seç (owner, 1 Dec 2026: "öğretmen kendi kırptığı sorularla soru havuzundan çektiği
 * soruları karma bir sınav gibi yapabilmeli"). Any quick test can take questions picked one by one from the pool,
 * beside its cropped ones. The gates are those of a pool test going online: approved, rights cleared, usable by this
 * institution, multiple choice, no image/table (a quick test shows the text), and for a teacher only their subjects.
 */
import type { AuthUser, Env } from '../types';
import { all, json, uuid } from './db';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
export const MAX_ADD = 30;

async function teacherSubjects(env: Env, user: AuthUser): Promise<string[] | null> {
  if (user.role !== 'TEACHER') return null;
  return (await all<any>(env.DB.prepare(`SELECT DISTINCT subject_id FROM teacher_assignments WHERE user_id=? AND institution_id=? AND active=1 AND assignment_type='SUBJECT' AND subject_id IS NOT NULL`).bind(user.id, user.institution_id))).map((r) => r.subject_id);
}
/** The WHERE part every picked question must pass. */
function gate(alias = 'q') {
  return `${alias}.review_status='APPROVED' AND ${alias}.copyright_status IN ('OWNED','LICENSED','PUBLIC_DOMAIN')
    AND (coalesce(${alias}.owner_type,'PLATFORM')='PLATFORM' OR (${alias}.owner_type='INSTITUTION' AND ${alias}.owner_id=?))
    AND coalesce(${alias}.question_type,'MULTIPLE_CHOICE')='MULTIPLE_CHOICE'
    AND NOT EXISTS(SELECT 1 FROM question_assets a WHERE a.question_id=${alias}.id) AND NOT EXISTS(SELECT 1 FROM question_content_blocks b WHERE b.question_id=${alias}.id)`;
}
const optionsOf = (raw: string | null) => { try { const v = JSON.parse(raw || '[]'); return (Array.isArray(v) ? v : Object.values(v || {})).map((o: any) => (typeof o === 'string' ? o : String(o?.text ?? o?.label ?? ''))); } catch { return []; } };

async function subjects(env: Env, user: AuthUser, url: URL) {
  const grade = Number(url.searchParams.get('gradeLevel'));
  if (!grade) return fail(400, 'VALIDATION_ERROR', 'Sınıf düzeyi seçilmelidir.');
  const mine = await teacherSubjects(env, user);
  const rows = await all<any>(env.DB.prepare(`SELECT s.id,s.name,count(*) n FROM question_bank q JOIN subjects s ON s.id=q.subject_id WHERE q.grade_level=? AND ${gate()} GROUP BY s.id ORDER BY s.name`).bind(grade, user.institution_id));
  return json({ ok: true, subjects: rows.filter((r) => !mine || mine.includes(r.id)).map((r) => ({ id: r.id, name: r.name, count: Number(r.n) })) });
}

async function outcomes(env: Env, user: AuthUser, url: URL) {
  const grade = Number(url.searchParams.get('gradeLevel')); const subjectId = String(url.searchParams.get('subjectId') || '');
  if (!grade || !subjectId) return fail(400, 'VALIDATION_ERROR', 'Sınıf düzeyi ve ders seçilmelidir.');
  const mine = await teacherSubjects(env, user);
  if (mine && !mine.includes(subjectId)) return fail(403, 'SUBJECT_FORBIDDEN', 'Bu dersin sorularına erişiminiz yok.');
  const rows = await all<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,count(DISTINCT q.id) n FROM question_bank q JOIN question_learning_links l ON l.question_id=q.id JOIN outcomes o ON l.node_id='ln_'||o.id
    WHERE q.grade_level=? AND q.subject_id=? AND ${gate()} GROUP BY o.id ORDER BY o.code LIMIT 400`).bind(grade, subjectId, user.institution_id));
  return json({ ok: true, outcomes: rows.map((r) => ({ id: r.id, code: r.code, title: r.title, count: Number(r.n) })) });
}

async function search(env: Env, user: AuthUser, url: URL) {
  const grade = Number(url.searchParams.get('gradeLevel')); const subjectId = String(url.searchParams.get('subjectId') || '');
  const outcomeId = url.searchParams.get('outcomeId'); const text = String(url.searchParams.get('q') || '').trim().slice(0, 60);
  const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
  if (!grade || !subjectId) return fail(400, 'VALIDATION_ERROR', 'Sınıf düzeyi ve ders seçilmelidir.');
  const mine = await teacherSubjects(env, user);
  if (mine && !mine.includes(subjectId)) return fail(403, 'SUBJECT_FORBIDDEN', 'Bu dersin sorularına erişiminiz yok.');
  const rows = await all<any>(env.DB.prepare(`SELECT q.id,q.stem_text,q.options_json,q.correct_answer,q.difficulty,
      (SELECT group_concat(o.code,', ') FROM question_learning_links l JOIN outcomes o ON l.node_id='ln_'||o.id WHERE l.question_id=q.id) codes
    FROM question_bank q WHERE q.grade_level=? AND q.subject_id=? AND ${gate()}
      ${outcomeId ? `AND EXISTS(SELECT 1 FROM question_learning_links l WHERE l.question_id=q.id AND l.node_id='ln_'||?)` : ''}
      ${text ? 'AND q.stem_text LIKE ?' : ''}
    ORDER BY q.difficulty,q.id LIMIT 41 OFFSET ?`).bind(grade, subjectId, user.institution_id, ...(outcomeId ? [outcomeId] : []), ...(text ? [`%${text}%`] : []), offset));
  return json({ ok: true, more: rows.length > 40, questions: rows.slice(0, 40).map((r) => ({ id: r.id, stem: String(r.stem_text || '').slice(0, 600), options: optionsOf(r.options_json), correctAnswer: LETTERS.includes(String(r.correct_answer || '').toUpperCase()) ? String(r.correct_answer).toUpperCase() : null, difficulty: Number(r.difficulty) || null, codes: r.codes || null })) });
}

/** Adds picked pool questions to the end of a quick test (cropped or pool-made); each is checked again here. */
export async function addBankQuestions(request: Request, env: Env, user: AuthUser, t: any, room: number) {
  const body = await request.json<any>().catch(() => ({}));
  const ids = [...new Set((Array.isArray(body.questionIds) ? body.questionIds : []).map(String))] as string[];
  if (!ids.length) return fail(400, 'VALIDATION_ERROR', 'Eklenecek soruları seçin.');
  if (ids.length > MAX_ADD) return fail(400, 'TOO_MANY', `Bir seferde en fazla ${MAX_ADD} soru eklenebilir.`);
  const rows = await all<any>(env.DB.prepare(`SELECT q.id,q.correct_answer,q.subject_id FROM question_bank q WHERE q.id IN (${ids.map(() => '?').join(',')}) AND ${gate()}`).bind(...ids, t.institution_id));
  if (rows.length !== ids.length) return fail(409, 'NOT_ELIGIBLE', 'Seçilen sorulardan biri bu teste eklenemez (onaylı, kullanım hakkı açık, çoktan seçmeli ve görselsiz olmalı).');
  const mine = await teacherSubjects(env, user);
  if (mine && rows.some((r) => !mine.includes(r.subject_id))) return fail(403, 'SUBJECT_FORBIDDEN', 'Branş yetkiniz olmayan bir dersin sorusu seçildi.');
  const present = new Set((await all<any>(env.DB.prepare(`SELECT question_bank_id FROM quick_test_questions WHERE test_id=? AND question_bank_id IS NOT NULL`).bind(t.id))).map((r) => r.question_bank_id));
  const fresh = ids.filter((id) => !present.has(id));
  if (fresh.length > room) return fail(409, 'TOO_MANY_QUESTIONS', room > 0 ? `Bu teste en fazla ${room} soru daha eklenebilir.` : 'Test dolu; daha fazla soru eklenemez.');
  const last = await all<any>(env.DB.prepare(`SELECT coalesce(max(sort_order),0) m FROM quick_test_questions WHERE test_id=?`).bind(t.id));
  let order = Number(last[0]?.m || 0);
  const byId = new Map(rows.map((r) => [r.id, r]));
  await env.DB.batch([
    ...fresh.map((id) => { const a = String(byId.get(id)?.correct_answer || '').toUpperCase(); return env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,question_bank_id,correct_answer) VALUES(?,?,?,'BANK',?,?)`).bind(uuid('qtq'), t.id, ++order, id, LETTERS.includes(a) ? a : null); }),
    env.DB.prepare(`UPDATE quick_tests SET updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(t.id),
    env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(uuid('aud'), user.id, t.institution_id, 'QUICK_TEST_POOL_QUESTIONS_ADDED', 'quick_test', t.id, JSON.stringify({ added: fresh.length, skipped: ids.length - fresh.length })),
  ]);
  return json({ ok: true, added: fresh.length, skipped: ids.length - fresh.length });
}

export async function handlePoolPicker(env: Env, user: AuthUser, url: URL, method: string): Promise<Response | null> {
  if (method !== 'GET') return null;
  if (url.pathname === '/api/quick-tests/pool-subjects') return subjects(env, user, url);
  if (url.pathname === '/api/quick-tests/pool-outcomes') return outcomes(env, user, url);
  if (url.pathname === '/api/quick-tests/pool-search') return search(env, user, url);
  return null;
}
