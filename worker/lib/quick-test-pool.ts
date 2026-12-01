/**
 * Karma sınav: havuzdan soru seç (owner, 1 Dec 2026: "öğretmen kendi kırptığı sorularla soru havuzundan çektiği
 * soruları karma bir sınav gibi yapabilmeli"). Any quick test can take questions picked one by one from the pool,
 * beside its cropped ones. The gates are those of a pool test going online: approved, rights cleared, usable by this
 * institution, multiple choice, no image/table (a quick test shows the text), and for a teacher only their subjects.
 */
import type { AuthUser, Env } from '../types';
import { all, json, uuid } from './db';
import { blanksIn, keyText, MAX_BLANKS, MAX_PAIRS, normalizeFill, type QType } from './quick-test-kinds';

/** The teacher's own non-multiple-choice rows: OPEN_ENDED, MATCHING, and OTHER for fill-in-the-blank. */
const BANK_TYPE: Record<Exclude<QType, 'MC'>, string> = { OPEN: 'OPEN_ENDED', FILL: 'OTHER', MATCH: 'MATCHING' };
export const kindOfBank = (t: unknown): QType => t === 'OPEN_ENDED' ? 'OPEN' : t === 'MATCHING' ? 'MATCH' : t === 'OTHER' ? 'FILL' : 'MC';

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
  const rows = await all<any>(env.DB.prepare(`SELECT q.id,q.correct_answer,q.subject_id,q.owner_type,q.question_type,q.solution_text FROM question_bank q WHERE q.id IN (${ids.map(() => '?').join(',')}) AND ((${gate()}) OR (q.owner_type='USER' AND q.owner_id=? AND q.review_status!='ARCHIVED'))`).bind(...ids, t.institution_id, user.id));
  if (rows.length !== ids.length) return fail(409, 'NOT_ELIGIBLE', 'Seçilen sorulardan biri bu teste eklenemez (onaylı, kullanım hakkı açık, çoktan seçmeli ve görselsiz olmalı).');
  const mine = await teacherSubjects(env, user);
  if (mine && rows.some((r) => r.owner_type !== 'USER' && !mine.includes(r.subject_id))) return fail(403, 'SUBJECT_FORBIDDEN', 'Branş yetkiniz olmayan bir dersin sorusu seçildi.');
  const present = new Set((await all<any>(env.DB.prepare(`SELECT question_bank_id FROM quick_test_questions WHERE test_id=? AND question_bank_id IS NOT NULL`).bind(t.id))).map((r) => r.question_bank_id));
  const fresh = ids.filter((id) => !present.has(id));
  if (fresh.length > room) return fail(409, 'TOO_MANY_QUESTIONS', room > 0 ? `Bu teste en fazla ${room} soru daha eklenebilir.` : 'Test dolu; daha fazla soru eklenemez.');
  const last = await all<any>(env.DB.prepare(`SELECT coalesce(max(sort_order),0) m FROM quick_test_questions WHERE test_id=?`).bind(t.id));
  let order = Number(last[0]?.m || 0);
  const byId = new Map(rows.map((r) => [r.id, r]));
  await env.DB.batch([
    ...fresh.map((id) => { const r = byId.get(id); const k = r?.owner_type === 'USER' ? kindOfBank(r?.question_type) : 'MC';
      if (k !== 'MC') return env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,question_bank_id,correct_answer,qtype,answer_json,points) VALUES(?,?,?,'BANK',?,NULL,?,?,?)`).bind(uuid('qtq'), t.id, ++order, id, k, k === 'OPEN' ? JSON.stringify({ rubric: r?.solution_text || '' }) : r?.correct_answer || null, k === 'OPEN' ? 5 : 2);
      const a = String(r?.correct_answer || '').toUpperCase(); return env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,question_bank_id,correct_answer) VALUES(?,?,?,'BANK',?,?)`).bind(uuid('qtq'), t.id, ++order, id, LETTERS.includes(a) ? a : null); }),
    env.DB.prepare(`UPDATE quick_tests SET updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(t.id),
    env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(uuid('aud'), user.id, t.institution_id, 'QUICK_TEST_POOL_QUESTIONS_ADDED', 'quick_test', t.id, JSON.stringify({ added: fresh.length, skipped: ids.length - fresh.length })),
  ]);
  return json({ ok: true, added: fresh.length, skipped: ids.length - fresh.length });
}

/**
 * Kendi sorum (owner, 1 Dec 2026, karma sınav 2): a teacher writes a multiple-choice or true/false question into the
 * test. It is kept as the teacher's own pool row (owner USER, review DRAFT, rights USER_PROVIDED): it never reaches the
 * common pool, but print, optical form, online exam and scoring use it like any pool question. The teacher declares
 * the right to use it (as for cropped questions); the test then carries the "not editorially reviewed" warning.
 * "Benim sorularım" lists them again for later tests.
 */
export const TF_OPTIONS = ['Doğru', 'Yanlış'];
async function mySubjects(env: Env, user: AuthUser) {
  const mine = await teacherSubjects(env, user);
  const rows = mine ? (mine.length ? await all<any>(env.DB.prepare(`SELECT id,name FROM subjects WHERE id IN (${mine.map(() => '?').join(',')}) ORDER BY name`).bind(...mine)) : [])
    : await all<any>(env.DB.prepare(`SELECT id,name FROM subjects WHERE active=1 ORDER BY name LIMIT 200`));
  return json({ ok: true, subjects: rows });
}
async function myQuestions(env: Env, user: AuthUser, url: URL) {
  const grade = Number(url.searchParams.get('gradeLevel')) || null;
  const rows = await all<any>(env.DB.prepare(`SELECT q.id,q.stem_text,q.options_json,q.correct_answer,q.question_type,q.solution_text,q.grade_level,s.name subject,q.created_at FROM question_bank q LEFT JOIN subjects s ON s.id=q.subject_id
    WHERE q.owner_type='USER' AND q.owner_id=? AND q.review_status!='ARCHIVED'${grade ? ' AND q.grade_level=?' : ''} ORDER BY q.created_at DESC LIMIT 200`).bind(user.id, ...(grade ? [grade] : [])));
  return json({ ok: true, questions: rows.map((r) => { const k = kindOfBank(r.question_type);
    if (k !== 'MC') return { id: r.id, qtype: k, stem: String(r.stem_text || '').slice(0, 600), options: [], correctAnswer: null, keyText: keyText({ id: r.id, qtype: k, correct_answer: null, points: null, answer_json: k === 'OPEN' ? JSON.stringify({ rubric: r.solution_text || '' }) : r.correct_answer, options_json: r.options_json, stem_text: r.stem_text }), subject: r.subject || null, own: true };
    return { id: r.id, qtype: 'MC', stem: String(r.stem_text || '').slice(0, 600), options: optionsOf(r.options_json), correctAnswer: LETTERS.includes(String(r.correct_answer || '').toUpperCase()) ? String(r.correct_answer).toUpperCase() : null, subject: r.subject || null, own: true }; }) });
}

/** Writes the teacher's own question and puts it at the end of the test. */
export async function addOwnQuestion(request: Request, env: Env, user: AuthUser, t: any, room: number) {
  if (room <= 0) return fail(409, 'TOO_MANY_QUESTIONS', 'Test dolu; daha fazla soru eklenemez.');
  const b = await request.json<any>().catch(() => ({}));
  if (b.rightsDeclared !== true) return fail(400, 'RIGHTS_REQUIRED', 'Soruyu kullanma hakkınız olduğunu onaylayın (kendi yazdığınız ya da kurumunuzun materyali).');
  if (b.type === 'OPEN' || b.type === 'FILL' || b.type === 'MATCH') return addOtherKind(env, user, t, b);
  const kind = b.type === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'MULTIPLE_CHOICE';
  const stem = String(b.stem || '').trim().slice(0, 3000);
  if (stem.length < 5) return fail(400, 'STEM_REQUIRED', 'Soru metnini yazın.');
  const count = Number(t.option_count) || 4;
  const options = kind === 'TRUE_FALSE' ? TF_OPTIONS : (Array.isArray(b.options) ? b.options : []).map((o: unknown) => String(o ?? '').trim().slice(0, 500)).slice(0, count);
  if (kind === 'MULTIPLE_CHOICE' && (options.length !== count || options.some((o: string) => !o))) return fail(400, 'OPTIONS_REQUIRED', `${count} şıkkın hepsini yazın.`);
  const answer = String(b.correctAnswer || '').toUpperCase();
  if (!LETTERS.slice(0, options.length).includes(answer)) return fail(400, 'ANSWER_REQUIRED', 'Doğru cevabı seçin.');
  const subjectId = String(b.subjectId || '') || null;
  const mine = await teacherSubjects(env, user);
  if (subjectId && mine && !mine.includes(subjectId)) return fail(403, 'SUBJECT_FORBIDDEN', 'Bu derste soru yazma yetkiniz yok.');
  const qid = uuid('qb'); const order = Number((await all<any>(env.DB.prepare(`SELECT coalesce(max(sort_order),0) m FROM quick_test_questions WHERE test_id=?`).bind(t.id)))[0]?.m || 0) + 1;
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO question_bank(id,owner_type,owner_id,grade_level,subject_id,question_type,difficulty,stem_text,options_json,correct_answer,copyright_status,review_status,source_label,origin_kind)
      VALUES(?,'USER',?,?,?,'MULTIPLE_CHOICE',3,?,?,?,'USER_PROVIDED','DRAFT',?,'TEACHER_WRITTEN')`).bind(qid, user.id, t.grade_level ?? null, subjectId, stem, JSON.stringify(options), answer, kind === 'TRUE_FALSE' ? 'Öğretmenin sorusu · doğru-yanlış' : 'Öğretmenin sorusu'),
    env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,question_bank_id,correct_answer) VALUES(?,?,?,'BANK',?,?)`).bind(uuid('qtq'), t.id, order, qid, answer),
    env.DB.prepare(`UPDATE quick_tests SET rights_declared_by=coalesce(rights_declared_by,?),rights_declared_at=coalesce(rights_declared_at,CURRENT_TIMESTAMP),updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(user.id, t.id),
    env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(uuid('aud'), user.id, t.institution_id, 'QUICK_TEST_OWN_QUESTION_ADDED', 'quick_test', t.id, JSON.stringify({ questionId: qid, type: kind })),
  ]);
  return json({ ok: true, questionId: qid }, 201);
}

