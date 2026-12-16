import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { boardView, close, join, newRace, next, answer, playerView, steps } from '../worker/lib/class-race-engine';
import { evaluatedExam } from './helpers/exam-flow';

/** Sınıf oyunları (owner, 16 Dec 2026): Kazanım Kulesi, Hazine Haritası, Hızlı Eşleştir on the class race engine. Synthetic data only. */
const q = (id: string, correct = 'A') => ({ id, stem: `Soru ${id}`, options: [{ key: 'A', text: '1' }, { key: 'B', text: '2' }], assets: [], correct });

it('every game keeps the team rule: the board gets only per-question class rates, never names', () => {
  const s = newRace({ id: 'r', code: '1234', mode: 'TREASURE', className: '5/A', outcome: { id: 'o', code: 'X', title: 'T' }, seconds: 12, questions: [q('a'), q('b', 'B')], roster: { s1: 'Ali Y.', s2: 'Ece K.' } });
  join(s, 's1', 0); join(s, 's2', 0); next(s, 100);
  answer(s, 's1', 0, 'A', 200); answer(s, 's2', 0, 'B', 200);
  expect(boardView(s, 300).steps).toEqual([]);           // the open question is not counted yet
  close(s);
  expect(steps(s)).toEqual([50]);
  const b = boardView(s, 400);
  expect(b).toMatchObject({ mode: 'TREASURE', steps: [50] });
  for (const name of ['Ali Y.', 'Ece K.', 's1', 's2']) expect(JSON.stringify(b)).not.toContain(name);
  expect(playerView(s, 's1', 400).mode).toBe('TREASURE');
  expect(boardView(newRace({ id: 'r2', code: '1', className: 'x', outcome: { id: 'o', code: null, title: 't' }, seconds: 20, questions: [q('a')], roster: {} }), 0).mode).toBe('SPACE');
});

it('the teacher picks the game; an unknown game falls back to the space race; the phone learns the game when joining', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE'`);
    const o = t.db.prepare(`SELECT o.id,o.subject_id,cv.academic_year y FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.code='M.8.1.1'`).get() as any;
    t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
      UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT');`);
    t.db.prepare(`INSERT OR IGNORE INTO learning_nodes(id,academic_year,node_type,subject_id,grade_level,code,title) VALUES(?,?,'OUTCOME',?,8,'M.8.1.1','Sentetik')`).run(`ln_${o.id}`, o.y, o.subject_id);
    const ins = t.db.prepare(`INSERT INTO question_bank(id,owner_type,academic_year,grade_level,subject_id,question_type,stem_text,options_json,correct_answer,option_count,copyright_status,review_status) VALUES(?,'PLATFORM',?,8,?,'MULTIPLE_CHOICE',?,'["1","2","3","4"]','A',4,'OWNED','APPROVED')`);
    for (let i = 1; i <= 4; i++) { ins.run(`gq${i}`, o.y, o.subject_id, `Sentetik oyun sorusu ${i}`); t.db.prepare('INSERT INTO question_learning_links(question_id,node_id) VALUES(?,?)').run(`gq${i}`, `ln_${o.id}`); }
    const calls: any[] = [];
    (t.env as any).RACE_ROOMS = { idFromName: (n: string) => n, get: () => ({ fetch: async (url: string, init: any = {}) => { calls.push({ url, init }); return new Response('ok'); } }) };
    const tower = await t.request('/api/class-race', 'POST', { classId: 'c8a', outcomeId: o.id, mode: 'TOWER' }, 'teacher');
    expect(tower.response.status, tower.text).toBe(201);
    expect(tower.data.race.mode).toBe('TOWER');
    expect(JSON.parse(calls[0].init.body).mode).toBe('TOWER');
    expect(t.db.prepare('SELECT game_mode m FROM class_races WHERE id=?').get(tower.data.race.id)).toEqual({ m: 'TOWER' });
    expect((await t.request(`/api/class-race/join?code=${tower.data.race.code}`, 'GET', undefined, 'stuuser')).data.race.mode).toBe('TOWER');
    const odd = await t.request('/api/class-race', 'POST', { classId: 'c8a', outcomeId: o.id, mode: 'FOOTBALL' }, 'teacher');
    expect(odd.data.race.mode).toBe('SPACE');
    const quick = await t.request('/api/class-race', 'POST', { classId: 'c8a', outcomeId: o.id, mode: 'MATCH' }, 'teacher');
    expect(quick.data.race.seconds).toBe(12);
  } finally { t.db.close(); }
});

it('the board offers all four games', () => {
  const src = readFileSync(new URL('../src/components/race/ClassGames.tsx', import.meta.url), 'utf8');
  for (const k of ['SPACE:', 'TOWER:', 'TREASURE:', 'MATCH:', 'Kazanım Kulesi', 'Hazine Haritası', 'Hızlı Eşleştir']) expect(src).toContain(k);
});
