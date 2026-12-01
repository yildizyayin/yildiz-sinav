import type { AuthUser, Env } from '../types';
import { all, json, one, uuid } from './db';

/**
 * S044 Hızlı Test — the Studio's quick path (reference: onlinetestmaker.net, made easier and faster):
 *  1. Questions: crop them from a PDF or a photo in the browser (or take an approved Studio test from the pool).
 *  2. Mark each answer with one tap, reorder, and print the test with a phone-readable optical form and answer key.
 *  3. Or run it as a timed online exam: students join with a code, the clock runs on the server, answers are saved
 *     as they go and the exam is handed in by itself when time is up.
 *
 * Governance: cropped questions stay private to the institution and never enter the governed question pool; the
 * person declares that they may use the material. Pool questions come only from APPROVED Studio items.
 */
import { QTYPE_LABEL, blanksIn, cleanAnswer, keyReady, keyText, markQuestion, matchSides, parseKey, pointsMode, qtypeOf, scorePoints, type Grade, type ScoreQ } from './quick-test-kinds';
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
/** A paper attempt's non-multiple-choice answer: written on paper, only the teacher's points count. */
const PAPER_MARK = '__kagit__';
const MAX_IMAGE = 1_500_000;
const MAX_QUESTIONS = 120;
const fail = (status: number, code: string, message: string, details?: unknown) => json({ ok: false, error: { code, message, ...(details ? { details } : {}) } }, status);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (v: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(24)).buffer);
const sqlTime = (d: Date) => d.toISOString().replace('T', ' ').slice(0, 19);
const parseTime = (v: unknown) => { const s = String(v || ''); const d = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z'); return Number.isNaN(d.getTime()) ? null : d; };
const clean = (v: unknown, max: number) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
function sniff(bytes: Uint8Array): 'png' | 'jpg' | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpg';
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Staff side
// ---------------------------------------------------------------------------------------------------------------
const STAFF = ['SUPER_ADMIN', 'INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER'];

async function ownedTest(env: Env, user: AuthUser, id: string) {
  const t = await one<any>(env.DB.prepare(`SELECT * FROM quick_tests WHERE id=? AND status='ACTIVE'`).bind(id));
  if (!t) return null;
  if (user.role === 'SUPER_ADMIN') return t;
  if (t.institution_id !== user.institution_id) return null;
  if (user.role === 'INSTITUTION_MANAGER' || t.created_by === user.id) return t;
  return null;
}

function settingsOf(t: any) { try { const s = JSON.parse(t.layout_json || '{}'); return { columns: s.columns === 1 ? 1 : s.columns === 2 ? 2 : 0, wrongDivisor: [0, 3, 4].includes(Number(s.wrongDivisor)) ? Number(s.wrongDivisor) : 0 }; } catch { return { columns: 0, wrongDivisor: 0 }; } }

async function questionsOf(env: Env, testId: string) {
  return all<any>(env.DB.prepare(`SELECT q.id,q.sort_order,q.kind,q.image_key,q.image_width,q.image_height,q.correct_answer,q.question_bank_id,b.stem_text,b.options_json,q.qtype,q.points,q.answer_json,q.answer_lines
    FROM quick_test_questions q LEFT JOIN question_bank b ON b.id=q.question_bank_id WHERE q.test_id=? ORDER BY q.sort_order,q.created_at`).bind(testId));
}

function bankOptions(raw: string | null): string[] {
  try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v.map((o: any) => typeof o === 'string' ? o : String(o?.text ?? o?.label ?? '')) : Object.values(v || {}).map(String); } catch { return []; }
}

async function listTests(env: Env, user: AuthUser, url: URL) {
  const inst = user.role === 'SUPER_ADMIN' ? url.searchParams.get('institutionId') : user.institution_id;
  const mine = user.role === 'TEACHER' || user.role === 'GUIDANCE_TEACHER';
  const where = [`t.status='ACTIVE'`]; const args: unknown[] = [];
  if (inst) { where.push('t.institution_id=?'); args.push(inst); } else if (user.role !== 'SUPER_ADMIN') return fail(403, 'FORBIDDEN', 'Kurum kapsamı bulunamadı.');
  if (mine) { where.push('t.created_by=?'); args.push(user.id); }
  const rows = await all<any>(env.DB.prepare(`SELECT t.id,t.title,t.grade_level,t.subject_label,t.option_count,t.source_kind,t.updated_at,i.name institution_name,
      (SELECT count(*) FROM quick_test_questions q WHERE q.test_id=t.id) questions,
      (SELECT count(*) FROM quick_test_questions q WHERE q.test_id=t.id AND q.correct_answer IS NULL) unanswered,
      (SELECT count(*) FROM quick_test_attempts a WHERE a.test_id=t.id AND a.submitted_at IS NOT NULL) results,
      (SELECT code FROM quick_test_sessions s WHERE s.test_id=t.id AND s.status='OPEN' AND s.closes_at>CURRENT_TIMESTAMP ORDER BY s.created_at DESC LIMIT 1) open_code
    FROM quick_tests t JOIN institutions i ON i.id=t.institution_id WHERE ${where.join(' AND ')} ORDER BY t.updated_at DESC LIMIT 200`).bind(...args));
  return json({ ok: true, tests: rows });
}

async function createTest(request: Request, env: Env, user: AuthUser) {
  const b: any = await request.json().catch(() => ({}));
  const institutionId = user.role === 'SUPER_ADMIN' ? clean(b.institutionId, 100) : user.institution_id;
  if (!institutionId) return fail(400, 'INSTITUTION_REQUIRED', 'Kurum seçin.');
  if (!(await one(env.DB.prepare('SELECT 1 x FROM institutions WHERE id=?').bind(institutionId)))) return fail(404, 'INSTITUTION_NOT_FOUND', 'Kurum bulunamadı.');
  const title = clean(b.title, 140);
  if (title.length < 3) return fail(400, 'VALIDATION_ERROR', 'Testin adını yazın (en az 3 harf).');
  if (b.rightsDeclared !== true) return fail(400, 'RIGHTS_REQUIRED', 'Soruları kullanma hakkınız olduğunu onaylayın.');
  const grade = b.gradeLevel == null || b.gradeLevel === '' ? null : Number(b.gradeLevel);
  if (grade != null && (!Number.isInteger(grade) || grade < 1 || grade > 12)) return fail(400, 'VALIDATION_ERROR', 'Sınıf düzeyi 1–12 olmalı.');
  const optionCount = Number(b.optionCount) === 5 ? 5 : 4;
  const id = uuid('qt');
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO quick_tests(id,institution_id,created_by,title,grade_level,subject_label,option_count,source_kind,rights_declared_by,rights_declared_at,layout_json) VALUES(?,?,?,?,?,?,?,'CROP',?,CURRENT_TIMESTAMP,?)`)
      .bind(id, institutionId, user.id, title, grade, clean(b.subjectLabel, 60) || null, optionCount, user.id, JSON.stringify({ columns: 0, wrongDivisor: 0 })),
    env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(uuid('aud'), user.id, institutionId, 'QUICK_TEST_CREATED', 'quick_test', id, JSON.stringify({ title, rightsDeclared: true })),
  ]);
  return json({ ok: true, id }, 201);
}

async function testDetail(env: Env, user: AuthUser, t: any) {
  const [questions, sessions] = await Promise.all([questionsOf(env, t.id), all<any>(env.DB.prepare(`SELECT s.*,(SELECT count(*) FROM quick_test_attempts a WHERE a.session_id=s.id) started,(SELECT count(*) FROM quick_test_attempts a WHERE a.session_id=s.id AND a.submitted_at IS NOT NULL) submitted FROM quick_test_sessions s WHERE s.test_id=? ORDER BY s.created_at DESC`).bind(t.id))]);
  const { suggestionsFor } = await import('./pool-suggestions');
  const suggested = await suggestionsFor(env, questions.filter((q) => q.kind === 'IMAGE').map((q) => q.id));
  return json({ ok: true, test: { ...t, settings: settingsOf(t) }, questions: questions.map((q) => ({ id: q.id, kind: q.kind, correctAnswer: q.correct_answer, width: q.image_width, height: q.image_height, stem: q.kind === 'BANK' ? q.stem_text : undefined, options: q.kind === 'BANK' && (q.qtype || 'MC') === 'MC' ? bankOptions(q.options_json) : undefined, suggestion: suggested.get(q.id) || null, ...kindView(q, true) })), sessions, pending: await pendingCount(env, t.id) });
}

async function updateTest(request: Request, env: Env, user: AuthUser, t: any) {
  const b: any = await request.json().catch(() => ({}));
  const s = settingsOf(t);
  const title = b.title === undefined ? t.title : clean(b.title, 140);
  if (title.length < 3) return fail(400, 'VALIDATION_ERROR', 'Testin adını yazın (en az 3 harf).');
  const optionCount = b.optionCount === undefined ? t.option_count : Number(b.optionCount) === 5 ? 5 : 4;
  if (optionCount === 4 && (await one(env.DB.prepare(`SELECT 1 x FROM quick_test_questions WHERE test_id=? AND correct_answer='E'`).bind(t.id)))) return fail(409, 'E_ANSWER_USED', 'Bir sorunun cevabı E; şık sayısını 4 yapmadan önce o cevabı değiştirin.');
  if ((optionCount !== t.option_count || (b.wrongDivisor !== undefined && Number(b.wrongDivisor) !== s.wrongDivisor))) { const locked = await editLock(env, t); if (locked) return locked; }
  const next = { columns: b.columns === undefined ? s.columns : Number(b.columns) === 1 ? 1 : Number(b.columns) === 2 ? 2 : 0, wrongDivisor: b.wrongDivisor === undefined ? s.wrongDivisor : [0, 3, 4].includes(Number(b.wrongDivisor)) ? Number(b.wrongDivisor) : 0 };
  await env.DB.prepare(`UPDATE quick_tests SET title=?,option_count=?,layout_json=?,subject_label=COALESCE(?,subject_label),updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(title, optionCount, JSON.stringify(next), b.subjectLabel === undefined ? null : clean(b.subjectLabel, 60), t.id).run();
  return json({ ok: true });
}

