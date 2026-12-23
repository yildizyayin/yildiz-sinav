import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { gradeCue, publicGraph, validateGraph } from '../worker/lib/video-stories';

/**
 * Videolu Hikâye (owner, 1 Dec 2026): questions inside our own videos and choices that change the story.
 * The key stays on the server, students see approved stories of their grade only, the editor approves, a finished
 * viewing becomes evidence once, the teacher sees percentages only. Synthetic data only.
 */
const story = JSON.parse(readFileSync(new URL('../data/video-stories/fb511-gunes.json', import.meta.url), 'utf8'));
const cue = (id: string) => Object.values(story.graph.scenes).flatMap((s: any) => s.cues).find((c: any) => c.id === id);

it('the Güneş story is whole: every path leads on, every question can be graded, media is ours', () => {
  expect(validateGraph(story.graph)).toEqual([]);
  const broken = JSON.parse(JSON.stringify(story.graph));
  broken.scenes.s1.decision.options[1].to = 'nope'; broken.scenes.s3.cues[1].public.letters = ['A', 'B'];
  broken.scenes.s2a.media = 'https://example.com/x.mp4';
  expect(validateGraph(broken).join(' ')).toMatch(/seçeneğinin sahnesi yok.*|video ANUNEX/);
  expect(validateGraph(broken)).toHaveLength(3);
});

it('the browser never gets the answers', () => {
  const pub = JSON.stringify(publicGraph(story.graph));
  for (const secret of ['"answer"', '"correct"', '"explain"', '"show"', 'MISCONCEPTION', '"fit"', 'ÇEKİRDEK', '"numeric"']) expect(pub).not.toContain(secret);
  expect(publicGraph(story.graph).scenes.s1.decision?.options.map((o) => o.to)).toEqual(['s2a', 's2b', 's2c']);
});

it('grades every kind on the server, the Turkish way', () => {
  expect(gradeCue(cue('c1'), { answer: 'b' })).toBe(true);
  expect(gradeCue(cue('c1'), { answer: 'A' })).toBe(false);
  expect(gradeCue(cue('c2'), { blanks: { b1: ' Gaz ' } })).toBe(true);
  expect(gradeCue(cue('c2'), { blanks: { b1: 'sıvı' } })).toBe(false);
  expect(gradeCue(cue('c3'), { word: 'ÇEKİRDEK' })).toBe(true);
  expect(gradeCue(cue('c3'), { word: 'çekirdek' })).toBe(true);
  expect(gradeCue(cue('c3'), { word: 'ÇEKİDREK' })).toBe(false);
  expect(gradeCue(cue('c4'), { value: '109' })).toBe(true);
  expect(gradeCue(cue('c4'), { value: '108' })).toBe(true);
  expect(gradeCue(cue('c4'), { value: '105' })).toBe(false);
  expect(gradeCue(cue('c5'), { order: ['w1', 'w2', 'w3', 'w4'] })).toBe(true);
  expect(gradeCue(cue('c5'), { order: ['w2', 'w1', 'w3', 'w4'] })).toBe(false);
  expect(gradeCue(cue('c6'), { steps: { t1: '5', t2: '25' } })).toBe(true);
  expect(gradeCue(cue('c6'), { steps: { t1: '5', t2: '20' } })).toBe(false);
});

