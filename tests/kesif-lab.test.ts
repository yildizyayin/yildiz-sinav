import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { gradeTap, publicBook, validateBook } from '../worker/lib/live-books';
// @ts-ignore plain ESM script
import { bookSql } from '../scripts/live-books-sql.mjs';

/**
 * Keşif Lab (owner, 14 Dec 2026: "laboratuvar … bugün yapalım"): the 3D heart becomes an ANUNEX lab on the Canlı Kitap
 * rails — editor approval, homework with a notification, server-side grading, outcome evidence, teacher report.
 * The lab page holds no answers and loads nothing from other sites. Synthetic data only.
 */
const file = JSON.parse(readFileSync(new URL('../data/canli-kitap/lab-fb733-kalp.json', import.meta.url), 'utf8'));
const book = file.book;
const page = readFileSync(new URL('../public/kesif-lab/kalp.html', import.meta.url), 'utf8');

it('the lab book is valid, tied to FB.7.3.3, waits for review, and its key stays on the server', () => {
  expect(validateBook(book)).toEqual([]);
  expect(file).toMatchObject({ outcomeCode: 'FB.7.3.3', gradeLevel: 7, rights: 'OWNED' });
  expect(bookSql(file, 'lab')).toContain("'REVIEW'");
  const pub = publicBook(book) as any;
  expect(pub.lab).toEqual({ scene: '/kesif-lab/kalp.html' });
  expect(JSON.stringify(pub)).not.toMatch(/"key"|"correct"|"messages"/);
  expect(pub.pages.filter((p: any) => p.task).every((p: any) => p.task.hint && p.task.options.length === 11)).toBe(true);
  const t = book.pages.find((p: any) => p.task?.id === 'g1').task;
  expect(gradeTap(t, 'LV')!.correct).toBe(true);
  expect(gradeTap(t, 'RV')!.correct).toBe(false);
  expect(gradeTap(t, 'yok')).toBeNull();
  expect(validateBook({ ...book, lab: { scene: 'https://example.com/x.html' } })).toContain('Laboratuvar sahnesi ANUNEX’in kendi deposunda olmalı.');
});

it('the lab page answers nothing itself and loads three.js from our own files', () => {
  for (const f of ['kalp.html', 'kalp-kapak.svg', 'vendor/three.min.js', 'vendor/OrbitControls.js', 'vendor/THREE-LICENSE.txt']) expect(existsSync(new URL(`../public/kesif-lab/${f}`, import.meta.url)), f).toBe(true);
  expect(page).not.toMatch(/TASKS=\[\['/);
  expect(page).not.toMatch(/<script[^>]+src="https?:/);
  expect(page).toContain("post({type:'pick'");
  expect(page).toContain('e.origin!==location.origin');
});

it('approve → assign → notification → taps graded on the server → evidence', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
      INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen','FEN','Fen Bilimleri','NUMERIC');
      INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES('o_lab','cv8','sub_fen',8,'FB.8.9.9','Sistemler','Dolaşım sistemini model üzerinde gözlemler.',1,1);
      INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8l','school','season',8,'L','8/L');
      UPDATE student_enrollments SET class_id='c8l' WHERE student_id='s1';
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES('tal','teacher','school','season','c8l','sub_fen','SUBJECT');`);
    t.db.prepare(`INSERT INTO live_books(id,outcome_id,grade_level,title,summary,book_json,rights,status) VALUES('lab1','o_lab',8,'Kalp','Özet',?,'OWNED','REVIEW')`).run(JSON.stringify(book));
    expect((await t.request('/api/live-books/lab1/approve', 'POST', {}, 'admin')).response.status).toBe(200);
    const list = await t.request('/api/live-books', 'GET', undefined, 'teacher');
    expect(list.data.books.find((b: any) => b.id === 'lab1')).toMatchObject({ lab: true, tasks: 6 });
    const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    expect((await t.request('/api/live-books/lab1/assign', 'POST', { classId: 'c8l', dueDate: due }, 'teacher')).response.status).toBe(201);
    const note = t.db.prepare(`SELECT title,action_url FROM notifications WHERE recipient_user_id='stuuser' ORDER BY rowid DESC LIMIT 1`).get() as any;
    expect(note).toEqual({ title: 'Yeni Keşif Lab ödevin var', action_url: '/canli-kitap/lab1' });
    const open = await t.request('/api/live-books/lab1', 'GET', undefined, 'stuuser');
    expect(open.data.book.book.lab.scene).toBe('/kesif-lab/kalp.html');
    const run = await t.request('/api/live-books/lab1/runs', 'POST', {}, 'stuuser');
    const tap = (taskId: string, choiceId: string) => t.request(`/api/live-books/runs/${run.data.runId}/tap`, 'POST', { taskId, choiceId }, 'stuuser');
    expect((await tap('g1', 'RV')).data).toMatchObject({ correct: false });
    expect((await tap('g1', 'LV')).data).toMatchObject({ correct: true, done: true });
    for (const [id, part] of [['g2', 'aort'], ['g3', 'pulmart'], ['g4', 'RA'], ['g5', 'pulmven'], ['g6', 'lung']]) expect((await tap(id, part)).data.correct, id).toBe(true);
    const fin = await t.request(`/api/live-books/runs/${run.data.runId}/finish`, 'POST', {}, 'stuuser');
    expect(fin.data.summary).toMatchObject({ tasks: 6, done: 6, firstTry: 5 });
  } finally { t.db.close(); }
}, 60000);
