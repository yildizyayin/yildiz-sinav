import type { AuthUser, Env } from '../types';
import { all, json, one } from './db';
import { universeXp } from './learning-universe/sessions';
import { featureEnabledFor } from './platform-feature-policy';
import { teacherScope } from './teacher-scope';

/**
 * Canlı Kitap (owner, 9 Dec 2026: "canlı kitapta dokunma hissiyatı önemli sayfa dönüyormuş gibi olmasın orijinal
 * çeviriyormuş gibi olmalı sayfa sesi de gelmesi gerekli … doğru ise doğru sesi yanlış ise yanlış sesi"; giriş yeri:
 * "Önizleme + öğretmen ödevi"). A book is a list of our own illustrated pages; a page may hold one task:
 *  - HOTSPOT: tap the right place(s) in the picture;  CHOICE: pick the right answer;  EXPLORE: try options, ungraded.
 * The key (which places/answers are right and what Nibiru says to each) stays on the server; the browser only sends
 * what was tapped. Staff preview; the platform editor (Süper Admin) approves; a teacher gives an approved book to a
 * class as homework and its students get a notification with the link. A student opens only books given to their
 * class. A finished book becomes Öğrenme Evreni evidence of the outcome once (first tries count).
 * Keşif Lab (owner, 14 Dec 2026: "laboratuvar … bugün yapalım"): a book with `lab` is a 3D laboratory page of ours
 * (/kesif-lab/…html) instead of drawn pages; its tasks are CHOICE tasks whose options are the model's parts. The same
 * approval, homework, grading, evidence and report apply; the lab page only sends which part was tapped.
 */
export type Spot = { id: string; x: number; y: number; w: number; h: number };
export type Opt = { id: string; text: string; art?: string; say?: string };
export type Task = { id: string; kind: 'HOTSPOT' | 'CHOICE' | 'EXPLORE'; prompt: string; hint?: string; need?: number; hotspots?: Spot[]; options?: Opt[];
  key?: { correct: string[]; messages: Record<string, string> } };
export type Page = { id: string; art?: string; text: string; task?: Task };
export type Book = { cover: { title: string; subtitle?: string; art: string }; back?: { art: string; text?: string }; lab?: { scene: string }; pages: Page[] };

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const STAFF = ['SUPER_ADMIN', 'INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER'];
const ASSIGNERS = ['INSTITUTION_MANAGER', 'TEACHER'];
const parse = (v: unknown, f: any = null) => { try { return v ? JSON.parse(String(v)) : f; } catch { return f; } };
const ART = /^\/(canli-kitap|kesif-lab)\/[a-z0-9/_-]+\.(svg|png|jpg|webp)$/;
const SCENE = /^\/kesif-lab\/[a-z0-9-]+\.html$/;
const GRADED = (t?: Task) => !!t && t.kind !== 'EXPLORE';

