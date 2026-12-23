import { expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { evaluateNibiruTriggers, isStruggling, remindNibiruStudies, runNibiruTriggers, struggleEvidence } from '../worker/lib/nibiru-triggers';

/**
 * Nibiru uyarısı (owner, 2 Dec 2026): Nibiru opens fen studies by itself — a struggle in the last 30 days of deneme,
 * föy and yazılı (1–2 questions: all wrong or blank; 3+: under 50%), or a missed lesson. One runs, the rest wait;
 * nothing empty is opened; a reminder after 2 days; the teacher sees "başlamadı" after 7. Synthetic data only.
 */
it('reads a struggle the way the owner set it', () => {
  expect(isStruggling(1, 0)).toBe(true);
  expect(isStruggling(2, 0)).toBe(true);
  expect(isStruggling(2, 1)).toBe(false);
  expect(isStruggling(20, 9)).toBe(true);    // 19 of 20 wrong is a struggle, not "all wrong"
  expect(isStruggling(20, 10)).toBe(false);
  expect(isStruggling(0, 0)).toBe(false);
  const now = new Date('2026-12-02T12:00:00Z');
  const ev = struggleEvidence([
    { outcome_id: 'o', question_key: 'q1', source: 'EXAM', result: 0, at: '2026-11-20' },
    { outcome_id: 'o', question_key: 'q1', source: 'EXAM', result: 1, at: '2026-11-25' },      // the latest answer counts
    { outcome_id: 'o', question_key: 'q2', source: 'FOY', result: null, at: '2026-11-28 10:00:00' },
    { outcome_id: 'o', question_key: 'q3', source: 'WRITTEN', result: 0, at: '2026-11-29' },
    { outcome_id: 'o', question_key: 'q4', source: 'MINI_TEST', result: 0, at: '2026-11-29' },  // not a trigger source
    { outcome_id: 'o', question_key: 'q5', source: 'EXAM', result: 0, at: '2026-10-01' },       // outside 30 days
    { outcome_id: 'p', question_key: 'q6', source: 'EXAM', result: 0, at: '2026-11-10' },
  ] as any, now, new Map([['p', Date.parse('2026-11-15T00:00:00Z')]]));                         // p: not newer than its last study
  expect(ev.get('o')).toEqual({ questions: 3, correct: 1, bySource: { EXAM: { questions: 1, correct: 1 }, FOY: { questions: 1, correct: 0 }, WRITTEN: { questions: 1, correct: 0 } } });
  expect(ev.has('p')).toBe(false);
});

async function setup() {
  const t = await evaluatedExam('direct', { outcomes: true });
  expect((await t.request(`${t.base}/release`, 'POST', {})).response.status).toBe(200);
  t.db.exec(`INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen','FEN','Fen Bilimleri','NUMERIC');
    INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES
      ('o_fen1','cv8','sub_fen',8,'FB.8.9.1','Mevsimler','Mevsimlerin oluşumunu açıklar.',1,1),
      ('o_fen2','cv8','sub_fen',8,'FB.8.9.2','İklim','İklim ve hava olaylarını ayırt eder.',1,1),
      ('o_fen3','cv8','sub_fen',8,'FB.8.9.3','DNA','DNA’nın yapısını açıklar.',1,1);
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE student_id='s1';
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('rehber','GUIDANCE_TEACHER','Rehber','x','x',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES
      ('ta1','teacher','school','season','c8a','sub_fen','SUBJECT'),('ta2','rehber','school','season','c8a',NULL,'GUIDANCE');`);
  // the deneme's two blank math questions are re-linked to FB.8.9.1 (all blank → a struggle); two wrong/blank Turkish ones to FB.8.9.2
  const blanks = (t.db.prepare(`SELECT sa.exam_question_id id,sa.status,qo.outcome_id o FROM student_answers sa JOIN exam_participants ep ON ep.id=sa.participant_id JOIN question_outcomes qo ON qo.exam_question_id=sa.exam_question_id WHERE ep.student_id='s1' AND sa.status<>'CORRECT'`).all() as any[]);
  const mat = t.db.prepare(`SELECT id FROM outcomes WHERE code='M.8.1.1'`).get() as any;
  const fen1 = blanks.filter((b) => b.o === mat.id).slice(0, 2), fen2 = blanks.filter((b) => b.o !== mat.id).slice(0, 2);
  expect(fen1.length).toBe(2); expect(fen2.length).toBeGreaterThan(0);
  for (const b of fen1) t.db.prepare(`UPDATE question_outcomes SET outcome_id='o_fen1' WHERE exam_question_id=?`).run(b.id);
  for (const b of fen2) t.db.prepare(`UPDATE question_outcomes SET outcome_id='o_fen2' WHERE exam_question_id=?`).run(b.id);
  // something to study FB.8.9.1 and FB.8.9.3 with (5+ approved questions); FB.8.9.2 has nothing
  const q = t.db.prepare(`INSERT INTO question_bank(id,owner_type,academic_year,grade_level,subject_id,question_type,stem_text,options_json,correct_answer,copyright_status,review_status) VALUES(?,'PLATFORM','2026-2027',8,'sub_fen','MULTIPLE_CHOICE',?,'["A","B","C","D"]','A','OWNED','APPROVED')`);
  for (const o of ['o_fen1', 'o_fen3']) {
    t.db.prepare(`INSERT OR IGNORE INTO learning_nodes(id,academic_year,node_type,subject_id,grade_level,code,title) SELECT 'ln_'||id,'2026-2027','OUTCOME',subject_id,8,code,title FROM outcomes WHERE id=?`).run(o);
    for (let i = 1; i <= 6; i++) { q.run(`q_${o}_${i}`, `Sentetik ${o} ${i}`); t.db.prepare('INSERT INTO question_learning_links(question_id,node_id) VALUES(?,?)').run(`q_${o}_${i}`, `ln_${o}`); }
  }
  return t;
}

it('opens one study for a struggle, keeps the rest in line, and opens nothing empty', async () => {
  const t = await setup();
  try {
    const plan = async () => (await t.request('/api/nibiru/coach/plan', 'GET', undefined, 'stuuser')).data;
    // opening Evren checks the student: FB.8.9.1 opens; FB.8.9.2 has nothing to study with
    const first = await plan();
    expect(first.active.map((l: any) => [l.outcome.code, l.step])).toEqual([['FB.8.9.1', 'MINI_TEST']]);
    expect(first.waiting).toEqual([]);
    const loop1 = first.active[0].id;
    expect(t.db.prepare(`SELECT origin,waiting,activated_at IS NOT NULL a,started_at FROM nibiru_outcome_loops WHERE id=?`).get(loop1)).toEqual({ origin: 'NIBIRU', waiting: 0, a: 1, started_at: null });
    // the student is told once, without saying where it was seen
    const note = t.db.prepare(`SELECT title,body,action_url FROM notifications WHERE recipient_user_id='stuuser' AND type='NIBIRU_STUDY'`).all() as any[];
    expect(note).toHaveLength(1);
    expect(note[0].action_url).toBe(`/kazanim-calismasi/${encodeURIComponent(loop1)}`);
    expect(note[0].body).not.toMatch(/deneme|yazılı|föy|not/i);
    // the teacher sees the empty outcome once, as a class line; the student gets no empty study
    const gaps = (await t.request('/api/reporting/outcome-loops?status=GAPS', 'GET', undefined, 'teacher')).data.gaps;
    expect(gaps.map((g: any) => [g.class_name, g.outcome_code, g.students])).toEqual([['8/A', 'FB.8.9.2', 1]]);
    expect(t.db.prepare(`SELECT count(*) n FROM nibiru_outcome_loops WHERE outcome_id='o_fen2'`).get()).toMatchObject({ n: 0 });
    // the staff view says what opened it; the student's never does
    expect((await t.request(`/api/nibiru/coach/loops/${loop1}`, 'GET', undefined, 'stuuser')).text).not.toContain('bySource');

    // checking again changes nothing
    expect(await evaluateNibiruTriggers(t.env as any, 's1')).toBe(0);

    // a missed lesson of FB.8.9.3 (yoklamada yok): opened without waiting for a failure, in line behind the running one
    t.db.exec(`INSERT INTO attendance_period_sessions(id,institution_id,class_id,attendance_date,session_type,period_no,subject_id,status,created_by) VALUES('as1','school','c8a',date('now'),'PERIOD',2,'sub_fen','COMPLETED','teacher');
      INSERT INTO attendance_session_outcomes(session_id,outcome_id) VALUES('as1','o_fen3');
      INSERT INTO attendance_period_records(session_id,student_id,attendance_status,recorded_by) VALUES('as1','s1','ABSENT','teacher');`);
    expect(await evaluateNibiruTriggers(t.env as any, 's1')).toBe(1);
    const second = await plan();
    expect(second.active.map((l: any) => l.outcome.code)).toEqual(['FB.8.9.1']);
    expect(second.waiting.map((l: any) => [l.outcome.code, l.step])).toEqual([['FB.8.9.3', 'WAITING']]);
    const loop3 = second.waiting[0].id;
    const waiting = (await t.request(`/api/nibiru/coach/loops/${loop3}`, 'GET', undefined, 'stuuser')).data;
    expect(waiting).toMatchObject({ step: 'WAITING', running: { id: loop1, code: 'FB.8.9.1' } });
    expect((await t.request(`/api/nibiru/coach/loops/${loop3}/mini-test`, 'POST', {}, 'stuuser')).data.error.code).toBe('LOOP_WAITING');

    // the running one is passed: the next in line runs by itself
    const mt = await t.request(`/api/nibiru/coach/loops/${loop1}/mini-test`, 'POST', {}, 'stuuser');
    expect(mt.response.status, mt.text).toBe(200);
    const ids = (await t.request(`/api/nibiru/coach/mini-tests/${mt.data.testId}`, 'GET', undefined, 'stuuser')).data.questions.map((x: any) => x.id);
    await t.request(`/api/nibiru/coach/mini-tests/${mt.data.testId}/submit`, 'POST', { answers: ids.map((questionId: string) => ({ questionId, answer: 'A' })) }, 'stuuser');
    expect((await t.request(`/api/nibiru/coach/loops/${loop1}`, 'GET', undefined, 'stuuser')).data.step).toBe('PASSED');
    expect(t.db.prepare(`SELECT waiting,activated_at IS NOT NULL a FROM nibiru_outcome_loops WHERE id=?`).get(loop3)).toEqual({ waiting: 0, a: 1 });

    // not opened: one reminder after 2 days; after 7 days the teacher sees "başlamadı" with the reason
    t.db.prepare(`UPDATE nibiru_outcome_loops SET activated_at=datetime('now','-3 days') WHERE id=?`).run(loop3);
    expect(await remindNibiruStudies(t.env as any)).toBe(1);
    expect(await remindNibiruStudies(t.env as any)).toBe(0);
    expect(t.db.prepare(`SELECT title FROM notifications WHERE recipient_user_id='stuuser' AND type='NIBIRU_STUDY' ORDER BY created_at DESC,rowid DESC LIMIT 1`).get()).toMatchObject({ title: 'Nibiru seni bekliyor' });
    expect((await t.request('/api/reporting/outcome-loops?status=NOT_STARTED', 'GET', undefined, 'teacher')).data.loops).toHaveLength(0);
    t.db.prepare(`UPDATE nibiru_outcome_loops SET activated_at=datetime('now','-8 days') WHERE id=?`).run(loop3);
    const late = (await t.request('/api/reporting/outcome-loops?status=NOT_STARTED', 'GET', undefined, 'teacher')).data.loops;
    expect(late.map((l: any) => [l.id, l.outcome_code, l.origin])).toEqual([[loop3, 'FB.8.9.3', 'MISSED_LESSON']]);
    expect(late[0].trigger.missedLesson).toBeTruthy();
    // opening it counts as started
    await t.request(`/api/nibiru/coach/loops/${loop3}`, 'GET', undefined, 'stuuser');
    expect((await t.request('/api/reporting/outcome-loops?status=NOT_STARTED', 'GET', undefined, 'teacher')).data.loops).toHaveLength(0);

    // passed lately and struggling again on newer results: no second study; the teachers are told
    t.db.prepare(`UPDATE nibiru_outcome_loops SET created_at=datetime('now','-3 days') WHERE id=?`).run(loop1);
    t.db.exec(`UPDATE exams SET created_at=datetime('now')`);
    // the class keeps a ders defteri now: FB.8.9.1 was taught (the student was there)
    t.db.exec(`INSERT INTO attendance_period_sessions(id,institution_id,class_id,attendance_date,session_type,period_no,subject_id,status,created_by) VALUES('as2','school','c8a',date('now','-20 days'),'PERIOD',1,'sub_fen','COMPLETED','teacher');
      INSERT INTO attendance_session_outcomes(session_id,outcome_id) VALUES('as2','o_fen1');
      INSERT INTO attendance_period_records(session_id,student_id,attendance_status,recorded_by) VALUES('as2','s1','PRESENT','teacher');`);
    expect(await evaluateNibiruTriggers(t.env as any, 's1')).toBe(0);
    const repeat = t.db.prepare(`SELECT status,teacher_reason,origin FROM nibiru_outcome_loops WHERE outcome_id='o_fen1' ORDER BY created_at DESC LIMIT 1`).get();
    expect(repeat).toEqual({ status: 'TEACHER_REVIEW', teacher_reason: 'REPEAT_STRUGGLE', origin: 'NIBIRU' });
    const queue = (await t.request('/api/reporting/outcome-loops', 'GET', undefined, 'teacher')).data.loops;
    expect(queue.find((r: any) => r.teacher_reason === 'REPEAT_STRUGGLE')).toMatchObject({ outcome_code: 'FB.8.9.1', trigger: { bySource: { EXAM: { questions: 2, correct: 0 } } } });
  } finally { t.db.close(); }
}, 90000);

it('the scheduled job finds students with newly published results; outcomes not yet taught in a ders defteri class wait', async () => {
  const t = await setup();
  try {
    t.db.exec(`INSERT INTO nibiru_trigger_watermark(id,since) VALUES(1,datetime('now','-1 day'))`);
    // the class keeps a ders defteri for fen, but FB.8.9.1 has not been taught yet: no study for it
    t.db.exec(`INSERT INTO attendance_period_sessions(id,institution_id,class_id,attendance_date,session_type,period_no,subject_id,status,created_by) VALUES('as0','school','c8a',date('now','-40 days'),'PERIOD',1,'sub_fen','COMPLETED','teacher');
      INSERT INTO attendance_session_outcomes(session_id,outcome_id) VALUES('as0','o_fen3');`);
    const r = await runNibiruTriggers(t.env as any);
    expect(r.changed).toBeGreaterThanOrEqual(1);
    expect(r.checked).toBeGreaterThanOrEqual(1);
    expect(t.db.prepare(`SELECT count(*) n FROM nibiru_outcome_loops WHERE outcome_id='o_fen1'`).get()).toMatchObject({ n: 0 });
    expect(t.db.prepare(`SELECT checked_at IS NOT NULL c,due_at FROM nibiru_trigger_state WHERE student_id='s1'`).get()).toEqual({ c: 1, due_at: null });
    // taught now: the next check opens it
    t.db.exec(`INSERT INTO attendance_session_outcomes(session_id,outcome_id) VALUES('as0','o_fen1')`);
    expect(await evaluateNibiruTriggers(t.env as any, 's1')).toBe(1);
  } finally { t.db.close(); }
}, 90000);
