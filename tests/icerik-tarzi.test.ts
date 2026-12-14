import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { STYLE_LABELS, verdictAfter } from '../worker/lib/content-styles';
// @ts-expect-error plain ES module script
import { STYLES } from '../scripts/content-styles.mjs';
// @ts-expect-error plain ES module script
import { storySql } from '../scripts/video-stories-sql.mjs';
// @ts-expect-error plain ES module script
import { bookSql } from '../scripts/live-books-sql.mjs';

/**
 * İçerik tarzı (owner, 14 Dec 2026: "bunu bir kalıp haline getirmeyelim … çeşitlilik önemli … ilerde raporlardan
 * şunu elde edebiliriz öğrenciler izledikleri videoların en çok hangisinde gerçek kazanıma ulaşmış bulabiliriz").
 * Every story and book carries its style; the platform editor sees, per style, whether students who finished it
 * reached the outcome afterwards on other questions. Counts only, no names. Synthetic data only.
 */
const DAY = 86400000;
const iso = (t: number) => new Date(t).toISOString().replace('T', ' ').slice(0, 19);

it('the deploy writes each style; unknown styles are refused; labs and books get their own', () => {
  expect([...STYLES].sort()).toEqual(Object.keys(STYLE_LABELS).sort());
  const story = JSON.parse(readFileSync(new URL('../data/video-stories/fb512-ay.json', import.meta.url), 'utf8'));
  expect(storySql(story)[0]).toContain("'SINIF_MACERASI'");
  expect(storySql({ ...story, tarz: 'CANLI_YAYIN' })[0]).toContain("'CANLI_YAYIN'");
  expect(storySql(story)[0]).toContain('style=excluded.style');
  expect(() => storySql({ ...story, tarz: 'BAHIS' })).toThrow(/tarz/);
  const lab = JSON.parse(readFileSync(new URL('../data/canli-kitap/lab-fb733-kalp.json', import.meta.url), 'utf8'));
  expect(bookSql(lab)).toContain("'KESIF_LAB'");
  const plain = JSON.parse(readFileSync(new URL('../data/canli-kitap/fb646-kirmizi-elma.json', import.meta.url), 'utf8'));
  expect(bookSql(plain)).toContain("'CANLI_KITAP'");
});

it('judges by other questions in the 30 days after finishing, never by the piece’s own questions', () => {
  const now = Date.parse('2027-03-01T12:00:00Z'), fin = now - 40 * DAY;
  const qb = (n: number, right: number, at = fin + DAY) => Array.from({ length: n }, (_, i) => ({ outcome_id: 'o1', question_key: `QB:q${i}`, source: 'QUESTION_BANK' as const, result: i < right ? 1 : 0, at: iso(at) }));
  const own = Array.from({ length: 10 }, (_, i) => ({ outcome_id: 'o1', question_key: `GC:vstory:x:c${i}`, source: 'GAME' as const, result: 1, at: iso(fin + 1000) }));
  expect(verdictAfter(qb(8, 7), 'o1', fin, now)).toBe('REACHED');
  expect(verdictAfter(qb(8, 6), 'o1', fin, now)).toBe('NOT_YET');
  expect(verdictAfter(own, 'o1', fin, now)).toBe('NO_DATA');
  // before finishing, after the window, or another outcome: not counted
  expect(verdictAfter(qb(10, 10, fin - DAY), 'o1', fin, now)).toBe('NO_DATA');
  expect(verdictAfter(qb(10, 10, fin + 31 * DAY), 'o1', fin, now)).toBe('NO_DATA');
  expect(verdictAfter(qb(10, 10), 'o2', fin, now)).toBe('NO_DATA');
  // a finish whose 30 days are still running is being measured, unless it is already reached
  const recent = now - 5 * DAY;
  expect(verdictAfter(qb(3, 3, recent + DAY), 'o1', recent, now)).toBe('MEASURING');
  expect(verdictAfter(qb(8, 8, recent + DAY), 'o1', recent, now)).toBe('REACHED');
});