/** Checks a book before it is saved or approved: our own pictures, every task answerable, ids unique. */
export function validateBook(b: Book): string[] {
  const errors: string[] = [];
  if (!b?.cover?.title || !ART.test(String(b?.cover?.art || ''))) errors.push('Kapak başlığı ve resmi gerekli.');
  if (b?.back && !ART.test(String(b.back.art || ''))) errors.push('Arka kapak resmi ANUNEX’in kendi deposunda olmalı.');
  if (b?.lab && !SCENE.test(String(b.lab.scene || ''))) errors.push('Laboratuvar sahnesi ANUNEX’in kendi deposunda olmalı.');
  const pages = b?.pages || [];
  if (pages.length < 2) errors.push('Kitapta en az iki sayfa olmalı.');
  const ids = new Set<string>();
  for (const p of pages) {
    if (ids.has(p.id)) errors.push(`${p.id}: sayfa kimliği tekrar ediyor.`); ids.add(p.id);
    if ((!b.lab || p.art) && !ART.test(String(p.art || ''))) errors.push(`${p.id}: resim ANUNEX’in kendi deposunda olmalı.`);
    if (b.lab && p.task && p.task.kind !== 'CHOICE') errors.push(`${p.id}: laboratuvar görevi modelde bir parça seçtirir (CHOICE).`);
    if (!String(p.text || '').trim()) errors.push(`${p.id}: sayfa metni boş.`);
    const t = p.task; if (!t) continue;
    if (ids.has(t.id)) errors.push(`${t.id}: görev kimliği tekrar ediyor.`); ids.add(t.id);
    if (!['HOTSPOT', 'CHOICE', 'EXPLORE'].includes(t.kind)) { errors.push(`${t.id}: görev türü tanınmıyor.`); continue; }
    const choices = t.kind === 'HOTSPOT' ? (t.hotspots || []).map((h) => h.id) : (t.options || []).map((o) => o.id);
    if (choices.length < (t.kind === 'HOTSPOT' ? 1 : 2)) errors.push(`${t.id}: seçenek ya da dokunma alanı eksik.`);
    if (new Set(choices).size !== choices.length) errors.push(`${t.id}: seçenek kimlikleri tekrar ediyor.`);
    for (const h of t.hotspots || []) if (![h.x, h.y, h.w, h.h].every((v) => Number.isFinite(v) && v >= 0 && v <= 100) || h.x + h.w > 100.5 || h.y + h.h > 100.5) errors.push(`${t.id}/${h.id}: dokunma alanı resmin içinde olmalı.`);
    for (const o of t.options || []) if (o.art && !ART.test(o.art)) errors.push(`${t.id}/${o.id}: resim ANUNEX’in kendi deposunda olmalı.`);
    if (GRADED(t)) {
      const k = t.key;
      if (!k || !(k.correct || []).length || !k.correct.every((c) => choices.includes(c))) errors.push(`${t.id}: cevap anahtarı görevle uyuşmuyor.`);
      else if ((t.need || 1) > k.correct.length) errors.push(`${t.id}: istenen doğru sayısı anahtardan fazla.`);
      if (k && choices.some((c) => !String(k.messages?.[c] || '').trim())) errors.push(`${t.id}: her seçeneğin bir geri bildirimi olmalı.`);
    }
  }
  return errors;
}

/** What the browser may see: no key, no feedback of graded tasks (an EXPLORE task is not graded, so it keeps its own). */
export function publicBook(b: Book) {
  return {
    cover: b.cover, back: b.back || null, lab: b.lab ? { scene: b.lab.scene } : null,
    pages: b.pages.map((p) => ({ id: p.id, art: p.art || null, text: p.text, task: p.task ? {
      id: p.task.id, kind: p.task.kind, prompt: p.task.prompt, hint: p.task.hint || null, need: GRADED(p.task) ? (p.task.need || 1) : 0,
      hotspots: (p.task.hotspots || []).map(({ id, x, y, w, h }) => ({ id, x, y, w, h })),
      options: (p.task.options || []).map((o) => (p.task!.kind === 'EXPLORE' ? { id: o.id, text: o.text, art: o.art || null, say: o.say || null } : { id: o.id, text: o.text })),
    } : null })),
  };
}

const taskOf = (b: Book, id: string) => b.pages.map((p) => p.task).find((t) => t?.id === id) || null;

/** The server decides. A tap on a right place counts once; the first wrong tap of a task spoils its first try. */
export function gradeTap(t: Task, choiceId: string): { correct: boolean; message: string } | null {
  if (!GRADED(t) || !t.key) return null;
  const valid = t.kind === 'HOTSPOT' ? (t.hotspots || []).some((h) => h.id === choiceId) : (t.options || []).some((o) => o.id === choiceId);
  if (!valid) return null;
  return { correct: t.key.correct.includes(choiceId), message: t.key.messages[choiceId] || '' };
}

async function enrollment(env: Env, user: AuthUser) {
  if (user.role !== 'STUDENT' || !user.student_id) return null;
  return one<any>(env.DB.prepare(`SELECT e.institution_id,e.season_id,e.grade_level,e.class_id,s.academic_year FROM student_enrollments e JOIN institution_seasons s ON s.id=e.season_id
    WHERE e.student_id=? AND e.status='ACTIVE' ORDER BY s.status='ACTIVE' DESC LIMIT 1`).bind(user.student_id));
}

/** A student sees an approved book only when it was given to their class; staff see approved books; the editor also those in review. */
async function bookFor(env: Env, user: AuthUser, id: string): Promise<any> {
  const b = await one<any>(env.DB.prepare(`SELECT b.*,o.code outcome_code,o.title outcome_title FROM live_books b JOIN outcomes o ON o.id=b.outcome_id WHERE b.id=?`).bind(id));
  if (!b) return null;
  if (user.role === 'SUPER_ADMIN') return b.status === 'RETIRED' ? null : b;
  if (b.status !== 'APPROVED') return null;
  if (user.role === 'STUDENT') {
    const e = await enrollment(env, user);
    if (!e?.class_id) return null;
    const given = await one<any>(env.DB.prepare(`SELECT id,due_date FROM live_book_assignments WHERE book_id=? AND class_id=?`).bind(b.id, e.class_id));
    return given ? { ...b, due_date: given.due_date } : null;
  }
  return STAFF.includes(user.role) ? b : null;
}

