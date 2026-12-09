import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';
import { gradeTap, publicBook, validateBook } from '../worker/lib/live-books';
// @ts-ignore plain ESM script
import { bookFiles, bookSql } from '../scripts/live-books-sql.mjs';

/**
 * Canlı Kitap (owner, 9 Dec 2026): page-curl books whose pictures the student taps. Answers are graded on the server only,
 * the platform editor approves a book, a teacher gives it to a class, the class gets a notification, and a finished book is
 * evidence of the outcome. Synthetic data only.
 */
const file = (f: string) => JSON.parse(readFileSync(new URL(`../data/canli-kitap/${f}`, import.meta.url), 'utf8'));
const load = (f: string) => file(f).book;
const files = ['sb532-kapisiz-koy.json', 'fb646-kirmizi-elma.json'];

it('both books pass validation, keep their answers off the client and use only our own pictures', () => {
  for (const f of files) {
    const b = load(f);
    expect(validateBook(b), f).toEqual([]);
    const pub = JSON.stringify(publicBook(b));
    expect(pub).not.toMatch(/"key"|"correct"|"messages"/);
    const arts = [b.cover.art, b.back?.art, ...b.pages.flatMap((p: any) => [p.art, ...(p.task?.options || []).map((o: any) => o.art)])].filter(Boolean);
    for (const a of arts) expect(existsSync(new URL(`../public${a}`, import.meta.url)), a).toBe(true);
  }
});

it('a book is not valid with a picture from elsewhere or a task without an answer', () => {
  const b = load(files[0]);
  expect(validateBook({ ...b, cover: { ...b.cover, art: 'https://example.com/x.png' } }).length).toBeGreaterThan(0);
  const p = b.pages.findIndex((x: any) => x.task);
  const broken = structuredClone(b); broken.pages[p].task.key = [];
  expect(validateBook(broken).length).toBeGreaterThan(0);
});

it('grading: the right choice is correct, the wrong one is not', () => {
  const b = load(files[1]);
  const t = b.pages.find((p: any) => p.task?.kind === 'CHOICE').task;
  expect(gradeTap(t, 'siyah').correct).toBe(true);
  expect(gradeTap(t, t.options.find((o: any) => o.id !== 'siyah').id).correct).toBe(false);
});

it('the seed SQL loads both books for review unless the owner approved them', () => {
  const all = bookFiles(new URL('../data/canli-kitap', import.meta.url).pathname);
  expect(all.length).toBeGreaterThanOrEqual(2);
  for (const f of files) {
    const sql = bookSql(file(f), f);
    expect(sql).toContain("'REVIEW'");
    expect(sql).toMatch(/ON CONFLICT/);
  }
});

async function asUser(t: any, userId: string, path: string, method = 'GET', body?: unknown) {
  const cookie = (await createSession(t.env, userId, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookie, Origin: 'https://app.anunex.com', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) }), t.env, { waitUntil() {}, passThroughOnException() {} });
  const text = await res.text(); let data: any = null; try { data = JSON.parse(text); } catch { data = text; }
  return { response: res, data, text };
}