export async function handlePoolPicker(env: Env, user: AuthUser, url: URL, method: string): Promise<Response | null> {
  if (method !== 'GET') return null;
  if (url.pathname === '/api/quick-tests/pool-subjects') return subjects(env, user, url);
  if (url.pathname === '/api/quick-tests/my-subjects') return mySubjects(env, user);
  if (url.pathname === '/api/quick-tests/my-questions') return myQuestions(env, user, url);
  if (url.pathname === '/api/quick-tests/pool-outcomes') return outcomes(env, user, url);
  if (url.pathname === '/api/quick-tests/pool-search') return search(env, user, url);
  return null;
}

/**
 * Karma sınav 2b: open-ended, fill-in-the-blank and matching questions the teacher writes. Same ownership as the
 * multiple-choice ones (the teacher's own, never in the common pool). The key is kept with the question so it can be
 * used again from "Benim sorularım"; points are per test.
 */
export function readOtherKind(b: any): { qtype: Exclude<QType, 'MC'>; stem: string; options: any; key: string | null; rubric: string | null; points: number; lines: number | null } | { error: string } {
  const qtype = b.type as Exclude<QType, 'MC'>;
  const stem = String(b.stem || '').trim().slice(0, 3000);
  if (stem.length < 5) return { error: 'Soru metnini yazın.' };
  const points = b.points === undefined || b.points === null || b.points === '' ? (qtype === 'OPEN' ? 5 : 2) : Math.round(Number(b.points) * 100) / 100;
  if (!Number.isFinite(points) || points <= 0 || points > 100) return { error: 'Puan 0 ile 100 arasında olmalı.' };
  if (qtype === 'OPEN') {
    const lines = Math.round(Number(b.answerLines ?? 4));
    if (!Number.isInteger(lines) || lines < 1 || lines > 20) return { error: 'Cevap satırı 1 ile 20 arasında olmalı.' };
    return { qtype, stem, options: [], key: null, rubric: String(b.rubric || '').trim().slice(0, 1500) || null, points, lines };
  }
  if (qtype === 'FILL') {
    const n = blanksIn(stem);
    if (!n) return { error: 'Boşlukları soru metninde ___ (üç alt çizgi) ile gösterin.' };
    if (n > MAX_BLANKS) return { error: `Bir soruda en fazla ${MAX_BLANKS} boşluk olabilir.` };
    const raw: any[] = Array.isArray(b.blanks) ? b.blanks : [];
    const key = Array.from({ length: n }, (_, i) => String(raw[i] ?? '').split('/').map((x) => x.trim().slice(0, 200)).filter((x) => normalizeFill(x)));
    if (key.some((k) => !k.length)) return { error: 'Her boşluğun doğru cevabını yazın (birden çok doğru varsa / ile ayırın).' };
    return { qtype, stem, options: [], key: JSON.stringify(key), rubric: null, points, lines: null };
  }
  const pairs: any[] = (Array.isArray(b.pairs) ? b.pairs : []).map((p: any) => ({ left: String(p?.left ?? '').trim().slice(0, 300), right: String(p?.right ?? '').trim().slice(0, 300) })).filter((p: any) => p.left || p.right);
  if (pairs.length < 2) return { error: 'En az iki eşleştirme yazın.' };
  if (pairs.length > MAX_PAIRS) return { error: `En fazla ${MAX_PAIRS} eşleştirme olabilir.` };
  if (pairs.some((p) => !p.left || !p.right)) return { error: 'Her satırın iki tarafını da doldurun.' };
  // The right column is shown shuffled; the key says where each left item's partner went.
  const order = pairs.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  if (order.every((v, i) => v === i) && order.length > 1) order.push(order.shift()!);
  const right = order.map((i) => pairs[i].right);
  const key = pairs.map((_, i) => order.indexOf(i));
  return { qtype, stem, options: { left: pairs.map((p) => p.left), right }, key: JSON.stringify(key), rubric: null, points, lines: null };
}