const card = (b: any) => { const bk = parse(b.book_json, { pages: [] }) as Book; return { id: b.id, title: b.title, summary: b.summary, status: b.status, gradeLevel: b.grade_level,
  outcome: { code: b.outcome_code, title: b.outcome_title }, subject: b.subject_name || null, cover: bk.cover?.art || null, lab: Boolean(bk.lab), pages: (bk.pages || []).length, tasks: (bk.pages || []).filter((p) => GRADED(p.task)).length, due: b.due_date || null }; };

async function listBooks(env: Env, user: AuthUser) {
  if (user.role === 'STUDENT') {
    const e = await enrollment(env, user); if (!e?.class_id) return [];
    return (await all<any>(env.DB.prepare(`SELECT b.*,o.code outcome_code,o.title outcome_title,a.due_date FROM live_book_assignments a JOIN live_books b ON b.id=a.book_id JOIN outcomes o ON o.id=b.outcome_id
      WHERE a.class_id=? AND b.status='APPROVED' ORDER BY a.due_date,b.title`).bind(e.class_id))).map(card);
  }
  const statuses = user.role === 'SUPER_ADMIN' ? `('REVIEW','APPROVED')` : `('APPROVED')`;
  const sc = await teacherScope(env, user, 'b.grade_level', 'o.subject_id');
  return (await all<any>(env.DB.prepare(`SELECT b.*,o.code outcome_code,o.title outcome_title,sj.name subject_name FROM live_books b JOIN outcomes o ON o.id=b.outcome_id LEFT JOIN subjects sj ON sj.id=o.subject_id WHERE b.status IN ${statuses}${sc ? ` AND ${sc.sql}` : ''} ORDER BY b.grade_level,o.code,b.title`).bind(...(sc ? sc.args : [])))).map(card);
}

/** Classes this user may give the book to: the institution's classes of the book's grade (a teacher: their own subject classes of that grade). */
async function assignableClasses(env: Env, user: AuthUser, book: any) {
  if (!ASSIGNERS.includes(user.role) || !user.institution_id) return [];
  if (user.role === 'INSTITUTION_MANAGER') return all<any>(env.DB.prepare(`SELECT c.id,c.name,c.grade_level FROM classes c JOIN institution_seasons s ON s.id=c.season_id
    WHERE c.institution_id=? AND s.status='ACTIVE' AND c.grade_level=? ORDER BY c.name`).bind(user.institution_id, book.grade_level));
  return all<any>(env.DB.prepare(`SELECT DISTINCT c.id,c.name,c.grade_level FROM teacher_assignments ta JOIN classes c ON c.id=ta.class_id JOIN institution_seasons s ON s.id=c.season_id JOIN outcomes o ON o.id=?
    WHERE ta.user_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT' AND ta.institution_id=? AND s.status='ACTIVE' AND c.grade_level=? AND (o.subject_id IS NULL OR ta.subject_id=o.subject_id) ORDER BY c.name`)
    .bind(book.outcome_id, user.id, user.institution_id, book.grade_level));
}

