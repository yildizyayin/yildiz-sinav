import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** Defterdeki Kovalamaca (owner, 17 Dec 2026: "kazanıma ekle bence"): MAT.9.3.1, triangle inequality. */
it('is whole, tied to MAT.9.3.1, and its questions have the right keys', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat931-defterdeki-kovalamaca.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.9.3.1', gradeLevel: 9, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const [c1, c2] = s.graph.scenes.s1.cues;
  expect(3 + 5 > 9).toBe(c1.answer.correct === 'A');                       // 3, 5, 9: no triangle
  expect(c2.answer.numeric.value).toBe(Math.max(...[...Array(20).keys()].filter((c) => c > 7 - 4 && c < 7 + 4)));
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/dk931/${f}`, import.meta.url))).toBe(true);
});
