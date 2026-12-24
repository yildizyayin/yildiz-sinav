import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** ANUNEX Sınıfı: Robot Yarışması (owner, 24 Dec 2026: "kalan işleri sırayla yap"). */
it('Robot Yarışması is whole, tied to MAT.5.2.4, and its answers follow the algorithms', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat524-robot-yarismasi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.2.4', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const [c1, , c3, c4] = s.graph.scenes.s1.cues;
  expect(c1.answer.numeric.value).toBe(7 * 2 + 5); expect(c3.answer.numeric.value).toBe(18 / 3); expect(c4.answer.numeric.value * 3 - 4).toBe(23);
  for (const c of s.graph.scenes.s1.cues) expect(c.at).toBeLessThan(s.graph.scenes.s1.duration);
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat524/${f}`, import.meta.url))).toBe(true);
});