/** A finished book → one Öğrenme Evreni play of the outcome (first tries), XP once. Only students; only once. */
async function recordEvidence(env: Env, run: any, book: any, b: Book) {
  if (!run.student_id || run.lu_session_id) return null;
  const answers = parse(run.answers_json, {}) as Record<string, any>;
  const asked = Object.keys(answers).map((id) => ({ t: taskOf(b, id), a: answers[id] })).filter((x) => x.t && GRADED(x.t) && x.a.done);
  if (!asked.length) return null;
  const e = await one<any>(env.DB.prepare(`SELECT e.institution_id,e.season_id,e.grade_level,s.academic_year FROM student_enrollments e JOIN institution_seasons s ON s.id=e.season_id
    WHERE e.student_id=? AND e.status='ACTIVE' ORDER BY s.status='ACTIVE' DESC LIMIT 1`).bind(run.student_id));
  if (!e) return null;
  const cv = await one<any>(env.DB.prepare(`SELECT curriculum_version_id FROM outcomes WHERE id=?`).bind(book.outcome_id));
  const correct = asked.filter((x) => x.a.first === true).length, xp = universeXp(correct, asked.length), sid = crypto.randomUUID();
  const claim = await env.DB.prepare(`UPDATE live_book_runs SET lu_session_id=? WHERE id=? AND lu_session_id IS NULL`).bind(sid, run.id).run();
  if (!Number(claim.meta?.changes || 0)) return null;
  const st: D1PreparedStatement[] = [env.DB.prepare(`INSERT INTO lu_sessions(id,student_id,institution_id,season_id,academic_year,grade_level,template_code,outcome_id,curriculum_version_id,mode,status,timed,item_count,answered_count,correct_count,xp_awarded,client_key,started_at,submitted_at,expires_at)
    VALUES(?,?,?,?,?,?,'LU_CHOICE',?,?,'PRACTICE','SUBMITTED',0,?,?,?,?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`)
    .bind(sid, run.student_id, e.institution_id, e.season_id, e.academic_year, e.grade_level, book.outcome_id, cv?.curriculum_version_id ?? null, asked.length, asked.length, correct, xp, `lbook:${run.id}`, run.started_at)];
  asked.forEach(({ t, a }, k) => st.push(env.DB.prepare(`INSERT INTO lu_session_items(session_id,seq,kind,source,ref_id,repeat,public_json,answer_json,response_json,correct,partial,answered_at) VALUES(?,?,'QUESTION','GAME_CONTENT',?,0,?,?,?,?,?,CURRENT_TIMESTAMP)`)
    .bind(sid, k + 1, `lbook:${book.id}:${t!.id}`, JSON.stringify({ prompt: t!.prompt, kind: t!.kind }), JSON.stringify({ correct: t!.key!.correct }), JSON.stringify(a.picks ?? []), a.first ? 1 : 0, a.first ? 1 : 0)));
  st.push(env.DB.prepare(`INSERT OR IGNORE INTO lu_xp_ledger(student_id,source_type,source_id,xp,reason) VALUES(?,?,?,?,?)`).bind(run.student_id, 'LU_SESSION', sid, xp, 'Canlı Kitap'));
  st.push(env.DB.prepare(`INSERT INTO gamification_profiles(student_id,xp,level,last_activity_date) VALUES(?,?,1,date('now','+3 hours'))
    ON CONFLICT(student_id) DO UPDATE SET xp=xp+excluded.xp,last_activity_date=excluded.last_activity_date,updated_at=CURRENT_TIMESTAMP`).bind(run.student_id, xp));
  await env.DB.batch(st);
  return { xp, correct, asked: asked.length };
}

/** First tries per task, as counts and percentages only; a teacher sees their own classes' students. */
async function bookReport(env: Env, user: AuthUser, book: any, b: Book) {
  let scope = '', binds: unknown[] = [];
  if (user.role === 'TEACHER' || user.role === 'GUIDANCE_TEACHER') {
    scope = `AND r.student_id IN (SELECT e.student_id FROM student_enrollments e JOIN teacher_assignments t ON t.class_id=e.class_id AND t.active=1 WHERE t.user_id=? AND e.status='ACTIVE')`; binds = [user.id];
  } else if (user.role === 'INSTITUTION_MANAGER') { scope = 'AND r.institution_id=?'; binds = [user.institution_id]; }
  const seen = new Set<string>();
  const runs = (await all<any>(env.DB.prepare(`SELECT r.student_id,r.answers_json FROM live_book_runs r WHERE r.book_id=? AND r.status='FINISHED' AND r.student_id IS NOT NULL ${scope} ORDER BY r.started_at,r.id LIMIT 5000`)
    .bind(book.id, ...binds))).filter((r) => !seen.has(r.student_id) && !!seen.add(r.student_id));
  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
  const tasks = b.pages.filter((p) => GRADED(p.task)).map((p) => {
    const given = runs.map((r) => (parse(r.answers_json, {}) as any)[p.task!.id]).filter((a: any) => a?.done);
    return { id: p.task!.id, prompt: p.task!.prompt, answered: given.length, firstTry: pct(given.filter((a: any) => a.first).length, given.length) };
  });
  return { students: runs.length, tasks };
}