async function addOtherKind(env: Env, user: AuthUser, t: any, b: any) {
  const v = readOtherKind(b);
  if ('error' in v) return fail(400, 'VALIDATION_ERROR', v.error);
  const subjectId = String(b.subjectId || '') || null;
  const mine = await teacherSubjects(env, user);
  if (subjectId && mine && !mine.includes(subjectId)) return fail(403, 'SUBJECT_FORBIDDEN', 'Bu derste soru yazma yetkiniz yok.');
  const qid = uuid('qb'); const order = Number((await all<any>(env.DB.prepare(`SELECT coalesce(max(sort_order),0) m FROM quick_test_questions WHERE test_id=?`).bind(t.id)))[0]?.m || 0) + 1;
  const label = { OPEN: 'Öğretmenin sorusu · açık uçlu', FILL: 'Öğretmenin sorusu · boşluk doldurma', MATCH: 'Öğretmenin sorusu · eşleştirme' }[v.qtype];
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO question_bank(id,owner_type,owner_id,grade_level,subject_id,question_type,difficulty,stem_text,options_json,correct_answer,solution_text,copyright_status,review_status,source_label,origin_kind)
      VALUES(?,'USER',?,?,?,?,3,?,?,?,?,'USER_PROVIDED','DRAFT',?,'TEACHER_WRITTEN')`).bind(qid, user.id, t.grade_level ?? null, subjectId, BANK_TYPE[v.qtype], v.stem, JSON.stringify(v.options), v.key, v.rubric, label),
    env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,question_bank_id,correct_answer,qtype,points,answer_json,answer_lines) VALUES(?,?,?,'BANK',?,NULL,?,?,?,?)`)
      .bind(uuid('qtq'), t.id, order, qid, v.qtype, v.points, v.qtype === 'OPEN' ? JSON.stringify({ rubric: v.rubric || '' }) : v.key, v.lines),
    env.DB.prepare(`UPDATE quick_tests SET rights_declared_by=coalesce(rights_declared_by,?),rights_declared_at=coalesce(rights_declared_at,CURRENT_TIMESTAMP),updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(user.id, t.id),
    env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(uuid('aud'), user.id, t.institution_id, 'QUICK_TEST_OWN_QUESTION_ADDED', 'quick_test', t.id, JSON.stringify({ questionId: qid, type: v.qtype })),
  ]);
  return json({ ok: true, questionId: qid }, 201);
}
