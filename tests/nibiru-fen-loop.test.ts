import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { fenStep, isFenFlow, storyFirstTryRate, storyMisconceptions } from '../worker/lib/nibiru-outcome-loop';

/**
 * Nibiru fen döngüsü (owner, 2 Dec 2026): "youtube kazanım videoları fen grubunda şimdilik olmayacak onun yerine bizim
 * bu hikayeli videolar olacak sonra mini oyun sonra mini 5 soruluk test". Decisions: 5–8 Fen first; a lost game still
 * goes on to the test; a failed test goes straight to the teacher; no parent notice; one active fen loop. Synthetic data.
 */
const story = JSON.parse(readFileSync(new URL('../data/video-stories/fb511-gunes.json', import.meta.url), 'utf8'));

it('runs only for Fen Bilimleri of grades 5–8', () => {
  expect(isFenFlow({ grade_level: 5, subject_code: 'FEN', code: 'FB.5.1.1' })).toBe(true);
  expect(isFenFlow({ grade_level: 8, subject_code: 'NBL-FEN', code: 'X.8.1' })).toBe(true);
  expect(isFenFlow({ grade_level: 7, subject_code: null, code: 'FB.7.2.1' })).toBe(true);
  expect(isFenFlow({ grade_level: 4, subject_code: 'FEN', code: 'FB.4.1.1' })).toBe(false);   // first stage: 5–8 only
  expect(isFenFlow({ grade_level: 9, subject_code: 'FIZ', code: 'FİZ.9.1.1' })).toBe(false);
  expect(isFenFlow({ grade_level: 6, subject_code: 'MAT', code: 'M.6.1.1' })).toBe(false);
  expect(isFenFlow(null)).toBe(false);
});

it('reads the first choice of each decision; exploring afterwards does not count', () => {
  const g = story.graph;
  expect(storyMisconceptions(g, [{ decision: 'd1', option: 'planet' }, { decision: 'd1', option: 'star', explore: true }, { decision: 'd2', option: 'spots' }]))
    .toEqual([{ decision: 'd1', prompt: g.scenes.s1.decision.prompt, text: 'Bir gezegen' }]);
  expect(storyMisconceptions(g, [{ decision: 'd1', option: 'star' }, { decision: 'd2', option: 'sky' }]).map((m) => m.text)).toEqual(['Güneş’in gün boyunca gökyüzündeki yerini izleriz']);
  expect(storyMisconceptions(g, null)).toEqual([]);
  expect(storyFirstTryRate({ c1: { first: true }, c2: { first: false }, c3: { first: true }, c4: { first: true } })).toBe(.75);
  expect(storyFirstTryRate({})).toBeNull();
});

it('orders the steps: story, game, test — a missing step is skipped', () => {
  const base = { status: 'ACTIVE', storyReady: true, storyDone: false, gameDone: false, gameAvailable: true };
  expect(fenStep(base)).toBe('STORY');
  expect(fenStep({ ...base, storyDone: true })).toBe('GAME');
  expect(fenStep({ ...base, storyReady: false })).toBe('GAME');
  expect(fenStep({ ...base, storyDone: true, gameDone: true })).toBe('MINI_TEST');
  expect(fenStep({ ...base, storyReady: false, gameAvailable: false })).toBe('MINI_TEST');
  expect(fenStep({ ...base, status: 'TEACHER_REVIEW' })).toBe('TEACHER_REVIEW');
});