async function setup() {
  const t = await evaluatedExam('direct', { outcomes: true });
  t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);`);
  const o = t.db.prepare(`SELECT id FROM outcomes WHERE code='M.8.1.1'`).get() as any;
  t.db.prepare(`INSERT INTO video_stories(id,outcome_id,grade_level,title,summary,graph_json,rights,status) VALUES(?,?,8,?,?,?,'OWNED','REVIEW')`)
    .run(story.id, o.id, story.title, story.summary, JSON.stringify({ ...story.graph, note: story.note }));
  return { t, o };
}

it('students see a story only after the editor approves it; teachers cannot approve', async () => {
  const { t, o } = await setup();
  try {
    expect((await t.request('/api/video-stories', 'GET', undefined, 'stuuser')).data.stories).toEqual([]);
    expect((await t.request(`/api/video-stories/${story.id}`, 'GET', undefined, 'stuuser')).response.status).toBe(404);
    expect((await t.request(`/api/video-stories/${story.id}`, 'GET', undefined, 'teacher')).response.status).toBe(404);
    const preview = await t.request(`/api/video-stories/${story.id}`, 'GET', undefined, 'admin');
    expect(preview.response.status, preview.text).toBe(200);
    expect(preview.data.story).toMatchObject({ status: 'REVIEW', canApprove: true, questions: 6, outcome: { code: 'M.8.1.1' } });
    expect((await t.request(`/api/video-stories/${story.id}/approve`, 'POST', {}, 'teacher')).response.status).toBe(404);
    expect((await t.request(`/api/video-stories/${story.id}/approve`, 'POST', {}, 'admin')).data).toMatchObject({ ok: true, status: 'APPROVED' });
    // owner (16 Dec 2026): a matematik story too opens only by homework or a Nibiru study
    expect((await t.request('/api/video-stories', 'GET', undefined, 'stuuser')).data.stories).toEqual([]);
    t.db.prepare(`INSERT INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,flow,story_id,origin) VALUES('nol_hw','s1','school','season',?,'WEAK_OUTCOME','FEN',?,'ASSIGNMENT')`).run(o.id, story.id);
    expect((await t.request('/api/video-stories', 'GET', undefined, 'stuuser')).data.stories.map((s: any) => s.id)).toEqual([story.id]);
    expect((await t.request(`/api/video-stories/${story.id}`, 'GET', undefined, 'parent')).response.status).toBe(404);
  } finally { t.db.close(); }
});

it('a viewing: wrong then right, a choice, the end — evidence once (first tries), the teacher sees percentages', async () => {
  const { t, o } = await setup();
  try {
    t.db.exec(`UPDATE video_stories SET status='APPROVED'`);
    t.db.prepare(`INSERT INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,flow,story_id,origin) VALUES('nol_hw','s1','school','season',?,'WEAK_OUTCOME','FEN',?,'ASSIGNMENT')`).run(o.id, story.id);   // the teacher's story homework (owner, 16 Dec 2026)
    const run = await t.request(`/api/video-stories/${story.id}/runs`, 'POST', {}, 'stuuser');
    expect(run.response.status, run.text).toBe(201);
    const id = run.data.runId, check = (cueId: string, response: any) => t.request(`/api/video-stories/runs/${id}/check`, 'POST', { cueId, response }, 'stuuser');
    expect((await check('c1', { answer: 'B' })).data).toMatchObject({ correct: true, tries: 1, reveal: { answer: expect.stringContaining('karta') } });
    const wrong = await check('c2', { blanks: { b1: 'sıvı' } });
    expect(wrong.data).toEqual({ ok: true, correct: false, tries: 1, reveal: null });                 // no answer yet: watch again
    expect((await check('c2', { blanks: { b1: 'gaz' } })).data).toMatchObject({ correct: true, tries: 2 });
    expect((await check('c3', { word: 'X' })).data.reveal).toBeNull();
    expect((await check('c3', { word: 'Y' })).data).toMatchObject({ correct: false, tries: 2, reveal: { answer: 'ÇEKİRDEK' } });
    expect((await t.request(`/api/video-stories/runs/${id}/choice`, 'POST', { decisionId: 'd1', optionId: 'fire' }, 'stuuser')).data).toEqual({ ok: true, to: 's2c' });
    expect((await t.request(`/api/video-stories/runs/${id}/choice`, 'POST', { decisionId: 'd1', optionId: 'moon' }, 'stuuser')).response.status).toBe(400);
    // someone else's viewing is not theirs to answer
    expect((await t.request(`/api/video-stories/runs/${id}/check`, 'POST', { cueId: 'c4', response: { value: 109 } }, 'teacher')).response.status).toBe(404);
    const end = await t.request(`/api/video-stories/runs/${id}/finish`, 'POST', {}, 'stuuser');
    expect(end.data.summary).toMatchObject({ asked: 3, total: 6, firstTry: 1, path: [{ decision: 'd1', option: 'fire' }] });
    await t.request(`/api/video-stories/runs/${id}/finish`, 'POST', {}, 'stuuser');
    const ses = t.db.prepare(`SELECT outcome_id,status,item_count,correct_count,client_key FROM lu_sessions WHERE student_id='s1'`).all();
    expect(ses).toEqual([{ outcome_id: o.id, status: 'SUBMITTED', item_count: 3, correct_count: 1, client_key: `vstory:${id}` }]);
    expect(t.db.prepare(`SELECT kind,correct FROM lu_session_items ORDER BY seq`).all()).toEqual([{ kind: 'QUESTION', correct: 1 }, { kind: 'CLOZE', correct: 0 }, { kind: 'CLOZE', correct: 0 }]);
    expect(t.db.prepare(`SELECT count(*) n FROM lu_xp_ledger WHERE student_id='s1'`).get()).toEqual({ n: 1 });

    const rep = await t.request(`/api/video-stories/${story.id}/report`, 'GET', undefined, 'teacher');
    expect(rep.response.status, rep.text).toBe(200);
    expect(rep.data.report.students).toBe(1);
    expect(rep.data.report.decisions[0].options.find((x: any) => x.id === 'fire')).toMatchObject({ pct: 100, fit: 'MISCONCEPTION' });
    expect(rep.data.report.cues.find((c: any) => c.id === 'c1')).toMatchObject({ firstTry: 100, answered: 1 });
    expect(rep.text).not.toMatch(/Ali|s1|stuuser/);                                                    // no names, no ids
    expect((await t.request(`/api/video-stories/${story.id}/report`, 'GET', undefined, 'stuuser')).response.status).toBe(403);
  } finally { t.db.close(); }
});