it('the editor compares styles on the same outcome; teachers and students cannot open the report', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE'`);
    const o = t.db.prepare(`SELECT id,subject_id s FROM outcomes WHERE code='M.8.1.1'`).get() as any;
    const graph = readFileSync(new URL('../data/video-stories/fb511-gunes.json', import.meta.url), 'utf8');
    const g = JSON.stringify(JSON.parse(graph).graph);
    const add = t.db.prepare(`INSERT INTO video_stories(id,outcome_id,grade_level,title,graph_json,rights,status,style) VALUES(?,?,8,?,?,'OWNED','APPROVED',?)`);
    add.run('vs_live', o.id, 'Rekor Sayacı', g, 'CANLI_YAYIN');
    add.run('vs_mac', o.id, 'Dev Final', g, 'MAC_ANLATIMI');
    const fin = Date.now() - 45 * DAY;
    const run = t.db.prepare(`INSERT INTO video_story_runs(id,story_id,user_id,student_id,institution_id,status,started_at,finished_at) VALUES(?,?,'stuuser','s1','school',?,?,?)`);
    run.run('r1', 'vs_live', 'FINISHED', iso(fin - 600000), iso(fin));
    run.run('r2', 'vs_live', 'FINISHED', iso(fin + DAY), iso(fin + DAY)); // a second viewing is not judged twice
    run.run('r3', 'vs_mac', 'PLAYING', iso(fin), null);
    t.db.exec(`INSERT OR IGNORE INTO learning_nodes(id,academic_year,node_type,subject_id,grade_level,code,title) VALUES('ln_${o.id}','2026-2027','OUTCOME','${o.s}',8,'M.8.1.1','Sentetik')`);
    for (let i = 0; i < 8; i++) {
      t.db.prepare(`INSERT INTO question_bank(id,grade_level,subject_id,stem_text,options_json,correct_answer) VALUES(?,8,?,'Soru?','[]','A')`).run(`tq${i}`, o.s);
      t.db.prepare(`INSERT INTO question_learning_links(question_id,node_id) VALUES(?,?)`).run(`tq${i}`, `ln_${o.id}`);
      t.db.prepare(`INSERT INTO question_practice_attempts(id,student_id,question_id,selected_answer,is_correct,created_at) VALUES(?,?,?,?,?,?)`).run(`pa${i}`, 's1', `tq${i}`, 'A', i < 7 ? 1 : 0, iso(fin + 2 * DAY + i * 1000));
    }
    const r = await t.request('/api/video-stories/tarz-raporu', 'GET', undefined, 'admin');
    expect(r.response.status, r.text).toBe(200);
    const live = r.data.report.styles.find((s: any) => s.style === 'CANLI_YAYIN');
    expect(live).toMatchObject({ label: 'Canlı yayın', pieces: 1, startedStudents: 1, finishedStudents: 1, finishRate: 100, reached: 1, notYet: 0, reachedRate: 100 });
    const mac = r.data.report.styles.find((s: any) => s.style === 'MAC_ANLATIMI');
    expect(mac).toMatchObject({ startedStudents: 1, finishedStudents: 0, finishRate: 0, reached: 0, reachedRate: null });
    expect(r.data.report.sameOutcome).toEqual([]); // only one style was finished on this outcome so far
    expect(JSON.stringify(r.data)).not.toMatch(/Ali|s1|stuuser/);
    // a finish in the other style on the same outcome, too recent to judge: shown side by side as being measured
    t.db.prepare(`UPDATE video_story_runs SET status='FINISHED',finished_at=? WHERE id='r3'`).run(iso(Date.now() - DAY));
    const both = await t.request('/api/video-stories/tarz-raporu?grade=8', 'GET', undefined, 'admin');
    expect(both.data.report.sameOutcome).toHaveLength(1);
    expect(both.data.report.sameOutcome[0].styles.find((s: any) => s.style === 'MAC_ANLATIMI')).toMatchObject({ measuring: 1, reachedRate: null });
    expect((await t.request('/api/video-stories/tarz-raporu?grade=5', 'GET', undefined, 'admin')).data.report.styles).toEqual([]);
    for (const who of ['teacher', 'stuuser', 'parent']) expect((await t.request('/api/video-stories/tarz-raporu', 'GET', undefined, who)).response.status).toBe(403);
    // every story card says its style
    const list = await t.request('/api/video-stories', 'GET', undefined, 'admin');
    expect(list.data.stories.find((s: any) => s.id === 'vs_mac')).toMatchObject({ style: 'MAC_ANLATIMI', styleLabel: 'Maç anlatımı' });
  } finally { t.db.close(); }
}, 60000);