async function setup() {
  const t = await evaluatedExam('direct', { outcomes: true });
  t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
    INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen','FEN','Fen Bilimleri','NUMERIC');
    INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES
      ('o_fen1','cv8','sub_fen',8,'FB.8.9.1','Mevsimler','Mevsimlerin oluşumunu açıklar.',1,1),
      ('o_fen2','cv8','sub_fen',8,'FB.8.9.2','İklim','İklim ve hava olaylarını ayırt eder.',1,1);
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE student_id='s1';
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('rehber','GUIDANCE_TEACHER','Rehber','x','x',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES
      ('ta1','teacher','school','season','c8a','sub_fen','SUBJECT'),('ta2','rehber','school','season','c8a',NULL,'GUIDANCE');
    INSERT OR IGNORE INTO learning_nodes(id,academic_year,node_type,subject_id,grade_level,code,title) VALUES('ln_o_fen1','2026-2027','OUTCOME','sub_fen',8,'FB.8.9.1','Mevsimler');`);
  const q = t.db.prepare(`INSERT INTO question_bank(id,owner_type,academic_year,grade_level,subject_id,question_type,stem_text,options_json,correct_answer,copyright_status,review_status) VALUES(?,'PLATFORM','2026-2027',8,'sub_fen','MULTIPLE_CHOICE',?,'["A","B","C","D"]','A','OWNED','APPROVED')`);
  for (let i = 1; i <= 10; i++) { q.run(`qf${i}`, `Sentetik fen sorusu ${i}`); t.db.prepare('INSERT INTO question_learning_links(question_id,node_id) VALUES(?,?)').run(`qf${i}`, 'ln_o_fen1'); }
  // the story serves FB.8.9.1 (a synthetic copy of the Güneş story's graph)
  t.db.prepare(`INSERT INTO video_stories(id,outcome_id,grade_level,title,summary,graph_json,rights,status,approved_at) VALUES('vs_fen1','o_fen1',8,'Sentetik hikâye','Özet',?,'OWNED','APPROVED',CURRENT_TIMESTAMP)`).run(JSON.stringify(story.graph));
  // a YouTube link for the outcome exists: the fen loop must not use it
  t.db.prepare(`INSERT INTO video_links(id,outcome_id,link_type,url,approved,title) VALUES('vlf','o_fen1','TOPIC','https://www.youtube.com/watch?v=synthetic',1,'YouTube')`).run();
  const as = (path: string, method = 'GET', body?: any) => t.request(`/api/nibiru/coach/loops${path}`, method, body, 'stuuser');
  const run = (id: string, path: any[], answers: any, finished = true) => t.db.prepare(`INSERT INTO video_story_runs(id,story_id,user_id,student_id,institution_id,path_json,answers_json,status,finished_at) VALUES(?,?,'stuuser','s1','school',?,?,?,?)`)
    .run(id, 'vs_fen1', JSON.stringify(path), JSON.stringify(answers), finished ? 'FINISHED' : 'PLAYING', finished ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null);
  return { t, as, run };
}

it('story → game → test; a failed test goes straight to the teachers with the story’s misconception', async () => {
  const { t, as, run } = await setup();
  try {
    const started = await as('', 'POST', { outcomeId: 'o_fen1' });
    expect(started.response.status, started.text).toBe(201);
    expect(started.data).toMatchObject({ flow: 'FEN', step: 'STORY', video: null, story: { id: 'vs_fen1', skippable: false }, storyMissing: false });
    const id = started.data.loop.id;
    expect(t.db.prepare(`SELECT flow,video_ref,story_id FROM nibiru_outcome_loops WHERE id=?`).get(id)).toEqual({ flow: 'FEN', video_ref: null, story_id: 'vs_fen1' });

    // one fen study at a time: the second outcome points back to the running one
    const busy = await as('', 'POST', { outcomeId: 'o_fen2' });
    expect(busy.response.status).toBe(409);
    expect(busy.data.error).toMatchObject({ code: 'FEN_LOOP_BUSY', details: { loopId: id, code: 'FB.8.9.1' } });
    expect((await as('', 'POST', { outcomeId: 'o_fen1' })).data.loop.id).toBe(id);

    // the order holds: no test or game before the story; an unfinished viewing does not count
    expect((await as(`/${id}/mini-test`, 'POST')).data.error.code).toBe('STORY_FIRST');
    expect((await as(`/${id}/game`, 'POST')).data.error.code).toBe('STORY_FIRST');
    expect((await as(`/${id}/story-skip`, 'POST')).data.error.code).toBe('STORY_SKIP_NOT_ALLOWED');
    run('11111111-1111-4111-8111-111111111111', [{ decision: 'd1', option: 'fire' }], {}, false);
    expect((await as(`/${id}/story-done`, 'POST', { runId: '11111111-1111-4111-8111-111111111111' })).data.error.code).toBe('STORY_NOT_FINISHED');
    run('22222222-2222-4222-8222-222222222222', [{ decision: 'd1', option: 'fire' }, { decision: 'd1', option: 'star', explore: true }, { decision: 'd2', option: 'spots' }], { c1: { first: false } });
    const viewed = await as(`/${id}/story-done`, 'POST', { runId: '22222222-2222-4222-8222-222222222222' });
    expect(viewed.response.status, viewed.text).toBe(200);
    // no approved Evren game for the outcome here: the game step is said to be missing and the test comes next
    expect(viewed.data).toMatchObject({ step: 'MINI_TEST', gameMissing: true, loop: { misconceptions: [{ text: 'Yanan bir ateş topu' }] } });

    const mt = await as(`/${id}/mini-test`, 'POST');
    expect(mt.response.status, mt.text).toBe(200);
    const ids = (await t.request(`/api/nibiru/coach/mini-tests/${mt.data.testId}`, 'GET', undefined, 'stuuser')).data.questions.map((x: any) => x.id);
    expect(ids).toHaveLength(5);
    await t.request(`/api/nibiru/coach/mini-tests/${mt.data.testId}/submit`, 'POST', { answers: ids.map((questionId: string, i: number) => ({ questionId, answer: i < 2 ? 'A' : 'B' })) }, 'stuuser');
    const after = (await as(`/${id}`)).data;
    expect(after).toMatchObject({ step: 'TEACHER_REVIEW', loop: { teacherReason: 'TEST_NOT_ENOUGH', teacherNotified: 2 }, miniTest: { correct: 2 } });
    // no game after a failed test in the fen order; the teachers are told once, with what the story showed
    expect((await as(`/${id}/game`, 'POST')).data.error.code).toBe('LOOP_CLOSED');
    const notes = t.db.prepare(`SELECT recipient_user_id r,body FROM notifications WHERE type='NIBIRU_OUTCOME_SUPPORT' ORDER BY r`).all() as any[];
    expect(notes.map((n) => n.r)).toEqual(['rehber', 'teacher']);
    expect(notes[0].body).toContain('FB.8.9.1');
    expect(notes[0].body).toContain('“Yanan bir ateş topu”');
    expect(notes[0].body).toContain('Mini test 2/5');
    // no parent is told
    expect(t.db.prepare(`SELECT count(*) n FROM notifications n JOIN users u ON u.id=n.recipient_user_id WHERE u.role='PARENT'`).get()).toMatchObject({ n: 0 });
    const queue = (await t.request('/api/reporting/outcome-loops', 'GET', undefined, 'teacher')).data.loops;
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({ flow: 'FEN', teacher_reason: 'TEST_NOT_ENOUGH', misconceptions: [{ text: 'Yanan bir ateş topu' }] });
    expect(queue[0].misconceptions_json).toBeUndefined();

    // the loop is closed for the student: the next fen outcome may start now
    expect((await as('', 'POST', { outcomeId: 'o_fen2' })).response.status).toBe(201);
  } finally { t.db.close(); }
}, 60000);

it('a lost game still leads to the test; a second try is offered once; a good recent viewing may skip the story', async () => {
  const { t, as, run } = await setup();
  try {
    // finished well a few days ago: the story may be skipped
    run('33333333-3333-4333-8333-333333333333', [{ decision: 'd1', option: 'star' }], { c1: { first: true }, c2: { first: true }, c3: { first: true }, c4: { first: true }, c5: { first: false } });
    const started = await as('', 'POST', { outcomeId: 'o_fen1' });
    expect(started.data).toMatchObject({ step: 'STORY', story: { skippable: true } });
    const id = started.data.loop.id;
    expect((await as(`/${id}/story-skip`, 'POST')).data).toMatchObject({ step: 'MINI_TEST', loop: { misconceptions: [] } });

    // a game round played and lost (2/5): the game step waits for the student's choice, the test is not open yet
    t.db.exec(`INSERT INTO lu_sessions(id,student_id,institution_id,season_id,academic_year,grade_level,template_code,outcome_id,mode,status,item_count,answered_count,correct_count,xp_awarded,client_key,submitted_at,expires_at)
      SELECT 'lus_fen1','s1','school','season','2026-2027',8,code,'o_fen1','PRACTICE','SUBMITTED',5,5,2,14,'loop-synthetic-1',CURRENT_TIMESTAMP,datetime('now','+1 day') FROM lu_game_templates LIMIT 1;
      UPDATE nibiru_outcome_loops SET lu_session_id='lus_fen1',game_attempts=1 WHERE id='${id}';`);
    const lost = (await as(`/${id}`)).data;
    expect(lost).toMatchObject({ step: 'GAME', game: { status: 'FAILED', correct: 2 }, loop: { gameTriesLeft: 1, gameBestPercent: 40 } });
    expect((await as(`/${id}/mini-test`, 'POST')).data.error.code).toBe('GAME_FIRST');
    // the student chooses the test: the lost game does not stop the loop
    const on = await as(`/${id}/game/done`, 'POST');
    expect(on.response.status, on.text).toBe(200);
    expect(on.data).toMatchObject({ step: 'MINI_TEST', loop: { gameBestPercent: 40 } });
    expect((await as(`/${id}/game`, 'POST')).data.error.code).toBe('GAME_DONE');

    const mt = await as(`/${id}/mini-test`, 'POST');
    const ids = (await t.request(`/api/nibiru/coach/mini-tests/${mt.data.testId}`, 'GET', undefined, 'stuuser')).data.questions.map((x: any) => x.id);
    await t.request(`/api/nibiru/coach/mini-tests/${mt.data.testId}/submit`, 'POST', { answers: ids.map((questionId: string, i: number) => ({ questionId, answer: i < 4 ? 'A' : 'B' })) }, 'stuuser');
    expect((await as(`/${id}`)).data).toMatchObject({ step: 'PASSED', miniTest: { correct: 4 }, loop: { teacherNotified: 0 } });
    expect(t.db.prepare(`SELECT count(*) n FROM notifications WHERE type='NIBIRU_OUTCOME_SUPPORT'`).get()).toMatchObject({ n: 0 });
  } finally { t.db.close(); }
}, 60000);

it('other subjects keep the classic order with their video', async () => {
  const { t, as } = await setup();
  try {
    const o = t.db.prepare(`SELECT id FROM outcomes WHERE code='M.8.1.1'`).get() as any;
    t.db.prepare(`INSERT INTO video_links(id,outcome_id,link_type,url,approved,title) VALUES('vlm',?,'TOPIC','https://www.youtube.com/watch?v=mathsynth',1,'Üslü')`).run(o.id);
    const started = await as('', 'POST', { outcomeId: o.id });
    expect(started.data).toMatchObject({ step: 'VIDEO', video: { provider: 'YOUTUBE' } });
    expect(started.data.flow).toBeUndefined();
    // a classic loop does not block a fen one
    expect((await as('', 'POST', { outcomeId: 'o_fen1' })).response.status).toBe(201);
  } finally { t.db.close(); }
}, 60000);
