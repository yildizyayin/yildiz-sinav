import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { isStudyFlow } from '../worker/lib/fen-flow';

/**
 * Video access (owner, 16 Dec 2026: "tamamen senin kararların doğrultusunda"): Fen, Matematik and Türkçe stories of
 * grades 5–8 open for a student only by the teacher's story homework, a Nibiru study, or once watched there — never
 * from a free shelf. Synthetic data only.
 */
const story = JSON.parse(readFileSync(new URL('../data/video-stories/fb511-gunes.json', import.meta.url), 'utf8'));
const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

it('the study flow covers Fen, Matematik and Türkçe of grades 5–8 only', () => {
  expect(isStudyFlow({ grade_level: 6, subject_code: 'MAT', code: 'M.6.1.1' })).toBe(true);
  expect(isStudyFlow({ grade_level: 5, subject_code: 'NBL-TUR', code: 'T.5.1.1' })).toBe(true);
  expect(isStudyFlow({ grade_level: 7, subject_code: 'FEN', code: 'FB.7.1.1' })).toBe(true);
  expect(isStudyFlow({ grade_level: 9, subject_code: 'MAT', code: 'M.9.1.1' })).toBe(false);
  expect(isStudyFlow({ grade_level: 6, subject_code: 'ING', code: 'E.6.1.1' })).toBe(false);
});

it('a matematik story stays off the shelf until the math teacher gives it as homework', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
      INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
      UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);`);
    const math = t.db.prepare(`SELECT id FROM outcomes WHERE code='M.8.1.1'`).get() as any;
    const tur = t.db.prepare(`SELECT id FROM outcomes WHERE code='T.8.1.1'`).get() as any;
    const ins = t.db.prepare(`INSERT INTO video_stories(id,outcome_id,grade_level,title,summary,graph_json,rights,status,approved_at) VALUES(?,?,8,?,'Özet',?,'OWNED','APPROVED',CURRENT_TIMESTAMP)`);
    ins.run('vs_mat1', math.id, 'Matematik hikâyesi', JSON.stringify(story.graph));
    ins.run('vs_tur1', tur.id, 'Türkçe hikâyesi', JSON.stringify(story.graph));
    const list = async () => (await t.request('/api/video-stories', 'GET', undefined, 'stuuser')).data.stories.map((s: any) => s.id);
    expect(await list()).toEqual([]);
    expect((await t.request('/api/video-stories/vs_mat1', 'GET', undefined, 'stuuser')).data.error.code).toBe('STORY_LOCKED');
    const given = await t.request('/api/nibiru/assignments', 'POST', { storyId: 'vs_mat1', classId: 'c8a', studentIds: ['s1'], dueDate: day(3) }, 'teacher');
    expect(given.response.status, given.text).toBe(201);
    expect(await list()).toEqual(['vs_mat1']);                    // the Türkçe story stays closed
    expect((await t.request('/api/video-stories/vs_mat1', 'GET', undefined, 'stuuser')).response.status).toBe(200);
    // a teacher of another subject cannot give it
    expect((await t.request('/api/nibiru/assignments', 'POST', { storyId: 'vs_tur1', classId: 'c8a', studentIds: ['s1'], dueDate: day(3) }, 'teacher')).response.status).toBe(404);
  } finally { t.db.close(); }
}, 60000);