export async function handleLiveBooks(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/live-books')) return null;
  const { getAuthUser } = await import('./auth');
  const user = await getAuthUser(env, request);
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Oturum açmanız gerekiyor.');
  if (request.method === 'POST' && request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği ANUNEX üzerinden başlatın.');
  if (!(await featureEnabledFor(env, user, 'LEARNING_UNIVERSE'))) return fail(403, 'FEATURE_DISABLED', 'Öğrenme Evreni bu kurumda kapalı.');
  const p = url.pathname, m = request.method;
  const body = m === 'POST' ? await request.json().catch(() => ({})) as any : {};

  if (p === '/api/live-books' && m === 'GET') return json({ ok: true, books: await listBooks(env, user) });

  const run = p.match(/^\/api\/live-books\/runs\/([0-9a-f-]{36})\/(tap|finish)$/);
  if (run && m === 'POST') {
    const r = await one<any>(env.DB.prepare(`SELECT * FROM live_book_runs WHERE id=? AND user_id=?`).bind(run[1], user.id));
    if (!r) return fail(404, 'RUN_NOT_FOUND', 'Okuma bulunamadı.');
    const book = await bookFor(env, user, r.book_id);
    if (!book) return fail(404, 'BOOK_NOT_FOUND', 'Kitap bulunamadı.');
    const b = parse(book.book_json) as Book;
    if (run[2] === 'tap') {
      const t = taskOf(b, String(body.taskId || ''));
      const g = t ? gradeTap(t, String(body.choiceId || '')) : null;
      if (!t || !g) return fail(400, 'TASK_NOT_FOUND', 'Görev bulunamadı.');
      const answers = parse(r.answers_json, {}); const prev = answers[t.id] || { first: true, found: [], picks: [], done: false };
      const need = t.need || 1;
      if (!prev.done) {
        prev.picks = [...(prev.picks || []), String(body.choiceId)].slice(-20);
        if (!g.correct) prev.first = false;
        else if (!prev.found.includes(body.choiceId)) prev.found.push(String(body.choiceId));
        prev.done = prev.found.length >= need;
        answers[t.id] = prev;
        await env.DB.prepare(`UPDATE live_book_runs SET answers_json=? WHERE id=? AND status='PLAYING'`).bind(JSON.stringify(answers), r.id).run();
      }
      return json({ ok: true, correct: g.correct, message: g.message, found: prev.found.length, need, done: prev.done });
    }
    if (b.lab?.scene === '/kesif-lab/uzay-xr.html') {
      const current = parse(r.answers_json, {}) as Record<string, any>;
      const needed = b.pages.filter((p) => GRADED(p.task));
      if (!needed.length || needed.some((p) => current[p.task!.id]?.done !== true)) {
        return fail(409, 'LAB_TASKS_INCOMPLETE', 'Önce bütün keşif görevlerini tamamla.');
      }
    }
    await env.DB.prepare(`UPDATE live_book_runs SET status='FINISHED',finished_at=COALESCE(finished_at,CURRENT_TIMESTAMP) WHERE id=?`).bind(r.id).run();
    const evidence = await recordEvidence(env, { ...r }, book, b);
    const answers = parse(r.answers_json, {}) as Record<string, any>;
    const graded = b.pages.filter((x) => GRADED(x.task)).length;
    return json({ ok: true, summary: { tasks: graded, done: Object.values(answers).filter((a: any) => a.done).length, firstTry: Object.values(answers).filter((a: any) => a.done && a.first).length, xp: evidence?.xp ?? 0 } });
  }

  const x = p.match(/^\/api\/live-books\/([a-z0-9_-]{3,80})(?:\/(runs|report|approve|classes|assign))?$/);
  if (!x) return fail(404, 'NOT_FOUND', 'Yol bulunamadı.');
  const book = await bookFor(env, user, x[1]);
  if (!book) return fail(404, 'BOOK_NOT_FOUND', user.role === 'STUDENT' ? 'Bu kitap sınıfına verilmemiş.' : 'Kitap bulunamadı ya da henüz onaylanmadı.');
  const b = parse(book.book_json) as Book;
  if (!x[2] && m === 'GET') return json({ ok: true, book: { ...card(book), book: publicBook(b), canApprove: user.role === 'SUPER_ADMIN' && book.status !== 'APPROVED', canAssign: ASSIGNERS.includes(user.role) && book.status === 'APPROVED' } });
  if (x[2] === 'runs' && m === 'POST') {
    const e = await enrollment(env, user); const id = crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO live_book_runs(id,book_id,user_id,student_id,institution_id) VALUES(?,?,?,?,?)`).bind(id, book.id, user.id, user.role === 'STUDENT' ? user.student_id : null, e?.institution_id ?? user.institution_id ?? null).run();
    return json({ ok: true, runId: id }, 201);
  }
  if (x[2] === 'report' && m === 'GET') {
    if (!STAFF.includes(user.role)) return fail(403, 'FORBIDDEN', 'Rapor öğretmenler içindir.');
    return json({ ok: true, report: await bookReport(env, user, book, b) });
  }
  if (x[2] === 'approve' && m === 'POST') {
    if (user.role !== 'SUPER_ADMIN') return fail(403, 'FORBIDDEN', 'Kitabı platform editörü onaylar.');
    const errors = validateBook(b);
    if (errors.length) return fail(400, 'BOOK_INVALID', errors.join(' '));
    if (!['OWNED', 'LICENSED'].includes(book.rights)) return fail(400, 'RIGHTS_UNKNOWN', 'Çizimlerin hakkı bizde olmalı.');
    await env.DB.prepare(`UPDATE live_books SET status='APPROVED',approved_by=?,approved_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(user.id, book.id).run();
    return json({ ok: true, status: 'APPROVED' });
  }
  if (x[2] === 'classes' && m === 'GET') {
    const classes = book.status === 'APPROVED' ? await assignableClasses(env, user, book) : [];
    const given = classes.length ? await all<any>(env.DB.prepare(`SELECT class_id,due_date FROM live_book_assignments WHERE book_id=? AND class_id IN (${classes.map(() => '?').join(',')})`).bind(book.id, ...classes.map((c: any) => c.id))) : [];
    return json({ ok: true, classes: classes.map((c: any) => ({ id: c.id, name: c.name, due: given.find((g) => g.class_id === c.id)?.due_date || null })) });
  }
  if (x[2] === 'assign' && m === 'POST') {
    if (!ASSIGNERS.includes(user.role)) return fail(403, 'FORBIDDEN', 'Kitabı öğretmen ya da kurum yöneticisi ödev olarak verir.');
    if (book.status !== 'APPROVED') return fail(400, 'BOOK_NOT_APPROVED', 'Kitap henüz onaylanmadı.');
    const due = String(body.dueDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || due < new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10)) return fail(400, 'DUE_INVALID', 'Teslim tarihi bugün ya da sonrası olmalı.');
    const cls = (await assignableClasses(env, user, book)).find((c: any) => c.id === body.classId);
    if (!cls) return fail(403, 'CLASS_FORBIDDEN', 'Bu sınıfa ödev veremezsiniz.');
    const existing = await one<any>(env.DB.prepare(`SELECT id FROM live_book_assignments WHERE class_id=? AND book_id=?`).bind(cls.id, book.id));
    if (existing) { await env.DB.prepare(`UPDATE live_book_assignments SET due_date=? WHERE id=?`).bind(due, existing.id).run(); return json({ ok: true, assignmentId: existing.id, updated: true, notified: 0 }); }
    const id = crypto.randomUUID();
    const students = await all<any>(env.DB.prepare(`SELECT u.id FROM student_enrollments e JOIN users u ON u.student_id=e.student_id AND u.role='STUDENT' AND u.active=1 WHERE e.class_id=? AND e.status='ACTIVE'`).bind(cls.id));
    const st: D1PreparedStatement[] = [env.DB.prepare(`INSERT INTO live_book_assignments(id,institution_id,class_id,book_id,assigned_by,due_date) VALUES(?,?,?,?,?,?)`).bind(id, user.institution_id, cls.id, book.id, user.id, due)];
    // the message names the book only — no names, no results
    const isLab = Boolean(parse(book.book_json, {})?.lab);
    for (const s of students) st.push(env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,?,?,?,?,?,?)`)
      .bind(crypto.randomUUID(), s.id, user.institution_id, 'LIVE_BOOK', isLab ? 'Yeni Keşif Lab ödevin var' : 'Yeni Canlı Kitap ödevin var', isLab ? `“${book.title}” laboratuvarını ${due.split('-').reverse().join('.')} tarihine kadar tamamla.` : `“${book.title}” kitabını ${due.split('-').reverse().join('.')} tarihine kadar oku.`, `/canli-kitap/${book.id}`, 'live_book', book.id));
    await env.DB.batch(st);
    return json({ ok: true, assignmentId: id, notified: students.length }, 201);
  }
  return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
}
