import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { assignmentDigests } from '../worker/lib/nibiru-assignments';
import app from '../worker/preview-policy-production-entry';
import { createSession } from '../worker/lib/auth';

/**
 * Hikâyeli çalışma ödevi ve "Öğretmenimden iste" (owner, 2 Dec 2026): the class's fen teacher gives a story's full
 * study with a due date; it goes ahead of Nibiru's; results go to the teacher's list and one summary, not to notices;
 * a student asks, the teacher approves. Synthetic data only.
 */
const story = JSON.parse(readFileSync(new URL('../data/video-stories/fb511-gunes.json', import.meta.url), 'utf8'));
const day = (n: number) => new Date(Date.now() + 3 * 3600000 + n * 86400000).toISOString().slice(0, 10);

async function asUser(t: any, userId: string, path: string, method = 'GET', body?: any) {
  const cookie = (await createSession(t.env, userId, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookie, Origin: 'https://app.anunex.com', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) }), t.env, { waitUntil() {}, passThroughOnException() {} });
  return { response: res, data: await res.json().catch(() => null) as any };
}

async function setup() {
  const t = await evaluatedExam('direct', { outcomes: true });
  t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
    INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen','FEN','Fen Bilimleri','NUMERIC');
    INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES
      ('o_fen1','cv8','sub_fen',8,'FB.8.9.1','Mevsimler','Mevsimlerin oluşumunu açıklar.',1,1),
      ('o_fen2','cv8','sub_fen',8,'FB.8.9.2','İklim','İklim ve hava olaylarını ayırt eder.',1,1),
      ('o_fen3','cv8','sub_fen',8,'FB.8.9.3','DNA','DNA’nın yapısını açıklar.',1,1);
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE student_id='s1';
    INSERT INTO student_entities(id,first_name,last_name,normalized_name,status) VALUES('s2','AYŞE','KAYA','AYSE KAYA','ACTIVE');
    INSERT INTO student_enrollments(id,student_id,institution_id,season_id,student_number,grade_level,section,status,class_id) VALUES('enr2','s2','school','season','102',8,'A','ACTIVE','c8a');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id,student_id) VALUES('stu2','STUDENT','Ayşe','x','x',1,'school','s2');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('rehber','GUIDANCE_TEACHER','Rehber','x','x',1,'school'),('matci','TEACHER','Matematikçi','x','x',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES
      ('ta1','teacher','school','season','c8a','sub_fen','SUBJECT'),('ta2','rehber','school','season','c8a',NULL,'GUIDANCE'),('ta3','matci','school','season','c8a','sub_mat','SUBJECT');`);
  const ins = t.db.prepare(`INSERT INTO video_stories(id,outcome_id,grade_level,title,summary,graph_json,rights,status,approved_at) VALUES(?,?,8,?,'Özet',?,'OWNED','APPROVED',CURRENT_TIMESTAMP)`);
  ins.run('vs_fen1', 'o_fen1', 'Mevsimlerin Sırrı', JSON.stringify(story.graph));
  ins.run('vs_fen3', 'o_fen3', 'DNA Dedektifleri', JSON.stringify(story.graph));
  t.db.prepare(`INSERT OR IGNORE INTO learning_nodes(id,academic_year,node_type,subject_id,grade_level,code,title) VALUES('ln_o_fen1','2026-2027','OUTCOME','sub_fen',8,'FB.8.9.1','Mevsimler')`).run();
  const q = t.db.prepare(`INSERT INTO question_bank(id,owner_type,academic_year,grade_level,subject_id,question_type,stem_text,options_json,correct_answer,copyright_status,review_status) VALUES(?,'PLATFORM','2026-2027',8,'sub_fen','MULTIPLE_CHOICE',?,'["A","B","C","D"]','A','OWNED','APPROVED')`);
  for (let i = 1; i <= 6; i++) { q.run(`qf${i}`, `Sentetik ${i}`); t.db.prepare('INSERT INTO question_learning_links(question_id,node_id) VALUES(?,?)').run(`qf${i}`, 'ln_o_fen1'); }
  // s1: Nibiru's study of FB.8.9.2 is running; s2: an earlier study of FB.8.9.1 went to the teacher (struggling)
  t.db.exec(`INSERT INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,flow,origin,waiting,activated_at) VALUES('nol_n1','s1','school','season','o_fen2','WEAK_OUTCOME','FEN','NIBIRU',0,CURRENT_TIMESTAMP);
    INSERT INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,flow,origin,status,teacher_reason) VALUES('nol_old','s2','school','season','o_fen1','WEAK_OUTCOME','FEN','NIBIRU','TEACHER_REVIEW','TEST_NOT_ENOUGH');`);
  return t;
}

it('the fen teacher gives a story study; it goes ahead of Nibiru’s; results stay in the teacher’s list', async () => {
  const t = await setup();
  try {
    const opts = (await t.request('/api/nibiru/assignments/options?storyId=vs_fen1', 'GET', undefined, 'teacher')).data;
    expect(opts.classes).toHaveLength(1);
    expect(opts.classes[0]).toMatchObject({ id: 'c8a', outcome: { code: 'FB.8.9.1' } });
    expect(Object.fromEntries(opts.classes[0].students.map((s: any) => [s.id, s.struggling]))).toEqual({ s1: false, s2: true });
    // only the class's fen teacher (or a manager); never a student
    expect((await asUser(t, 'matci', '/api/nibiru/assignments', 'POST', { storyId: 'vs_fen1', classId: 'c8a', studentIds: ['s1'], dueDate: day(3) })).response.status).toBe(404);
    expect((await t.request('/api/nibiru/assignments', 'POST', { storyId: 'vs_fen1', classId: 'c8a', studentIds: ['s1'], dueDate: day(3) }, 'stuuser')).response.status).toBe(403);
    expect((await t.request('/api/nibiru/assignments', 'POST', { storyId: 'vs_fen1', classId: 'c8a', studentIds: ['s1'], dueDate: day(-1) }, 'teacher')).data.error.code).toBe('DUE_DATE_INVALID');

    const given = await t.request('/api/nibiru/assignments', 'POST', { storyId: 'vs_fen1', classId: 'c8a', studentIds: ['s1', 's2', 'someone-else'], dueDate: day(3) }, 'teacher');
    expect(given.response.status, given.text).toBe(201);
    expect(given.data.students).toBe(2);
    // the homework runs; Nibiru's study waits where it was
    const s1 = t.db.prepare(`SELECT id,origin,waiting,story_id,due_at FROM nibiru_outcome_loops WHERE student_id='s1' AND status='ACTIVE' ORDER BY waiting`).all() as any[];
    expect(s1.map((l) => [l.origin, l.waiting])).toEqual([['ASSIGNMENT', 0], ['NIBIRU', 1]]);
    expect(s1[0]).toMatchObject({ story_id: 'vs_fen1', due_at: day(3) });
    expect((await t.request('/api/video-stories/vs_fen1', 'GET', undefined, 'stuuser')).response.status).toBe(200);
    expect(t.db.prepare(`SELECT count(*) n FROM notifications WHERE recipient_user_id IN ('stuuser','stu2') AND type='NIBIRU_STUDY'`).get()).toMatchObject({ n: 2 });
    const plan = (await t.request('/api/nibiru/coach/plan', 'GET', undefined, 'stuuser')).data;
    expect(plan.active[0]).toMatchObject({ fromTeacher: true, dueAt: day(3), outcome: { code: 'FB.8.9.1' } });
    expect(plan.waiting.map((l: any) => l.outcome.code)).toEqual(['FB.8.9.2']);

    let list = (await t.request('/api/nibiru/assignments', 'GET', undefined, 'teacher')).data.assignments;
    expect(list[0]).toMatchObject({ className: '8/A', outcome: { code: 'FB.8.9.1' }, summary: { students: 2, notStarted: 2, done: 0 } });

    // s1 watches the story and fails the test: no notice goes out; the teacher sees it in the list; Nibiru's study runs again
    const loop = s1[0].id;
    await t.request(`/api/nibiru/coach/loops/${loop}`, 'GET', undefined, 'stuuser');
    const run = await t.request('/api/video-stories/vs_fen1/runs', 'POST', {}, 'stuuser');
    await t.request(`/api/video-stories/runs/${run.data.runId}/finish`, 'POST', {}, 'stuuser');
    expect((await t.request(`/api/nibiru/coach/loops/${loop}/story-done`, 'POST', { runId: run.data.runId }, 'stuuser')).data.step).toBe('MINI_TEST');
    const mt = await t.request(`/api/nibiru/coach/loops/${loop}/mini-test`, 'POST', {}, 'stuuser');
    const ids = (await t.request(`/api/nibiru/coach/mini-tests/${mt.data.testId}`, 'GET', undefined, 'stuuser')).data.questions.map((x: any) => x.id);
    await t.request(`/api/nibiru/coach/mini-tests/${mt.data.testId}/submit`, 'POST', { answers: ids.map((questionId: string) => ({ questionId, answer: 'B' })) }, 'stuuser');
    expect((await t.request(`/api/nibiru/coach/loops/${loop}`, 'GET', undefined, 'stuuser')).data).toMatchObject({ step: 'TEACHER_REVIEW', loop: { teacherReason: 'TEST_NOT_ENOUGH', teacherNotified: 0 } });
    expect(t.db.prepare(`SELECT count(*) n FROM notifications WHERE type='NIBIRU_OUTCOME_SUPPORT'`).get()).toMatchObject({ n: 0 });
    expect(t.db.prepare(`SELECT waiting FROM nibiru_outcome_loops WHERE id='nol_n1'`).get()).toEqual({ waiting: 0 });
    expect((await asUser(t, 'rehber', '/api/reporting/outcome-loops')).data.loops.map((r: any) => r.id)).not.toContain(loop);
    list = (await t.request('/api/nibiru/assignments', 'GET', undefined, 'teacher')).data.assignments;
    expect(list[0].summary).toMatchObject({ teacher: 1, notStarted: 1 });
    expect(list[0].students.find((s: any) => s.loopId === loop)).toMatchObject({ step: 'TEACHER', test: { correct: 0, total: 5 } });

    // one summary after the due date, once
    t.db.exec(`UPDATE nibiru_story_assignments SET due_date='${day(-1)}'`);
    expect((await t.request('/api/nibiru/assignments', 'GET', undefined, 'teacher')).data.assignments[0].students.find((s: any) => s.loopId !== loop).step).toBe('LATE');
    await assignmentDigests(t.env as any);
    await assignmentDigests(t.env as any);
    const digest = t.db.prepare(`SELECT recipient_user_id r,title,body FROM notifications WHERE type='NIBIRU_ASSIGNMENT_SUMMARY'`).all() as any[];
    expect(digest).toHaveLength(1);
    expect(digest[0]).toMatchObject({ r: 'teacher', title: '8/A · FB.8.9.1 hikâyeli çalışma' });
    expect(digest[0].body).toContain('2 öğrenciden 0 tamamladı, 1 öğrenci testi geçemedi');
  } finally { t.db.close(); }
}, 90000);

it('a student asks for a story study; the class’s fen teacher approves it with one tap', async () => {
  const t = await setup();
  try {
    const mine = (await t.request('/api/nibiru/requests', 'GET', undefined, 'stuuser')).data.stories;
    expect(mine.every((s: any) => s.pending === false)).toBe(true);
    expect(mine.map((s: any) => s.storyId).sort()).toEqual(['vs_fen1', 'vs_fen3']);
    // a fen story still cannot be opened by asking alone
    expect((await t.request('/api/video-stories/vs_fen3', 'GET', undefined, 'stuuser')).data.error.code).toBe('STORY_LOCKED');
    const asked = await t.request('/api/nibiru/requests', 'POST', { storyId: 'vs_fen3' }, 'stuuser');
    expect(asked.response.status, asked.text).toBe(201);
    expect((await t.request('/api/nibiru/requests', 'POST', { storyId: 'vs_fen3' }, 'stuuser')).data.pending).toBe(true);
    expect(t.db.prepare(`SELECT recipient_user_id r FROM notifications WHERE type='NIBIRU_STORY_REQUEST'`).all()).toEqual([{ r: 'teacher' }]);
    expect((await asUser(t, 'matci', '/api/nibiru/requests')).data.requests).toHaveLength(0);
    const pending = (await t.request('/api/nibiru/requests', 'GET', undefined, 'teacher')).data.requests;
    expect(pending).toEqual([expect.objectContaining({ student: 'ALI YILMAZ', className: '8/A', outcome: expect.objectContaining({ code: 'FB.8.9.3' }) })]);
    const ok = await t.request(`/api/nibiru/requests/${pending[0].id}/approve`, 'POST', {}, 'teacher');
    expect(ok.response.status).toBe(200);
    expect((await t.request(`/api/nibiru/requests/${pending[0].id}/approve`, 'POST', {}, 'teacher')).response.status).toBe(404);
    // the study is in line behind Nibiru's running one; once it runs, the story opens inside it
    expect(t.db.prepare(`SELECT origin,waiting,story_id,assigned_by FROM nibiru_outcome_loops WHERE id=?`).get(ok.data.loopId)).toEqual({ origin: 'REQUEST', waiting: 1, story_id: 'vs_fen3', assigned_by: 'teacher' });
    expect((await t.request('/api/nibiru/requests', 'GET', undefined, 'stuuser')).data.stories.map((s: any) => s.storyId)).toEqual(['vs_fen1']);
    expect(t.db.prepare(`SELECT title FROM notifications WHERE recipient_user_id='stuuser' AND type='NIBIRU_STUDY'`).get()).toMatchObject({ title: 'Öğretmenin isteğini onayladı' });
  } finally { t.db.close(); }
}, 90000);