async function setup() {
  const t = await evaluatedExam('direct', { outcomes: true });
  const book = load(files[1]);
  t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
    INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen','FEN','Fen Bilimleri','NUMERIC');
    INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES('o_fen1','cv8','sub_fen',8,'FB.8.9.1','Işık','Işığın renklerini açıklar.',1,1);
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE student_id='s1';
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('matci','TEACHER','Matematikçi','x','x',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES
      ('ta1','teacher','school','season','c8a','sub_fen','SUBJECT'),('ta3','matci','school','season','c8a','sub_mat','SUBJECT');`);
  t.db.prepare(`INSERT INTO live_books(id,outcome_id,grade_level,title,summary,book_json,rights,status) VALUES('lb1','o_fen1',8,'Kırmızı Elma','Özet',?,'OWNED','REVIEW')`).run(JSON.stringify(book));
  return { t, book };
}

it('review → approve → assign → notification → read → evidence → report', async () => {
  const { t, book } = await setup();
  try {
    // in review: only the editor sees it
    expect((await t.request('/api/live-books/lb1', 'GET', undefined, 'teacher')).response.status).toBe(404);
    expect((await t.request('/api/live-books/lb1/approve', 'POST', {}, 'teacher')).response.status).toBe(404);
    const preview = await t.request('/api/live-books/lb1', 'GET', undefined, 'admin');
    expect(preview.data.book).toMatchObject({ status: 'REVIEW', canApprove: true });
    expect(JSON.stringify(preview.data.book.book)).not.toMatch(/"key"/);
    expect((await t.request('/api/live-books/lb1/approve', 'POST', {}, 'admin')).response.status).toBe(200);

    // not given to the class yet: the student cannot open it
    expect((await t.request('/api/live-books/lb1', 'GET', undefined, 'stuuser')).response.status).toBe(404);
    expect((await t.request('/api/live-books', 'GET', undefined, 'stuuser')).data.books).toEqual([]);

    // the fen teacher sees the class; the math teacher does not; students cannot assign
    expect((await t.request('/api/live-books/lb1/classes', 'GET', undefined, 'teacher')).data.classes.map((c: any) => c.id)).toEqual(['c8a']);
    const mc = await asUser(t, 'matci', '/api/live-books/lb1/classes'); expect(mc.data.classes, mc.text).toEqual([]);
    const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    expect((await asUser(t, 'matci', '/api/live-books/lb1/assign', 'POST', { classId: 'c8a', dueDate: due })).response.status).toBe(403);
    expect((await t.request('/api/live-books/lb1/assign', 'POST', { classId: 'c8a', dueDate: due }, 'stuuser')).response.status).toBe(404);
    expect((await t.request('/api/live-books/lb1/assign', 'POST', { classId: 'c8a', dueDate: '2020-01-01' }, 'teacher')).data.error.code).toBe('DUE_INVALID');
    const given = await t.request('/api/live-books/lb1/assign', 'POST', { classId: 'c8a', dueDate: due }, 'teacher');
    expect(given.response.status, given.text).toBe(201);
    expect(given.data.notified).toBe(1);
    const note = t.db.prepare(`SELECT action_url FROM notifications WHERE recipient_user_id='stuuser' ORDER BY rowid DESC LIMIT 1`).get() as any;
    expect(note.action_url).toBe('/canli-kitap/lb1');

    // the student reads: a wrong tap then the right one; the server grades
    const open = await t.request('/api/live-books/lb1', 'GET', undefined, 'stuuser');
    expect(open.response.status).toBe(200);
    const run = await t.request('/api/live-books/lb1/runs', 'POST', {}, 'stuuser');
    expect(run.response.status).toBe(201);
    const graded = book.pages.filter((p: any) => p.task && p.task.kind !== 'EXPLORE').map((p: any) => p.task);
    const ch = graded.find((x: any) => x.kind === 'CHOICE');
    const wrong = await t.request(`/api/live-books/runs/${run.data.runId}/tap`, 'POST', { taskId: ch.id, choiceId: ch.options.find((o: any) => o.id !== 'siyah').id }, 'stuuser');
    expect(wrong.data.correct).toBe(false);
    const right = await t.request(`/api/live-books/runs/${run.data.runId}/tap`, 'POST', { taskId: ch.id, choiceId: 'siyah' }, 'stuuser');
    expect(right.data).toMatchObject({ correct: true, done: true });
    // another student's run cannot be tapped by someone else
    expect((await t.request(`/api/live-books/runs/${run.data.runId}/tap`, 'POST', { taskId: ch.id, choiceId: 'siyah' }, 'teacher')).response.status).not.toBe(200);
    const fin = await t.request(`/api/live-books/runs/${run.data.runId}/finish`, 'POST', {}, 'stuuser');
    expect(fin.response.status, fin.text).toBe(200);
    expect(fin.data.summary).toMatchObject({ tasks: graded.length, done: 1, firstTry: 0 });
    const ev = t.db.prepare(`SELECT lu_session_id FROM live_book_runs WHERE id=?`).get(run.data.runId) as any;
    expect(ev.lu_session_id).toBeTruthy();

    // the teacher's report: one student, first try 0%
    const rep = await t.request('/api/live-books/lb1/report', 'GET', undefined, 'teacher');
    expect(rep.data.report.students).toBe(1);
    expect(rep.data.report.tasks.find((x: any) => x.id === ch.id)).toMatchObject({ answered: 1, firstTry: 0 });
    expect((await t.request('/api/live-books/lb1/report', 'GET', undefined, 'stuuser')).response.status).toBe(403);
  } finally { t.db.close(); }
}, 60000);
