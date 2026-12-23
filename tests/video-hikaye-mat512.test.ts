import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** Şampiyonluk Yolu 3. bölüm (owner, 17 Dec 2026: "bu istediğim"): MAT.5.1.2, four operations with natural numbers. */
it('is whole, tied to MAT.5.1.2, and its questions have the right keys', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat512-deplasman-butcesi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.1.2', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const [c1, c2] = s.graph.scenes.s1.cues;
  const total = 22 * 185 + 3250;
  expect(c1.public.options.find((o: { key: string }) => o.key === c1.answer.correct).text).toBe(`${total.toLocaleString('tr-TR')} TL`);
  expect(c2.answer.numeric.value).toBe(Math.floor((10000 - total) / 450));
  expect(c1.at).toBeLessThan(c2.at);
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat512/${f}`, import.meta.url))).toBe(true);
});
