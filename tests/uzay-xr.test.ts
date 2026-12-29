import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateBook, publicBook } from '../worker/lib/live-books';
import { evaluatedExam } from './helpers/exam-flow';
// @ts-ignore plain ESM script
import { bookSql } from '../scripts/live-books-sql.mjs';

const file = JSON.parse(readFileSync(new URL('../data/canli-kitap/lab-fb612-uzay-xr.json', import.meta.url), 'utf8'));
it('XR lab is review-gated, valid, mapped to grade 6 and contains no client answer key', () => {
  expect(validateBook(file.book)).toEqual([]);
  expect(file).toMatchObject({ outcomeCode: 'FB.6.1.2', gradeLevel: 6 });
  expect(bookSql(file)).toContain("'REVIEW'");
  expect(JSON.stringify(publicBook(file.book))).not.toMatch(/"key"|"correct"|"messages"/);
});
it('XR rejects premature finish and permits verified completion', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
      INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen','FEN','Fen Bilimleri','NUMERIC');
      INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES('o_xr','cv8','sub_fen',8,'FB.8.9.9','Uzay','Model',1,1);
      INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8xr','school','season',8,'X','8/X');
      UPDATE student_enrollments SET class_id='c8xr' WHERE student_id='s1';
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES('taxr','teacher','school','season','c8xr','sub_fen','SUBJECT');`);
    t.db.prepare(`INSERT INTO live_books(id,outcome_id,grade_level,title,summary,book_json,rights,status) VALUES('labxr','o_xr',8,'Uzay','Özet',?,'OWNED','REVIEW')`).run(JSON.stringify(file.book));
    expect((await t.request('/api/live-books/labxr/approve','POST',{},'admin')).response.status).toBe(200);
    const due = new Date(Date.now()+7*864e5).toISOString().slice(0,10);
    expect((await t.request('/api/live-books/labxr/assign','POST',{classId:'c8xr',dueDate:due},'teacher')).response.status).toBe(201);
    const run = await t.request('/api/live-books/labxr/runs','POST',{},'stuuser');
    const end = () => t.request('/api/live-books/runs/'+run.data.runId+'/finish','POST',{},'stuuser');
    expect((await end()).response.status).toBe(409);
    for (const p of file.book.pages.filter((p: any) => p.task)) {
      const result = await t.request('/api/live-books/runs/'+run.data.runId+'/tap','POST',{taskId:p.task.id,choiceId:p.task.key.correct[0]},'stuuser');
      expect(result.data.done).toBe(true);
    }
    expect((await end()).data.summary).toMatchObject({tasks:5,done:5,firstTry:5});
  } finally { t.db.close(); }
}, 60000);