/**
 * P01: once a student has an attempt (online or paper) or an online session is open, the questions, answers,
 * order and scoring are frozen so every result stays tied to the content and key it was taken with. A change
 * then means a new version (POST /copy); the old results keep the old key.
 */
async function editLock(env: Env, t: any): Promise<Response | null> {
  const attempt = await one<any>(env.DB.prepare(`SELECT 1 x FROM quick_test_attempts WHERE test_id=? LIMIT 1`).bind(t.id));
  if (attempt) return fail(409, 'TEST_LOCKED', 'Bu testte öğrenci cevabı var; sorular, cevaplar ve sıra artık değiştirilemez. Değişiklik için testi yeni sürüm olarak kopyalayın.');
  const open = await one<any>(env.DB.prepare(`SELECT 1 x FROM quick_test_sessions WHERE test_id=? AND status='OPEN' AND closes_at>? LIMIT 1`).bind(t.id, sqlTime(new Date())));
  if (open) return fail(409, 'TEST_LOCKED', 'Bu testin online sınavı açık; önce oturumu kapatın ya da testi yeni sürüm olarak kopyalayın.');
  return null;
}

async function copyTest(env: Env, user: AuthUser, t: any) {
  const questions = await all<any>(env.DB.prepare(`SELECT * FROM quick_test_questions WHERE test_id=? ORDER BY sort_order,created_at`).bind(t.id));
  const id = uuid('qt');
  const statements = [env.DB.prepare(`INSERT INTO quick_tests(id,institution_id,created_by,title,grade_level,subject_label,option_count,source_kind,studio_document_id,rights_declared_by,rights_declared_at,layout_json,version_of)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, t.institution_id, user.id, clean(`${t.title} (yeni sürüm)`, 140), t.grade_level, t.subject_label, t.option_count, t.source_kind, t.studio_document_id, t.rights_declared_by, t.rights_declared_at, t.layout_json, t.id)];
  for (const q of questions) {
    const qid = uuid('qtq');
    let key: string | null = null;
    if (q.kind === 'IMAGE') {
      // Each version owns its own image: deleting a question in one version never removes another's picture.
      const obj = await env.FILES.get(q.image_key);
      if (!obj) return fail(409, 'IMAGE_MISSING', `${q.sort_order}. sorunun görseli bulunamadı; kopya oluşturulmadı.`);
      key = `quick-tests/${t.institution_id}/${id}/${qid}.${String(q.image_key).endsWith('.png') ? 'png' : 'jpg'}`;
      await env.FILES.put(key, new Uint8Array(await obj.arrayBuffer()), { httpMetadata: { contentType: String(q.image_key).endsWith('.png') ? 'image/png' : 'image/jpeg' } });
    }
    statements.push(env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,image_key,image_width,image_height,question_bank_id,correct_answer,qtype,points,answer_json,answer_lines) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(qid, id, q.sort_order, q.kind, key, q.image_width, q.image_height, q.question_bank_id, q.correct_answer, q.qtype || 'MC', q.points ?? null, q.answer_json ?? null, q.answer_lines ?? null));
  }
  await env.DB.batch(statements);
  return json({ ok: true, id, versionOf: t.id }, 201);
}

async function addImageQuestion(request: Request, env: Env, user: AuthUser, t: any) {
  if (t.source_kind !== 'CROP') return fail(409, 'POOL_TEST', 'Havuzdan gelen teste görsel soru eklenmez; yeni bir hızlı test açın.');
  const locked = await editLock(env, t); if (locked) return locked;
  const count = Number((await one<any>(env.DB.prepare('SELECT count(*) c FROM quick_test_questions WHERE test_id=?').bind(t.id)))?.c || 0);
  if (count >= MAX_QUESTIONS) return fail(409, 'TOO_MANY_QUESTIONS', `Bir testte en fazla ${MAX_QUESTIONS} soru olabilir.`);
  const form = await request.formData().catch(() => null);
  const file = form?.get('image');
  if (!(file instanceof File)) return fail(400, 'IMAGE_REQUIRED', 'Kırpılan soru görseli gelmedi.');
  if (file.size > MAX_IMAGE) return fail(413, 'IMAGE_TOO_LARGE', 'Kırpılan görsel çok büyük (en fazla 1,5 MB).');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = sniff(bytes);
  if (!format) return fail(400, 'IMAGE_FORMAT', 'Görsel PNG veya JPEG olmalı.');
  const width = Math.round(Number(form?.get('width')) || 0), height = Math.round(Number(form?.get('height')) || 0);
  if (width < 20 || height < 20 || width > 5000 || height > 5000) return fail(400, 'IMAGE_SIZE', 'Kırpılan alan çok küçük ya da geçersiz.');
  const answer = String(form?.get('correctAnswer') || '').toUpperCase();
  const correct = [...LETTERS.slice(0, t.option_count), 'X'].includes(answer) ? answer : null;
  const id = uuid('qtq');
  const key = `quick-tests/${t.institution_id}/${t.id}/${id}.${format === 'png' ? 'png' : 'jpg'}`;
  await env.FILES.put(key, bytes, { httpMetadata: { contentType: format === 'png' ? 'image/png' : 'image/jpeg' } });
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,image_key,image_width,image_height,correct_answer) VALUES(?,?,(SELECT COALESCE(MAX(sort_order),0)+1 FROM quick_test_questions WHERE test_id=?),'IMAGE',?,?,?,?)`).bind(id, t.id, t.id, key, width, height, correct),
    env.DB.prepare('UPDATE quick_tests SET updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(t.id),
  ]);
  return json({ ok: true, question: { id, kind: 'IMAGE', correctAnswer: correct, width, height } }, 201);
}

