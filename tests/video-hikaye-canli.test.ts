import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { validateGraph } from '../worker/lib/video-stories';
// @ts-expect-error plain ES module script
import { storyFiles, storySql } from '../scripts/video-stories-sql.mjs';

/**
 * Videolu Hikâye → canlı (owner, 7 Dec 2026: "video hikayeleri bitirmem gerekiyor … sen direkt canlıya al onay
 * beklemeden"). The deploy writes every story with the owner's recorded approval, ties it to its 2027-2028 outcome,
 * never doubles it, and never undoes an editor's later decision. Synthetic data only.
 */
const ROOT = new URL('../data/video-stories/', import.meta.url).pathname;

it('every story the deploy loads is whole, ours and approved by the owner', () => {
  const files = storyFiles(ROOT);
  expect(files.map((f: string) => f.split('/').pop())).toEqual(expect.arrayContaining(['fb511-gunes.json', 'fb512-ay.json']));
  expect(files.some((f: string) => f.endsWith('-voice.json'))).toBe(false);
  for (const f of files) {
    const s = JSON.parse(readFileSync(f, 'utf8'));
    expect(validateGraph(s.graph), f).toEqual([]);
    expect(s.rights, f).toBe('OWNED');
    expect(s.onay?.durum, f).toBe('APPROVED');
  }
});

it('writes the story approved, links its outcome, never doubles it and keeps a later editor decision', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_fen5','FEN_SENTETIK','Fen (sentetik)','SCIENCE');
      INSERT INTO curriculum_versions(id,academic_year,grade_level,program_version,verified,program_code,authority) VALUES('cv28f','2027-2028',5,'MAARIF-2027',1,'SCHOOL','MEB');
      INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES('o_ay','cv28f','sub_fen5',5,'FB.5.1.2','Ay','Ay’ın özellikleri',1,1);
      UPDATE users SET email='admin@example.invalid' WHERE id='admin';`);
    const story = JSON.parse(readFileSync(`${ROOT}fb512-ay.json`, 'utf8'));
    const run = (s: any) => { for (const x of storySql(s)) t.db.prepare(x).run(); };
    run(story);
    expect(t.db.prepare(`SELECT id,outcome_id o,grade_level g,status s,approved_by a FROM video_stories`).all()).toEqual([{ id: story.id, o: 'o_ay', g: 5, s: 'APPROVED', a: 'admin' }]);
    expect(t.db.prepare(`SELECT outcome_id o,academic_year y,status s FROM video_story_outcomes`).all()).toEqual([{ o: 'o_ay', y: '2027-2028', s: 'CONFIRMED' }]);
    const g = JSON.parse((t.db.prepare(`SELECT graph_json j FROM video_stories`).get() as any).j);
    expect(g.note).toBe(story.note);
    expect(g.scenes.s1.media).toBe('/video-hikaye/fb512/s1.mp4');
    // the editor retires it; the next deploy brings the new graph but not the old state back
    t.db.exec(`UPDATE video_stories SET status='RETIRED'`);
    run({ ...story, title: 'Yeni başlık' });
    expect(t.db.prepare(`SELECT count(*) n,status s,title ti FROM video_stories`).get()).toEqual({ n: 1, s: 'RETIRED', ti: 'Yeni başlık' });
    expect(t.db.prepare(`SELECT count(*) n FROM video_story_outcomes`).get()).toEqual({ n: 1 });
    // without the owner's approval a story waits for the editor; one whose outcome is missing is not written
    run({ ...story, id: 'vstory_bekleyen', onay: undefined });
    expect(t.db.prepare(`SELECT status s,approved_by a FROM video_stories WHERE id='vstory_bekleyen'`).get()).toEqual({ s: 'REVIEW', a: null });
    run({ ...story, id: 'vstory_yok', outcomeCode: 'YOK.5.9' });
    expect(t.db.prepare(`SELECT count(*) n FROM video_stories WHERE id='vstory_yok'`).get()).toEqual({ n: 0 });
    expect(() => storySql({ ...story, rights: 'UNKNOWN' })).toThrow(/hakkı/);
  } finally { t.db.close(); }
}, 60000);
