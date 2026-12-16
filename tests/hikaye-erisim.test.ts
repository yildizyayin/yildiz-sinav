import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * Owner, 2 Dec 2026: "hikayeli videoları münferit öğrenci izleyemeyecek". A fen story opens for a student only inside
 * a Nibiru study (and stays open to watch again once watched there); staff preview everything; stories of subjects
 * without a story study keep their shelf. Synthetic data only.
 */
const story = JSON.parse(readFileSync(new URL('../data/video-stories/fb511-gunes.json', import.meta.url), 'utf8'));

async function setup() {
  const t = await evaluatedExam('direct', { outcomes: true });
  t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
    INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen','FEN','Fen Bilimleri','NUMERIC');
    INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES('o_fen1','cv8','sub_fen',8,'FB.8.9.1','Mevsimler','Mevsimlerin oluşumunu açıklar.',1,1);`);
  const math = t.db.prepare(`SELECT id FROM outcomes WHERE code='M.8.1.1'`).get() as any;
  const ins = t.db.prepare(`INSERT INTO video_stories(id,outcome_id,grade_level,title,summary,graph_json,rights,status,approved_at) VALUES(?,?,8,?,'Özet',?,'OWNED','APPROVED',CURRENT_TIMESTAMP)`);
  ins.run('vs_fen1', 'o_fen1', 'Fen hikâyesi', JSON.stringify(story.graph));
  ins.run('vs_mat1', math.id, 'Matematik hikâyesi', JSON.stringify(story.graph));
  return t;
}

it('a fen story opens only inside a Nibiru study; once watched it can be watched again', async () => {
  const t = await setup();
  try {
    const list = async () => (await t.request('/api/video-stories', 'GET', undefined, 'stuuser')).data.stories.map((s: any) => s.id);
    // no study yet: the fen story is not on the shelf and cannot be opened or played; since 16 Dec 2026 (owner) the
    // matematik story follows the same rule
    expect(await list()).toEqual([]);
    const locked = await t.request('/api/video-stories/vs_fen1', 'GET', undefined, 'stuuser');
    expect(locked.response.status).toBe(403);
    expect(locked.data.error.code).toBe('STORY_LOCKED');
    expect((await t.request('/api/video-stories/vs_fen1/runs', 'POST', {}, 'stuuser')).response.status).toBe(403);
    // staff preview every approved story
    expect((await t.request('/api/video-stories/vs_fen1', 'GET', undefined, 'teacher')).response.status).toBe(200);

    // Nibiru opens the study: the story opens inside it
    const started = await t.request('/api/nibiru/coach/loops', 'POST', { outcomeId: 'o_fen1' }, 'stuuser');
    expect(started.data).toMatchObject({ flow: 'FEN', step: 'STORY', story: { id: 'vs_fen1' } });
    const id = started.data.loop.id;
    expect((await t.request('/api/video-stories/vs_fen1', 'GET', undefined, 'stuuser')).response.status).toBe(200);
    const run = await t.request('/api/video-stories/vs_fen1/runs', 'POST', {}, 'stuuser');
    expect(run.response.status, run.text).toBe(201);
    expect((await t.request(`/api/video-stories/runs/${run.data.runId}/finish`, 'POST', {}, 'stuuser')).response.status).toBe(200);
    expect((await t.request(`/api/nibiru/coach/loops/${id}/story-done`, 'POST', { runId: run.data.runId }, 'stuuser')).response.status).toBe(200);

    // the study ends (here the teacher closes it): the watched story stays open to watch again
    t.db.exec(`UPDATE nibiru_outcome_loops SET status='CLOSED',closed_at=CURRENT_TIMESTAMP WHERE id='${id}'`);
    expect((await t.request('/api/video-stories/vs_fen1', 'GET', undefined, 'stuuser')).response.status).toBe(200);
    expect((await list()).sort()).toEqual(['vs_fen1']);
  } finally { t.db.close(); }
}, 60000);

it('a study closed before the story was watched does not unlock it', async () => {
  const t = await setup();
  try {
    const started = await t.request('/api/nibiru/coach/loops', 'POST', { outcomeId: 'o_fen1' }, 'stuuser');
    t.db.exec(`UPDATE nibiru_outcome_loops SET status='CLOSED' WHERE id='${started.data.loop.id}'`);
    expect((await t.request('/api/video-stories/vs_fen1', 'GET', undefined, 'stuuser')).data.error.code).toBe('STORY_LOCKED');
  } finally { t.db.close(); }
}, 60000);

it('Nibiru planım lists the running study with its next step, then the finished ones; students only', async () => {
  const t = await setup();
  try {
    expect((await t.request('/api/nibiru/coach/plan', 'GET', undefined, 'stuuser')).data).toMatchObject({ ok: true, active: [], done: [] });
    const started = await t.request('/api/nibiru/coach/loops', 'POST', { outcomeId: 'o_fen1' }, 'stuuser');
    const plan = (await t.request('/api/nibiru/coach/plan', 'GET', undefined, 'stuuser')).data;
    expect(plan.active).toEqual([expect.objectContaining({ id: started.data.loop.id, flow: 'FEN', step: 'STORY', outcome: expect.objectContaining({ code: 'FB.8.9.1' }), story: expect.objectContaining({ id: 'vs_fen1', title: 'Fen hikâyesi' }) })]);
    t.db.exec(`UPDATE nibiru_outcome_loops SET status='PASSED',closed_at=CURRENT_TIMESTAMP WHERE id='${started.data.loop.id}'`);
    const after = (await t.request('/api/nibiru/coach/plan', 'GET', undefined, 'stuuser')).data;
    expect(after.active).toEqual([]);
    expect(after.done.map((l: any) => [l.status, l.step])).toEqual([['PASSED', 'PASSED']]);
    expect((await t.request('/api/nibiru/coach/plan', 'GET', undefined, 'teacher')).response.status).toBe(403);
  } finally { t.db.close(); }
}, 60000);