async function setAnswer(request: Request, env: Env, t: any, qid: string) {
  const locked = await editLock(env, t); if (locked) return locked;
  const b: any = await request.json().catch(() => ({}));
  const row = await one<any>(env.DB.prepare('SELECT id,qtype FROM quick_test_questions WHERE id=? AND test_id=?').bind(qid, t.id));
  if (!row) return fail(404, 'NOT_FOUND', 'Soru bulunamadı.');
  if (b.points !== undefined) {
    const pts = b.points === null || b.points === '' ? null : Math.round(Number(b.points) * 100) / 100;
    if (pts !== null && (!Number.isFinite(pts) || pts <= 0 || pts > 100)) return fail(400, 'VALIDATION_ERROR', 'Puan 0 ile 100 arasında olmalı.');
    await env.DB.prepare('UPDATE quick_test_questions SET points=? WHERE id=?').bind(pts, qid).run();
    if (b.correctAnswer === undefined) { await env.DB.prepare('UPDATE quick_tests SET updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(t.id).run(); return json({ ok: true }); }
  }
  if ((row.qtype || 'MC') !== 'MC') return fail(400, 'VALIDATION_ERROR', 'Bu sorunun cevabı şıkla seçilmez.');
  const answer = b.correctAnswer == null || b.correctAnswer === '' ? null : String(b.correctAnswer).toUpperCase();
  if (answer !== null && ![...LETTERS.slice(0, t.option_count), 'X'].includes(answer)) return fail(400, 'VALIDATION_ERROR', `Cevap ${LETTERS.slice(0, t.option_count).join(', ')} ya da iptal (X) olmalı.`);
  const r = await env.DB.prepare('UPDATE quick_test_questions SET correct_answer=? WHERE id=? AND test_id=?').bind(answer, qid, t.id).run();
  if (!r.meta.changes) return fail(404, 'NOT_FOUND', 'Soru bulunamadı.');
  await env.DB.prepare('UPDATE quick_tests SET updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(t.id).run();
  return json({ ok: true });
}

async function deleteQuestion(env: Env, t: any, qid: string) {
  const q = await one<any>(env.DB.prepare('SELECT image_key FROM quick_test_questions WHERE id=? AND test_id=?').bind(qid, t.id));
  if (!q) return fail(404, 'NOT_FOUND', 'Soru bulunamadı.');
  if (await one(env.DB.prepare(`SELECT 1 x FROM quick_test_attempts WHERE test_id=? AND submitted_at IS NOT NULL`).bind(t.id))) return fail(409, 'HAS_RESULTS', 'Bu testte teslim edilmiş sonuç var; soru silinemez. Testi kopyalayıp yenisinde düzenleyin.');
  const locked = await editLock(env, t); if (locked) return locked;
  await env.DB.prepare('DELETE FROM quick_test_questions WHERE id=?').bind(qid).run();
  if (q.image_key) { try { await env.FILES.delete(q.image_key); } catch { /* file cleanup is best effort */ } }
  return json({ ok: true });
}

async function reorder(request: Request, env: Env, t: any) {
  const locked = await editLock(env, t); if (locked) return locked;
  const b: any = await request.json().catch(() => ({}));
  const ids: string[] = Array.isArray(b.ids) ? b.ids.map(String) : [];
  const existing = (await all<any>(env.DB.prepare('SELECT id FROM quick_test_questions WHERE test_id=?').bind(t.id))).map((r) => r.id);
  if (ids.length !== existing.length || new Set(ids).size !== ids.length || ids.some((x) => !existing.includes(x))) return fail(400, 'VALIDATION_ERROR', 'Sıralama listesi testteki sorularla uyuşmuyor; sayfayı yenileyin.');
  await env.DB.batch(ids.map((id, i) => env.DB.prepare('UPDATE quick_test_questions SET sort_order=? WHERE id=? AND test_id=?').bind(i + 1, id, t.id)));
  return json({ ok: true });
}

async function questionImage(env: Env, testId: string, qid: string) {
  const q = await one<any>(env.DB.prepare(`SELECT image_key FROM quick_test_questions WHERE id=? AND test_id=? AND kind='IMAGE'`).bind(qid, testId));
  if (!q) return fail(404, 'NOT_FOUND', 'Görsel bulunamadı.');
  const obj = await env.FILES.get(q.image_key);
  if (!obj) return fail(404, 'NOT_FOUND', 'Görsel bulunamadı.');
  return new Response(obj.body, { headers: { 'Content-Type': q.image_key.endsWith('.png') ? 'image/png' : 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
}

/**
 * A Studio document's APPROVED pool questions (booklet A, in its stored order) as a quick test, for online delivery.
 * P01: every gate is checked again at the moment of the switch — the document's owner (a teacher only their own),
 * the teacher's subject assignment for every question, editorial approval, usage rights (no RESTRICTED or
 * user-provided material), pool ownership (platform or this institution), and media. Any lookup that fails stops
 * the switch; nothing is assumed to be "without media".
 */
async function fromStudio(env: Env, user: AuthUser, docId: string, request?: Request) {
  // Test Hazırla "+ Soru ekle (PDF / fotoğraf)" (owner, 27 Nov 2026): the test moves to Hızlı Test with its pool
  // questions so cropped ones can join them. The person declares the right to use what they will crop, as for any
  // cropped test; the pool questions pass every gate below again. The Studio draft is archived, never edited.
  const body: any = request ? await request.json().catch(() => ({})) : {};
  const forCrops = body?.addCrops === true;
  if (forCrops && body?.rightsDeclared !== true) return fail(400, 'RIGHTS_REQUIRED', 'Ekleyeceğiniz soruları kullanma hakkınız olduğunu onaylayın.');
  const doc = await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(docId));
  if (!doc) return fail(404, 'NOT_FOUND', 'Studio belgesi bulunamadı.');
  if (user.role !== 'SUPER_ADMIN' && doc.institution_id !== user.institution_id) return fail(403, 'FORBIDDEN', 'Bu belgeye erişiminiz yok.');
  if (!doc.institution_id) return fail(400, 'INSTITUTION_REQUIRED', 'Belgenin kurumu yok.');
  if ((user.role === 'TEACHER' || user.role === 'GUIDANCE_TEACHER') && doc.created_by !== user.id) return fail(403, 'FORBIDDEN', 'Öğretmen yalnız kendi hazırladığı Studio belgesini online sınava çevirebilir.');
  let items: any[];
  try {
    items = await all<any>(env.DB.prepare(`SELECT q.id,q.correct_answer,q.review_status,q.option_count,q.copyright_status,q.owner_type,q.owner_id,q.subject_id,q.stem_group_id,
        COALESCE(q.question_type,'MULTIPLE_CHOICE') question_type,
        (SELECT count(*) FROM question_assets a WHERE a.question_id=q.id) assets,
        (SELECT count(*) FROM question_content_blocks b WHERE b.question_id=q.id) blocks
      FROM studio_document_items i JOIN question_bank q ON q.id=i.question_id WHERE i.document_id=? AND i.booklet_code='A' ORDER BY i.sort_order`).bind(docId));
  } catch {
    return fail(503, 'MEDIA_CHECK_FAILED', 'Soruların medya bilgisi doğrulanamadı; online sınav oluşturulmadı. Biraz sonra tekrar deneyin.');
  }
  if (!items.length) return fail(409, 'EMPTY', 'Belgede soru yok.');
  const at = (i: number) => `${i + 1}. soru`;
  let k = items.findIndex((q) => q.review_status !== 'APPROVED');
  if (k >= 0) return fail(409, 'NOT_APPROVED', `${at(k)} onaylı değil; online sınava yalnız onaylı sorular çıkar.`);
  k = items.findIndex((q) => !['OWNED', 'LICENSED', 'PUBLIC_DOMAIN'].includes(String(q.copyright_status)));
  if (k >= 0) return fail(409, 'RIGHTS_NOT_CLEARED', `${at(k)} kullanım hakkı açısından online sınava uygun değil (telif durumu: ${rightsLabel(items[k].copyright_status)}).`);
  k = items.findIndex((q) => !((q.owner_type || 'PLATFORM') === 'PLATFORM' || (q.owner_type === 'INSTITUTION' && q.owner_id === doc.institution_id)));
  if (k >= 0) return fail(409, 'OWNERSHIP_MISMATCH', `${at(k)} bu kurumun kullanabileceği havuzda değil.`);
  k = items.findIndex((q) => q.question_type !== 'MULTIPLE_CHOICE');
  if (k >= 0) return fail(409, 'NOT_MULTIPLE_CHOICE', `${at(k)} çoktan seçmeli değil.`);
  // P03: a stem group goes online with its shared text shown above each of its questions — only an approved text.
  { const { sharedPassages } = await import('./studio-booklets'); const shared = await sharedPassages(env, items.map((q) => q.id));
    k = items.findIndex((q) => shared.unapproved.includes(q.id));
    if (k >= 0) return fail(409, 'STEM_GROUP_NOT_APPROVED', `${at(k)} ortak kök metni henüz onaylanmadı; onaylanmayan metin online sınavda gösterilmez.`); }
  k = items.findIndex((q) => Number(q.assets) > 0 || Number(q.blocks) > 0);
  if (k >= 0) return fail(409, 'VISUAL_QUESTION', forCrops ? `${at(k)} görsel, tablo veya grafik içeriyor; bu tür sorular Hızlı Test’e taşınamaz. O soruyu “Başka soru” ile değiştirip tekrar deneyin.` : `${at(k)} görsel, tablo veya grafik içeriyor; bu tür sorular şimdilik yalnız kâğıt (PDF) olarak verilir.`);
  if (user.role === 'TEACHER') {
    const subjects = [...new Set(items.map((q) => q.subject_id).filter(Boolean))] as string[];
    if (subjects.length !== new Set(items.map((q) => q.subject_id || '')).size) return fail(403, 'SUBJECT_REQUIRED', 'Dersi belirtilmemiş soru var; branş yetkisi doğrulanamadı.');
    for (const subject of subjects) {
      const ok = await one(env.DB.prepare(`SELECT 1 ok FROM teacher_assignments WHERE user_id=? AND institution_id=? AND active=1 AND assignment_type='SUBJECT' AND subject_id=? LIMIT 1`).bind(user.id, doc.institution_id, subject));
      if (!ok) return fail(403, 'SUBJECT_FORBIDDEN', 'Belgede branş yetkiniz olmayan bir dersin sorusu var.');
    }
  }
  const optionCount = items.some((q) => Number(q.option_count) === 5) ? 5 : 4;
  const id = uuid('qt');
  if (forCrops) {
    const reached = await one<any>(env.DB.prepare(`SELECT (SELECT COUNT(*) FROM studio_delivery_links WHERE document_id=?)+(SELECT COUNT(*) FROM assessment_runs WHERE source_type='QUESTION_BANK' AND source_id=?) n`).bind(docId, docId));
    if (Number(reached?.n || 0) > 0) return fail(409, 'TEST_LOCKED', 'Bu test öğrencilere ulaştı; önce Testlerim’den “Kopyala ve düzenle” ile yeni bir test yapın.');
    const subject = doc.subject_id ? await one<any>(env.DB.prepare('SELECT name FROM subjects WHERE id=?').bind(doc.subject_id)) : null;
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO quick_tests(id,institution_id,created_by,title,grade_level,subject_label,option_count,source_kind,studio_document_id,rights_declared_by,rights_declared_at,layout_json) VALUES(?,?,?,?,?,?,?,'CROP',NULL,?,CURRENT_TIMESTAMP,?)`)
        .bind(id, doc.institution_id, user.id, clean(doc.title, 140), doc.grade_level, subject?.name || null, optionCount, user.id, JSON.stringify({ columns: 0, wrongDivisor: 0 })),
      ...items.map((q, i) => env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,question_bank_id,correct_answer) VALUES(?,?,?,'BANK',?,?)`).bind(uuid('qtq'), id, i + 1, q.id, LETTERS.includes(String(q.correct_answer || '').toUpperCase()) ? String(q.correct_answer).toUpperCase() : null)),
      env.DB.prepare(`UPDATE studio_documents SET status='ARCHIVED',updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(docId),
      env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(uuid('aud'), user.id, doc.institution_id, 'QUICK_TEST_FROM_STUDIO_FOR_CROPS', 'quick_test', id, JSON.stringify({ studioDocumentId: docId, poolQuestions: items.length, rightsDeclared: true })),
    ]);
    return json({ ok: true, id, moved: true }, 201);
  }
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO quick_tests(id,institution_id,created_by,title,grade_level,option_count,source_kind,studio_document_id,layout_json) VALUES(?,?,?,?,?,?,'POOL',?,?)`).bind(id, doc.institution_id, user.id, doc.title, doc.grade_level, optionCount, docId, JSON.stringify({ columns: 0, wrongDivisor: 0 })),
    ...items.map((q, i) => env.DB.prepare(`INSERT INTO quick_test_questions(id,test_id,sort_order,kind,question_bank_id,correct_answer) VALUES(?,?,?,'BANK',?,?)`).bind(uuid('qtq'), id, i + 1, q.id, LETTERS.includes(String(q.correct_answer || '').toUpperCase()) ? String(q.correct_answer).toUpperCase() : null)),
  ]);
  return json({ ok: true, id }, 201);
}
const rightsLabel = (v: unknown) => String(v ?? "bilinmiyor");

// ---------------------------------------------------------------------------------------------------------------
// P02: page settings, print check and page plan
// ---------------------------------------------------------------------------------------------------------------
async function printSettingsOf(t: any) {
  const { normalizeLayoutSettings, DEFAULT_LAYOUT_SETTINGS } = await import('./print-layout');
  let raw: any; try { raw = JSON.parse(t.layout_json || '{}').print; } catch { raw = undefined; }
  if (raw === undefined) { const c = settingsOf(t).columns; return { ok: true as const, value: { ...DEFAULT_LAYOUT_SETTINGS, columns: c === 1 ? 1 : c === 2 ? 2 : 'AUTO' } as any }; }
  return normalizeLayoutSettings(raw, { allowAuto: true });
}

type QIssue = { code: string; message: string; questionId: string | null; target: string };
const RIGHTS_OK = ['OWNED', 'LICENSED', 'PUBLIC_DOMAIN'];

async function quickRevision(env: Env, t: any, questions: any[], settings: unknown) {
  const { contentRevision } = await import('./print-layout');
  const bank = questions.filter((q) => q.question_bank_id).map((q) => q.question_bank_id);
  const rows = bank.length ? await all<any>(env.DB.prepare(`SELECT id,updated_at,stem_text,options_json,review_status,copyright_status FROM question_bank WHERE id IN (${bank.map(() => '?').join(',')}) ORDER BY id`).bind(...bank)) : [];
  const { sharedPassages } = await import('./studio-booklets');
  const shared = await sharedPassages(env, bank);
  const passages = [...shared.byQuestion.entries()].sort(([x], [y]) => x.localeCompare(y)).map(([id, p]) => [id, p.groupId, p.title, p.text]);
  return contentRevision(['quick-v1', t.title, t.option_count, settings ?? null, questions.map((q) => [q.id, q.sort_order, q.kind, q.image_key, q.image_width, q.image_height, q.correct_answer, q.question_bank_id, ...((q.qtype || 'MC') !== 'MC' || q.points != null ? [q.qtype, q.points, q.answer_json, q.answer_lines] : [])]), rows, ...(passages.length || shared.unapproved.length ? [passages, shared.unapproved] : [])]);
}

export async function quickPrintCheck(env: Env, t: any) {
  const pdf = await import('./quick-test-pdf');
  const LOW_DPI_WARNING = 150;
  const questions = await questionsOf(env, t.id);
  const blockers: QIssue[] = [], warnings: QIssue[] = [];
  const settings = await printSettingsOf(t);
  if (!settings.ok) for (const e of settings.errors) blockers.push({ code: e.code, message: e.message, questionId: null, target: 'SETTINGS' });
  if (!questions.length) blockers.push({ code: 'EMPTY', message: 'Teste henüz soru eklenmedi.', questionId: null, target: 'CONTENT' });
  const letters = LETTERS.slice(0, t.option_count);
  questions.forEach((q, i) => { if ((q.qtype || 'MC') === 'MC') { if (!q.correct_answer || ![...letters, 'X'].includes(q.correct_answer)) blockers.push({ code: 'MISSING_ANSWER_KEY', message: `${i + 1}. sorunun doğru cevabını işaretleyin.`, questionId: q.id, target: 'ANSWER_KEY' }); } else if (!keyReady(asScoreQ(q))) blockers.push({ code: 'MISSING_ANSWER_KEY', message: `${i + 1}. sorunun cevap anahtarı eksik.`, questionId: q.id, target: 'ANSWER_KEY' }); });
  if (questions.some((q) => (q.qtype || 'MC') !== 'MC')) warnings.push({ code: 'OPTICAL_MC_ONLY', message: 'Optik form yalnız çoktan seçmeli soruları okur. Açık uçlu, boşluk doldurma ve eşleştirme sorularının puanını Sonuçlar › Puanlanacaklar ekranından girersiniz.', questionId: null, target: 'OPTICAL' });
  if (questions.length && questions.every((q) => (q.qtype || 'MC') === 'MC' && q.correct_answer === 'X')) blockers.push({ code: 'ALL_CANCELLED', message: 'Bütün sorular iptal; en az bir geçerli soru gerekir.', questionId: null, target: 'ANSWER_KEY' });
  if (t.source_kind === 'CROP') {
    if (!t.rights_declared_by) blockers.push({ code: 'RIGHTS_NOT_DECLARED', message: 'Kırpılan materyali kullanma hakkınız olduğunu beyan edin.', questionId: null, target: 'RIGHTS' });
    // A rights declaration is not an editorial review: say so, never present cropped questions as approved.
    warnings.push({ code: 'NOT_EDITORIALLY_REVIEWED', message: 'Kırpılan sorular kuruma özeldir ve editoryal onaydan geçmemiştir; kullanım hakkı beyanı onay yerine geçmez.', questionId: null, target: 'APPROVAL' });
  }
  // Pool questions are checked whatever the test's source: a test moved from Test Hazırla keeps its pool questions
  // next to the cropped ones, and each pool question must still be approved and cleared for print.
  if (t.source_kind !== 'CROP' || questions.some((q) => q.question_bank_id)) {
    const bank = questions.filter((q) => q.question_bank_id).map((q) => q.question_bank_id);
    const rows = bank.length ? await all<any>(env.DB.prepare(`SELECT id,review_status,copyright_status,owner_type,owner_id FROM question_bank WHERE id IN (${bank.map(() => '?').join(',')})`).bind(...bank)) : [];
    // karma sınav 2 (1 Dec 2026): the creator's own written questions stand like cropped ones — declared, not reviewed
    const own = (r: any) => r?.owner_type === 'USER' && r?.owner_id === t.created_by;
    if (rows.some(own)) { if (!t.rights_declared_by) blockers.push({ code: 'RIGHTS_NOT_DECLARED', message: 'Yazdığınız soruları kullanma hakkınız olduğunu beyan edin.', questionId: null, target: 'RIGHTS' }); if (t.source_kind !== 'CROP') warnings.push({ code: 'NOT_EDITORIALLY_REVIEWED', message: 'Öğretmenin yazdığı sorular kuruma özeldir ve editoryal onaydan geçmemiştir.', questionId: null, target: 'APPROVAL' }); }
    questions.forEach((q, i) => { if (t.source_kind === 'CROP' && !q.question_bank_id) return; const r = rows.find((x) => x.id === q.question_bank_id); if (!r) blockers.push({ code: 'QUESTION_MISSING', message: `${i + 1}. soru artık havuzda yok.`, questionId: q.id, target: 'CONTENT' }); else if (own(r)) { /* checked above */ } else { if (r.review_status !== 'APPROVED') blockers.push({ code: 'NOT_APPROVED', message: `${i + 1}. soru onaylı değil.`, questionId: q.id, target: 'APPROVAL' }); if (!RIGHTS_OK.includes(String(r.copyright_status))) blockers.push({ code: 'RIGHTS_NOT_CLEARED', message: `${i + 1}. sorunun kullanım hakkı baskıya uygun değil.`, questionId: q.id, target: 'RIGHTS' }); } });
  }
  for (const [i, q] of questions.entries()) if (q.kind === 'IMAGE') {
    const obj = await env.FILES.get(q.image_key);
    if (!obj) { blockers.push({ code: 'PRINT_IMAGE_MISSING', message: `${i + 1}. sorunun görseli depoda yok.`, questionId: q.id, target: 'MEDIA' }); continue; }
    const head = new Uint8Array((await obj.arrayBuffer()).slice(0, 8));
    if (!sniff(head)) blockers.push({ code: 'PRINT_IMAGE_FORMAT_UNSUPPORTED', message: `${i + 1}. sorunun görseli PNG veya JPEG değil.`, questionId: q.id, target: 'MEDIA' });
  }
  const { STUDIO_OPTICAL_CAPACITY } = await import('./studio-pdf');
  const opticalIncluded = questions.length <= STUDIO_OPTICAL_CAPACITY;
  if (!opticalIncluded) warnings.push({ code: 'OPTICAL_NOT_INCLUDED', message: `Telefon optiği en fazla ${STUDIO_OPTICAL_CAPACITY} soruyu okutabilir; ${questions.length} soruluk bu kâğıt optik formsuz basılır. Online sınav veya elle giriş kullanın.`, questionId: null, target: 'OPTICAL' });
  let plan: any = null;
  if (!blockers.length && settings.ok) {
    try {
      const out = await pdf.layoutQuickTest(env, t, questions, await pdf.brandingFor(env, t.institution_id), settings.value);
      plan = out.plan;
      for (const o of out.overflow) { const q = questions.find((x) => x.id === o.questionId); if (q?.kind === 'IMAGE') warnings.push({ code: 'QUESTION_SHRUNK', message: `${o.no}. soru sütuna sığmadığı için küçültülerek basılacak.`, questionId: o.questionId, target: 'LAYOUT' }); else blockers.push({ code: 'PRINT_QUESTION_TOO_LONG', message: `${o.no}. soru sütuna sığmıyor.`, questionId: o.questionId, target: 'LAYOUT' }); }
      for (const p of out.plan.placements) if (p.minImageDpi !== undefined && p.minImageDpi < LOW_DPI_WARNING) warnings.push({ code: 'LOW_IMAGE_RESOLUTION', message: `${p.no}. sorunun görseli yaklaşık ${p.minImageDpi} dpi basılacak; bulanık görünebilir.`, questionId: p.questionId, target: 'MEDIA' });
    } catch (error: any) {
      blockers.push({ code: String(error?.code || 'PRINT_FAILED'), message: String(error?.message || 'Kâğıt yerleşimi yapılamadı.'), questionId: null, target: 'LAYOUT' });
    }
  }
  const revision = await quickRevision(env, t, questions, settings.ok ? settings.value : null);
  return { revision, status: blockers.length ? 'BLOCKED' : warnings.length ? 'WARNINGS' : 'READY', blockers, warnings, settings: settings.ok ? settings.value : null, opticalCapacity: STUDIO_OPTICAL_CAPACITY, opticalIncluded, questionCount: questions.length, pages: plan?.pages ?? null, plan, questions };
}

async function saveQuickLayout(request: Request, env: Env, t: any) {
  const { normalizeLayoutSettings } = await import('./print-layout');
  const b: any = await request.json().catch(() => ({}));
  const parsed = normalizeLayoutSettings(b.settings, { allowAuto: true });
  if (!parsed.ok) return fail(400, parsed.errors[0].code, parsed.errors[0].message, parsed.errors);
  let current: any = {}; try { current = JSON.parse(t.layout_json || '{}'); } catch { current = {}; }
  const columns = parsed.value.columns === 'AUTO' ? 0 : parsed.value.columns;
  await env.DB.prepare('UPDATE quick_tests SET layout_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(JSON.stringify({ ...current, columns, print: parsed.value }), t.id).run();
  return json({ ok: true, settings: parsed.value });
}

function answerKeyOf(questions: any[]): string[] { return questions.map((q) => (q.qtype || 'MC') === 'MC' ? String(q.correct_answer || '') : ({ OPEN: 'AU', FILL: 'BD', MATCH: 'EŞ' } as any)[q.qtype] || ''); }
function otherKeysOf(questions: any[]) { return questions.map((q, i) => ({ q, i })).filter(({ q }) => (q.qtype || 'MC') !== 'MC').map(({ q, i }) => ({ no: i + 1, label: QTYPE_LABEL[qtypeOf(q.qtype)], text: `${keyText(asScoreQ(q))}${q.points ? ` · ${q.points} puan` : ''}` })); }
function readiness(t: any, questions: any[]) {
  if (!questions.length) return 'Teste henüz soru eklenmedi.';
  const missing = questions.findIndex((q) => !keyReady(asScoreQ(q)));
  if (missing >= 0) return (questions[missing].qtype || 'MC') === 'MC' ? `${missing + 1}. sorunun doğru cevabını işaretleyin.` : `${missing + 1}. sorunun cevap anahtarı eksik.`;
  if (questions.every((q) => (q.qtype || 'MC') === 'MC' && q.correct_answer === 'X')) return 'Bütün sorular iptal; en az bir geçerli soru gerekir.';
  return '';
}

async function createSession(request: Request, env: Env, user: AuthUser, t: any) {
  const questions = await questionsOf(env, t.id);
  const notReady = readiness(t, questions); if (notReady) return fail(409, 'TEST_NOT_READY', notReady);
  const b: any = await request.json().catch(() => ({}));
  const duration = Math.round(Number(b.durationMinutes));
  if (!Number.isInteger(duration) || duration < 1 || duration > 300) return fail(400, 'VALIDATION_ERROR', 'Sınav süresi 1–300 dakika olmalı.');
  const now = new Date();
  const opens = b.opensAt ? parseTime(b.opensAt) : now;
  const closes = b.closesAt ? parseTime(b.closesAt) : new Date((opens || now).getTime() + Math.max(duration + 30, 24 * 60) * 60000);
  if (!opens || !closes) return fail(400, 'VALIDATION_ERROR', 'Başlangıç ya da bitiş zamanı geçersiz.');
  if (closes.getTime() <= opens.getTime() + 60000) return fail(400, 'VALIDATION_ERROR', 'Bitiş, başlangıçtan sonra olmalı.');
  if (closes.getTime() < now.getTime()) return fail(400, 'VALIDATION_ERROR', 'Bitiş zamanı geçmiş.');
  const resultMode = ['AFTER_SUBMIT', 'AFTER_CLOSE', 'HIDDEN'].includes(b.resultMode) ? b.resultMode : 'AFTER_SUBMIT';
  const alphabet = 'ABCDEFGHJKLMNPRSTUVYZ23456789';
  let code = '';
  for (let tries = 0; tries < 8; tries++) {
    const rnd = crypto.getRandomValues(new Uint8Array(6)); code = [...rnd].map((x) => alphabet[x % alphabet.length]).join('');
    if (!(await one(env.DB.prepare('SELECT 1 x FROM quick_test_sessions WHERE code=?').bind(code)))) break;
  }
  const id = uuid('qts');
  await env.DB.prepare(`INSERT INTO quick_test_sessions(id,test_id,code,opens_at,closes_at,duration_minutes,shuffle_questions,result_mode,created_by) VALUES(?,?,?,?,?,?,?,?,?)`)
    .bind(id, t.id, code, sqlTime(opens), sqlTime(closes), duration, b.shuffle === false ? 0 : 1, resultMode, user.id).run();
  return json({ ok: true, session: { id, code, opensAt: sqlTime(opens), closesAt: sqlTime(closes), durationMinutes: duration } }, 201);
}

async function closeSession(env: Env, t: any, sid: string) {
  const r = await env.DB.prepare(`UPDATE quick_test_sessions SET status='CLOSED',closes_at=MIN(closes_at,CURRENT_TIMESTAMP) WHERE id=? AND test_id=?`).bind(sid, t.id).run();
  if (!r.meta.changes) return fail(404, 'NOT_FOUND', 'Oturum bulunamadı.');
  await finalizeExpired(env, sid);
  return json({ ok: true });
}

function score(order: string[], key: Map<string, string>, answers: Record<string, string>, wrongDivisor: number) {
  let correct = 0, wrong = 0, blank = 0;
  for (const qid of order) {
    const k = key.get(qid); if (!k || k === 'X') continue;
    const a = String(answers[qid] || '').toUpperCase();
    if (!a) blank++; else if (a === k) correct++; else wrong++;
  }
  const valid = correct + wrong + blank;
  const net = wrongDivisor ? Math.round((correct - wrong / wrongDivisor) * 100) / 100 : correct;
  return { correct, wrong, blank, net, score: valid ? Math.round((Math.max(0, net) / valid) * 10000) / 100 : 0 };
}


/** Karma sınav 2b: one scoring for every channel. Plain multiple-choice tests keep the old net exactly. */
function asScoreQ(q: any): ScoreQ { return { id: q.id, qtype: qtypeOf(q.qtype), correct_answer: q.correct_answer ?? null, points: q.points == null ? null : Number(q.points), answer_json: q.answer_json ?? null, options_json: q.options_json ?? null, stem_text: q.stem_text ?? null }; }
async function scoringQuestions(env: Env, testId: string) { return (await questionsOf(env, testId)).map(asScoreQ); }
function parseGrades(raw: unknown): Record<string, Grade> { try { const v = JSON.parse(String(raw || '{}')); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
async function gradeAttempt(env: Env, testId: string, order: string[], answers: Record<string, string>, grades: Record<string, Grade>, wrongDivisor: number, qs?: ScoreQ[]) {
  const list = (qs || await scoringQuestions(env, testId)).map((q) => answers[q.id] === PAPER_MARK && q.qtype !== 'MC' ? { ...q, qtype: 'OPEN' as const } : q);
  if (!pointsMode(list)) { const s = score(order, new Map(list.map((q) => [q.id, String(q.correct_answer || '')])), answers, wrongDivisor); return { ...s, pending: 0, earned: null as number | null, total: null as number | null }; }
  return scorePoints(order, new Map(list.map((q) => [q.id, q])), answers, grades);
}
const scoreSql = 'correct_count=?,wrong_count=?,blank_count=?,net=?,score=?,pending_count=?,earned_points=?,total_points=?';
const scoreBinds = (s: any) => [s.correct, s.wrong, s.blank, s.net, s.score, s.pending, s.earned, s.total];
async function pendingCount(env: Env, testId: string) { return Number((await one<any>(env.DB.prepare(`SELECT count(*) c FROM quick_test_attempts WHERE test_id=? AND submitted_at IS NOT NULL AND pending_count>0`).bind(testId)))?.c || 0); }
/** What the editor (teacher=true) or the exam page needs to show a question of another kind. */
function kindView(q: any, teacher: boolean) {
  const qtype = qtypeOf(q.qtype); const sq = asScoreQ(q);
  const base: any = { qtype, points: q.points == null ? null : Number(q.points), ready: keyReady(sq) };
  if (qtype === 'FILL') base.blanks = blanksIn(q.stem_text);
  if (qtype === 'MATCH') { const m = matchSides(q.options_json); base.left = m.left; base.right = m.right; }
  if (qtype === 'OPEN') base.answerLines = q.answer_lines || 4;
  if (teacher && qtype !== 'MC') { base.key = parseKey(sq); base.keyText = keyText(sq); }
  return base;
}

/** Attempts whose time ran out are handed in with what they saved (the browser may have been closed). */
async function finalizeExpired(env: Env, sessionId?: string) {
  const rows = await all<any>(env.DB.prepare(`SELECT a.*,t.layout_json FROM quick_test_attempts a JOIN quick_tests t ON t.id=a.test_id JOIN quick_test_sessions s ON s.id=a.session_id
    WHERE a.channel='ONLINE' AND a.submitted_at IS NULL AND (a.deadline_at<=CURRENT_TIMESTAMP OR s.status='CLOSED' OR s.closes_at<=CURRENT_TIMESTAMP) ${sessionId ? 'AND a.session_id=?' : ''} LIMIT 300`).bind(...(sessionId ? [sessionId] : [])));
  const keys = new Map<string, ScoreQ[]>();
  for (const a of rows) {
    if (!keys.has(a.test_id)) keys.set(a.test_id, await scoringQuestions(env, a.test_id));
    const s = await gradeAttempt(env, a.test_id, JSON.parse(a.question_order_json), JSON.parse(a.answers_json || '{}'), parseGrades(a.grades_json), settingsOf(a).wrongDivisor, keys.get(a.test_id));
    await env.DB.prepare(`UPDATE quick_test_attempts SET submitted_at=MIN(COALESCE(deadline_at,CURRENT_TIMESTAMP),CURRENT_TIMESTAMP),${scoreSql} WHERE id=? AND submitted_at IS NULL`).bind(...scoreBinds(s), a.id).run();
  }
  return rows.length;
}
export { finalizeExpired as finalizeExpiredQuickTests };

async function results(env: Env, t: any, url: URL) {
  const sessionId = url.searchParams.get('sessionId');
  await finalizeExpired(env, sessionId || undefined).catch(() => 0);
  const attempts = await all<any>(env.DB.prepare(`SELECT id,session_id,channel,taker_name,taker_number,taker_class,started_at,submitted_at,deadline_at,correct_count,wrong_count,blank_count,net,score,pending_count,earned_points,total_points,answers_json,question_order_json,grades_json FROM quick_test_attempts WHERE test_id=? ${sessionId ? 'AND session_id=?' : ''} ORDER BY COALESCE(net,-999) DESC,taker_name`).bind(t.id, ...(sessionId ? [sessionId] : [])));
  const questions = await questionsOf(env, t.id);
  const done = attempts.filter((a) => a.submitted_at);
  // Per question: how many answered correctly — the teacher sees which questions the class missed.
  const stats = questions.map((q, i) => {
    if ((q.qtype || 'MC') !== 'MC') {
      const sq = asScoreQ(q); let c = 0, w = 0, b = 0, p = 0, sum = 0, n = 0;
      for (const a of done) { const ans = JSON.parse(a.answers_json || '{}')[q.id]; const m = markQuestion(ans === PAPER_MARK ? { ...sq, qtype: 'OPEN' } : sq, ans, parseGrades(a.grades_json)[q.id]); if (m.status === 'PENDING') { p++; continue; } n++; sum += m.max ? m.earned / m.max : 0; if (m.status === 'BLANK') b++; else if (m.status === 'CORRECT') c++; else w++; }
      return { no: i + 1, id: q.id, qtype: q.qtype, correctAnswer: null, correct: c, wrong: w, blank: b, pending: p, picks: {}, rate: n ? Math.round((sum / n) * 100) : null };
    }
    let c = 0, w = 0, b = 0; const picks: Record<string, number> = {};
    for (const a of done) { const ans = String(JSON.parse(a.answers_json || '{}')[q.id] || '').toUpperCase(); if (!ans) b++; else { picks[ans] = (picks[ans] || 0) + 1; if (ans === q.correct_answer) c++; else w++; } }
    return { no: i + 1, id: q.id, correctAnswer: q.correct_answer, correct: c, wrong: w, blank: b, picks, rate: done.length ? Math.round((c / done.length) * 100) : null };
  });
  return json({ ok: true, pointsMode: pointsMode(questions.map(asScoreQ)), attempts: attempts.map(({ answers_json, question_order_json, grades_json, ...a }) => ({ ...a, inProgress: !a.submitted_at })), stats, average: done.length ? Math.round(done.reduce((s, a) => s + Number(a.net || 0), 0) / done.length * 100) / 100 : null });
}

/**
 * Puanlanacaklar (karma sınav 2b): every handed-in answer to an open, fill-in or matching question, with what the
 * system gave. The teacher sets points and a short note; the attempt's score is worked out again at once.
 */
async function gradingList(env: Env, t: any) {
  await finalizeExpired(env).catch(() => 0);
  const questions = (await questionsOf(env, t.id)).filter((q) => (q.qtype || 'MC') !== 'MC');
  const attempts = await all<any>(env.DB.prepare(`SELECT id,channel,taker_name,taker_number,taker_class,answers_json,grades_json,pending_count,earned_points,total_points FROM quick_test_attempts WHERE test_id=? AND submitted_at IS NOT NULL ORDER BY taker_name`).bind(t.id));
  const order = new Map((await questionsOf(env, t.id)).map((q, i) => [q.id, i + 1]));
  return json({ ok: true, questions: questions.map((q) => { const sq = asScoreQ(q); return {
    id: q.id, no: order.get(q.id), qtype: sq.qtype, stem: q.stem_text, max: maxPointsOf(q), keyText: keyText(sq), ...kindView(q, true),
    answers: attempts.map((a) => { const raw = JSON.parse(a.answers_json || '{}')[q.id]; const paper = raw === PAPER_MARK; const g = parseGrades(a.grades_json)[q.id] || null;
      const m = markQuestion(paper ? { ...sq, qtype: 'OPEN' } : sq, raw, g);
      return { attemptId: a.id, name: a.taker_name, number: a.taker_number, className: a.taker_class, channel: a.channel, paper, answer: paper ? null : raw ?? null, status: m.status, earned: m.status === 'PENDING' ? null : m.earned, grade: g }; }),
  }; }), pendingAttempts: attempts.filter((a) => Number(a.pending_count) > 0).length });
}
const maxPointsOf = (q: any) => (q.points && Number(q.points) > 0 ? Number(q.points) : 1);

async function saveGrades(request: Request, env: Env, user: AuthUser, t: any, attemptId: string) {
  const a = await one<any>(env.DB.prepare('SELECT * FROM quick_test_attempts WHERE id=? AND test_id=? AND submitted_at IS NOT NULL').bind(attemptId, t.id));
  if (!a) return fail(404, 'NOT_FOUND', 'Teslim edilmiş cevap bulunamadı.');
  const b: any = await request.json().catch(() => ({}));
  const qs = await questionsOf(env, t.id); const byId = new Map(qs.map((q) => [q.id, q]));
  const grades = parseGrades(a.grades_json); let changed = 0;
  for (const [qid, v] of Object.entries<any>(b.grades || {})) {
    const q = byId.get(qid);
    if (!q || (q.qtype || 'MC') === 'MC') return fail(400, 'VALIDATION_ERROR', 'Yalnız açık uçlu, boşluk doldurma ve eşleştirme soruları puanlanır.');
    if (v === null) { delete grades[qid]; changed++; continue; }
    const pts = Math.round(Number(v?.points) * 100) / 100;
    if (!Number.isFinite(pts) || pts < 0 || pts > maxPointsOf(q)) return fail(400, 'VALIDATION_ERROR', `Puan 0 ile ${maxPointsOf(q)} arasında olmalı.`);
    grades[qid] = { points: pts, ...(v?.note ? { note: clean(v.note, 300) } : {}), by: user.id, at: sqlTime(new Date()) }; changed++;
  }
  if (!changed) return fail(400, 'VALIDATION_ERROR', 'Puan girilmedi.');
  const s = await gradeAttempt(env, t.id, JSON.parse(a.question_order_json), JSON.parse(a.answers_json || '{}'), grades, settingsOf(t).wrongDivisor, qs.map(asScoreQ));
  await env.DB.batch([
    env.DB.prepare(`UPDATE quick_test_attempts SET grades_json=?,${scoreSql} WHERE id=?`).bind(JSON.stringify(grades), ...scoreBinds(s), a.id),
    env.DB.prepare('INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?,?)').bind(uuid('aud'), user.id, t.institution_id, 'QUICK_TEST_GRADED', 'quick_test_attempt', a.id, JSON.stringify({ count: changed })),
  ]);
  return json({ ok: true, result: s });
}

async function deleteAttempt(env: Env, t: any, aid: string) {
  const r = await env.DB.prepare('DELETE FROM quick_test_attempts WHERE id=? AND test_id=?').bind(aid, t.id).run();
  return r.meta.changes ? json({ ok: true }) : fail(404, 'NOT_FOUND', 'Kayıt bulunamadı.');
}

/** A paper sheet read with the phone camera (or typed): scored against the key in the printed order. */
async function paperResult(request: Request, env: Env, user: AuthUser, t: any) {
  const b: any = await request.json().catch(() => ({}));
  const name = clean(b.name, 80), number = clean(b.number, 20);
  if (name.length < 2) return fail(400, 'VALIDATION_ERROR', 'Öğrencinin adını yazın.');
  const questions = await questionsOf(env, t.id);
  const notReady = readiness(t, questions); if (notReady) return fail(409, 'TEST_NOT_READY', notReady);
  const seq = String(b.answers || '').toUpperCase();
  const answers: Record<string, string> = {};
  // Only multiple-choice rows are read from the sheet; the other kinds are written on paper and graded by the teacher.
  questions.forEach((q, i) => { const c = seq[i]; if ((q.qtype || 'MC') === 'MC' && c && LETTERS.slice(0, t.option_count).includes(c)) answers[q.id] = c; });
  for (const q of questions) if ((q.qtype || 'MC') !== 'MC') answers[q.id] = PAPER_MARK;
  const order = questions.map((q) => q.id);
  const sq = questions.map(asScoreQ);
  const s = await gradeAttempt(env, t.id, order, answers, {}, settingsOf(t).wrongDivisor, sq);
  const id = uuid('qta');
  await env.DB.prepare(`INSERT INTO quick_test_attempts(id,test_id,channel,taker_name,taker_number,taker_class,question_order_json,answers_json,submitted_at,correct_count,wrong_count,blank_count,net,score,pending_count,earned_points,total_points,created_by) VALUES(?,?,'PAPER',?,?,?,?,?,CURRENT_TIMESTAMP,?,?,?,?,?,?,?,?,?)`)
    .bind(id, t.id, name, number || '-', clean(b.className, 20) || null, JSON.stringify(order), JSON.stringify(answers), ...scoreBinds(s), user.id).run();
  return json({ ok: true, id, result: s }, 201);
}

export async function handleQuickTests(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/public/quick-tests')) return handlePublic(request, env, url);
  if (!url.pathname.startsWith('/api/quick-tests')) return null;
  const { getAuthUser } = await import('./auth');
  const user = await getAuthUser(env, request);
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Oturum açmanız gerekiyor.');
  if (!STAFF.includes(user.role)) return fail(403, 'FORBIDDEN', 'Hızlı Test öğretmen ve yöneticilere açıktır.');
  if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği ANUNEX üzerinden başlatın.');
  const p = url.pathname, m = request.method;
  if (p === '/api/quick-tests' && m === 'GET') return listTests(env, user, url);
  if (p === '/api/quick-tests' && m === 'POST') return createTest(request, env, user);
  { const { handlePoolPicker } = await import('./quick-test-pool'); const r = await handlePoolPicker(env, user, url, m); if (r) return r; }
  let x = p.match(/^\/api\/quick-tests\/from-studio\/([^/]+)$/); if (x && m === 'POST') return fromStudio(env, user, x[1], request);
  x = p.match(/^\/api\/quick-tests\/([^/]+)(?:\/(.+))?$/);
  if (!x) return fail(404, 'NOT_FOUND', 'Yol bulunamadı.');
  const t = await ownedTest(env, user, x[1]);
  if (!t) return fail(404, 'NOT_FOUND', 'Test bulunamadı.');
  const rest = x[2] || '';
  if (!rest && m === 'GET') return testDetail(env, user, t);
  if (!rest && m === 'PATCH') return updateTest(request, env, user, t);
  if (!rest && m === 'DELETE') { await env.DB.batch([env.DB.prepare(`UPDATE quick_tests SET status='ARCHIVED',updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(t.id), env.DB.prepare(`UPDATE quick_test_sessions SET status='CLOSED' WHERE test_id=?`).bind(t.id)]); return json({ ok: true }); }
  if (rest === 'questions' && m === 'POST') return addImageQuestion(request, env, user, t);
  if (rest === 'own-questions' && m === 'POST') { const locked = await editLock(env, t); if (locked) return locked; const count = Number((await one<any>(env.DB.prepare('SELECT count(*) c FROM quick_test_questions WHERE test_id=?').bind(t.id)))?.c || 0); const { addOwnQuestion } = await import('./quick-test-pool'); return addOwnQuestion(request, env, user, t, MAX_QUESTIONS - count); }
  if (rest === 'bank-questions' && m === 'POST') { const locked = await editLock(env, t); if (locked) return locked; const count = Number((await one<any>(env.DB.prepare('SELECT count(*) c FROM quick_test_questions WHERE test_id=?').bind(t.id)))?.c || 0); const { addBankQuestions } = await import('./quick-test-pool'); return addBankQuestions(request, env, user, t, MAX_QUESTIONS - count); }
  if (rest === 'order' && m === 'PUT') return reorder(request, env, t);
  if (rest === 'copy' && m === 'POST') return copyTest(env, user, t);
  let y = rest.match(/^questions\/([^/]+)$/);
  if (y && m === 'PATCH') return setAnswer(request, env, t, y[1]);
  if (y && m === 'DELETE') return deleteQuestion(env, t, y[1]);
  y = rest.match(/^questions\/([^/]+)\/image$/); if (y && m === 'GET') return questionImage(env, t.id, y[1]);
  y = rest.match(/^questions\/([^/]+)\/suggest$/); if (y && m === 'POST') { const { suggestQuestion } = await import('./pool-suggestions'); return suggestQuestion(request, env, user, t, y[1]); }
  if (rest === 'sessions' && m === 'POST') return createSession(request, env, user, t);
  y = rest.match(/^sessions\/([^/]+)\/close$/); if (y && m === 'POST') return closeSession(env, t, y[1]);
  if (rest === 'results' && m === 'GET') return results(env, t, url);
  if (rest === 'grading' && m === 'GET') return gradingList(env, t);
  y = rest.match(/^attempts\/([^/]+)\/grades$/); if (y && m === 'POST') return saveGrades(request, env, user, t, y[1]);
  y = rest.match(/^attempts\/([^/]+)$/); if (y && m === 'DELETE') return deleteAttempt(env, t, y[1]);
  if (rest === 'paper' && m === 'POST') return paperResult(request, env, user, t);
  if (rest === 'check' && m === 'GET') { const { plan: _p, questions: _q, ...check } = await quickPrintCheck(env, t); return json({ ok: true, check }); }
  if (rest === 'layout' && m === 'GET') { const c = await quickPrintCheck(env, t); if (!c.plan) return json({ ok: false, error: { code: 'LAYOUT_BLOCKED', message: c.blockers[0]?.message || 'Yerleşim yapılamadı.' }, check: { ...c, plan: undefined, questions: undefined } }, 409); return json({ ok: true, revision: c.revision, settings: c.settings, plan: c.plan }); }
  if (rest === 'layout' && m === 'PUT') return saveQuickLayout(request, env, t);
  if (rest === 'pdf' && m === 'GET') {
    // P02: the server re-runs the full check before printing; a blocker stops it with its named reason.
    const c = await quickPrintCheck(env, t);
    if (c.blockers.length) { const first = c.blockers[0]; return json({ ok: false, error: { code: first.code === 'MISSING_ANSWER_KEY' || first.code === 'ALL_CANCELLED' || first.code === 'EMPTY' ? 'TEST_NOT_READY' : first.code, message: first.message }, check: { ...c, plan: undefined, questions: undefined } }, 409); }
  }
  if ((rest === 'pdf' || rest === 'answer-key' || rest === 'optical-template') && m === 'GET') {
    const questions = await questionsOf(env, t.id);
    const notReady = readiness(t, questions); if (notReady) return fail(409, 'TEST_NOT_READY', notReady);
    const pdf = await import('./quick-test-pdf');
    if (rest === 'optical-template') return json({ ok: true, template: pdf.quickTestOpticalTemplate(t, questions.length) });
    const branding = await pdf.brandingFor(env, t.institution_id);
    const ps = await printSettingsOf(t);
    const out = rest === 'pdf' ? await pdf.renderQuickTestPdf(env, t, questions, branding, (url.searchParams.has('columns') ? (Number(url.searchParams.get('columns')) === 1 ? 1 : Number(url.searchParams.get('columns')) === 2 ? 2 : 0) : settingsOf(t).columns) as 0 | 1 | 2, ps.ok ? ps.value : undefined) : await pdf.renderQuickTestAnswerKey(t, answerKeyOf(questions), branding, otherKeysOf(questions));
    const name = `${t.title}${rest === 'pdf' ? '' : ' - Cevap Anahtari'}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu, '_');
    return new Response(out, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}`, 'Cache-Control': 'no-store' } });
  }
  return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
}

// ---------------------------------------------------------------------------------------------------------------
// Student side (no account): code → name, number → timed exam
// ---------------------------------------------------------------------------------------------------------------
async function sessionByCode(env: Env, code: string) {
  return one<any>(env.DB.prepare(`SELECT s.*,t.title,t.option_count,t.layout_json,t.status test_status,i.name institution_name,(SELECT count(*) FROM quick_test_questions q WHERE q.test_id=t.id AND coalesce(q.correct_answer,'')<>'X') question_count
    FROM quick_test_sessions s JOIN quick_tests t ON t.id=s.test_id JOIN institutions i ON i.id=t.institution_id WHERE s.code=?`).bind(code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)));
}
function stateOf(s: any) {
  const now = Date.now(), o = parseTime(s.opens_at)!.getTime(), c = parseTime(s.closes_at)!.getTime();
  if (s.test_status !== 'ACTIVE' || s.status === 'CLOSED' || now >= c) return 'CLOSED';
  return now < o ? 'NOT_OPEN' : 'OPEN';
}
async function attemptFor(env: Env, attemptId: string, token: string) {
  if (!token) return null;
  const a = await one<any>(env.DB.prepare(`SELECT a.*,s.result_mode,s.closes_at,s.status session_status,s.code,t.layout_json,t.option_count,t.title FROM quick_test_attempts a JOIN quick_test_sessions s ON s.id=a.session_id JOIN quick_tests t ON t.id=a.test_id WHERE a.id=? AND a.channel='ONLINE'`).bind(attemptId));
  return a && a.token_hash === (await sha(token)) ? a : null;
}
async function examPayload(env: Env, a: any) {
  const order: string[] = JSON.parse(a.question_order_json);
  const qs = new Map((await questionsOf(env, a.test_id)).map((q) => [q.id, q]));
  // P03: an approved shared text travels with each question of its group ("X–Y. soruları … cevaplayınız").
  const { sharedPassages } = await import('./studio-booklets');
  const shared = await sharedPassages(env, order.map((id) => qs.get(id)?.question_bank_id).filter(Boolean));
  const groupOfAttempt = (id: string) => { const b = qs.get(id)?.question_bank_id; return b ? shared.byQuestion.get(b) : undefined; };
  const runs = new Map<string, [number, number]>(); order.forEach((id, i) => { const p = groupOfAttempt(id); if (!p) return; const r = runs.get(p.groupId); if (r) r[1] = i + 1; else runs.set(p.groupId, [i + 1, i + 1]); });
  const passageOf = (id: string) => { const p = groupOfAttempt(id); if (!p) return undefined; const [first, last] = runs.get(p.groupId)!; return { title: p.title, text: p.text, first, last }; };
  return order.map((id, i) => { const q = qs.get(id); const passage = passageOf(id); return q ? { id, no: i + 1, kind: q.kind, width: q.image_width, height: q.image_height, stem: q.kind === 'BANK' ? q.stem_text : undefined, options: q.kind === 'BANK' && (q.qtype || 'MC') === 'MC' ? bankOptions(q.options_json) : undefined, ...kindView(q, false), ...(passage ? { passage } : {}) } : null; }).filter(Boolean);
}
function resultFor(a: any, closed: boolean) {
  const show = a.result_mode === 'AFTER_SUBMIT' || (a.result_mode === 'AFTER_CLOSE' && closed);
  return show ? { correct: a.correct_count, wrong: a.wrong_count, blank: a.blank_count, net: a.net, score: a.score, ...(a.total_points != null ? { earned: a.earned_points, total: a.total_points, pending: Number(a.pending_count || 0) } : {}) } : null;
}

async function handlePublic(request: Request, env: Env, url: URL): Promise<Response> {
  const p = url.pathname, m = request.method;
  if (m !== 'GET' && request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği sınav sayfasından başlatın.');
  let x = p.match(/^\/api\/public\/quick-tests\/([A-Za-z0-9]{4,8})$/);
  if (x && m === 'GET') {
    const s = await sessionByCode(env, x[1]);
    if (!s) return fail(404, 'CODE_NOT_FOUND', 'Bu kodla bir sınav bulunamadı. Kodu öğretmeninize sorun.');
    return json({ ok: true, exam: { title: s.title, institution: s.institution_name, questionCount: Number(s.question_count), durationMinutes: s.duration_minutes, opensAt: s.opens_at, closesAt: s.closes_at, state: stateOf(s), optionCount: s.option_count } });
  }
  x = p.match(/^\/api\/public\/quick-tests\/([A-Za-z0-9]{4,8})\/start$/);
  if (x && m === 'POST') {
    const b: any = await request.json().catch(() => ({}));
    const s = await sessionByCode(env, x[1]);
    if (!s) return fail(404, 'CODE_NOT_FOUND', 'Bu kodla bir sınav bulunamadı.');
    const state = stateOf(s);
    if (state === 'NOT_OPEN') return fail(409, 'NOT_OPEN', 'Sınav henüz başlamadı.');
    if (state === 'CLOSED') return fail(409, 'CLOSED', 'Sınav süresi bitti.');
    const name = clean(b.name, 80), number = clean(b.number, 20).replace(/\s/g, ''), className = clean(b.className, 20);
    if (name.length < 3 || !/\S+\s+\S+/.test(name)) return fail(400, 'VALIDATION_ERROR', 'Adınızı ve soyadınızı yazın.');
    if (!/^[0-9A-Za-z-]{1,20}$/.test(number)) return fail(400, 'VALIDATION_ERROR', 'Öğrenci numaranızı yazın.');
    const ip = request.headers.get('CF-Connecting-IP') || 'local', ipHash = await sha(ip);
    // Resume on the same device: the token stored in the browser brings the same attempt back with the time left.
    const existing = await one<any>(env.DB.prepare('SELECT * FROM quick_test_attempts WHERE session_id=? AND taker_number=?').bind(s.id, number));
    if (existing) {
      if (b.resumeToken && existing.token_hash === (await sha(String(b.resumeToken)))) {
        const a = await attemptFor(env, existing.id, String(b.resumeToken));
        if (a.submitted_at) return json({ ok: true, attemptId: a.id, submitted: true, result: resultFor(a, stateOf(s) === 'CLOSED') });
        return json({ ok: true, attemptId: a.id, token: String(b.resumeToken), deadlineAt: a.deadline_at, serverNow: sqlTime(new Date()), answers: JSON.parse(a.answers_json || '{}'), questions: await examPayload(env, a), title: s.title, optionCount: s.option_count });
      }
      return fail(409, 'ALREADY_STARTED', 'Bu numarayla sınava başlanmış. Aynı cihazdan devam edebilirsiniz; başka bir cihaz için öğretmeninizden kaydı sıfırlamasını isteyin.');
    }
    const turnstile = await (await import('./auth')).verifyTurnstile(env, b.turnstileToken, ip);
    if (!turnstile.ok) return fail(400, 'TURNSTILE_FAILED', 'Robot doğrulaması tamamlanamadı; sayfayı yenileyip tekrar deneyin.');
    const recent = Number((await one<any>(env.DB.prepare(`SELECT count(*) c FROM quick_test_attempts WHERE ip_hash=? AND started_at>datetime('now','-10 minutes')`).bind(ipHash)))?.c || 0);
    if (recent >= 200) return fail(429, 'RATE_LIMITED', 'Çok fazla deneme yapıldı; biraz bekleyin.');
    const questions = (await questionsOf(env, s.test_id)).filter((q) => q.correct_answer !== 'X');
    // P03: shuffling moves a stem group as one block, so its questions stay together under their shared text.
    const { sharedPassages, unitsOf } = await import('./studio-booklets');
    const shared = await sharedPassages(env, questions.map((q) => q.question_bank_id).filter(Boolean));
    const units = unitsOf(questions.map((q) => ({ id: q.id, groupId: q.question_bank_id ? shared.byQuestion.get(q.question_bank_id)?.groupId ?? null : null })));
    if (s.shuffle_questions) for (let i = units.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [units[i], units[j]] = [units[j], units[i]]; }
    const order = units.flatMap((u) => u.ids);
    const deadline = new Date(Math.min(Date.now() + s.duration_minutes * 60000, parseTime(s.closes_at)!.getTime()));
    const token = randomToken(), id = uuid('qta');
    try {
      await env.DB.prepare(`INSERT INTO quick_test_attempts(id,session_id,test_id,channel,taker_name,taker_number,taker_class,token_hash,question_order_json,deadline_at,ip_hash) VALUES(?,?,?,'ONLINE',?,?,?,?,?,?,?)`)
        .bind(id, s.id, s.test_id, name, number, className || null, await sha(token), JSON.stringify(order), sqlTime(deadline), ipHash).run();
    } catch { return fail(409, 'ALREADY_STARTED', 'Bu numarayla sınava başlanmış.'); }
    const a = await attemptFor(env, id, token);
    return json({ ok: true, attemptId: id, token, deadlineAt: sqlTime(deadline), serverNow: sqlTime(new Date()), answers: {}, questions: await examPayload(env, a), title: s.title, optionCount: s.option_count }, 201);
  }
  x = p.match(/^\/api\/public\/quick-tests\/attempts\/([^/]+)\/(answers|submit|image\/[^/]+|result)$/);
  if (!x) return fail(404, 'NOT_FOUND', 'Yol bulunamadı.');
  const token = url.searchParams.get('t') || request.headers.get('X-Exam-Token') || '';
  const a = await attemptFor(env, x[1], token);
  if (!a) return fail(403, 'FORBIDDEN', 'Sınav oturumu bulunamadı; kodla yeniden girin.');
  const action = x[2];
  if (action.startsWith('image/') && m === 'GET') {
    const qid = action.slice(6);
    if (!JSON.parse(a.question_order_json).includes(qid)) return fail(404, 'NOT_FOUND', 'Görsel bulunamadı.');
    return questionImage(env, a.test_id, qid);
  }
  const closed = a.session_status === 'CLOSED' || Date.now() >= parseTime(a.closes_at)!.getTime();
  if (action === 'result' && m === 'GET') {
    if (!a.submitted_at) await finalizeExpired(env, a.session_id);
    const fresh = await attemptFor(env, a.id, token);
    return json({ ok: true, submitted: !!fresh.submitted_at, result: fresh.submitted_at ? resultFor(fresh, closed) : null, resultMode: fresh.result_mode, closesAt: fresh.closes_at });
  }
  if (a.submitted_at) return json({ ok: true, submitted: true, result: resultFor(a, closed) });
  const b: any = await request.json().catch(() => ({}));
  const order: string[] = JSON.parse(a.question_order_json);
  const letters = LETTERS.slice(0, a.option_count);
  const answers: Record<string, string> = {};
  const kinds = new Map((await scoringQuestions(env, a.test_id)).map((q) => [q.id, q]));
  for (const [qid, v] of Object.entries(b.answers || {})) { const q = kinds.get(qid); if (!q || !order.includes(qid)) continue; const c = cleanAnswer(q, v, letters); if (c) answers[qid] = c; }
  // The server's clock decides: 15 seconds of grace for the last save, then the attempt is handed in as saved.
  const late = Date.now() > parseTime(a.deadline_at)!.getTime() + 15000;
  if (action === 'answers' && m === 'PUT') {
    if (late) { await finalizeExpired(env, a.session_id); return fail(409, 'TIME_UP', 'Süre doldu; son kaydedilen cevaplarınız teslim edildi.'); }
    await env.DB.prepare('UPDATE quick_test_attempts SET answers_json=? WHERE id=? AND submitted_at IS NULL').bind(JSON.stringify(answers), a.id).run();
    return json({ ok: true, savedAt: sqlTime(new Date()) });
  }
  if (action === 'submit' && m === 'POST') {
    const final = late ? JSON.parse(a.answers_json || '{}') : answers;
    const s = await gradeAttempt(env, a.test_id, order, final, {}, settingsOf(a).wrongDivisor, [...kinds.values()]);
    await env.DB.prepare(`UPDATE quick_test_attempts SET answers_json=?,submitted_at=CURRENT_TIMESTAMP,${scoreSql} WHERE id=? AND submitted_at IS NULL`).bind(JSON.stringify(final), ...scoreBinds(s), a.id).run();
    const fresh = await attemptFor(env, a.id, token);
    return json({ ok: true, submitted: true, late, result: resultFor(fresh, closed), resultMode: a.result_mode });
  }
  return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
}
