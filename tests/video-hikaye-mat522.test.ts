import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** Şampiyonluk Yolu: Kızlar Takımı Maçı (owner, 23 Dec 2026: "tamamdır bu güzel olmuş"). */
it('Kızlar Takımı Maçı is whole, tied to MAT.5.2.2, and its answers follow the order of operations', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat522-kizlar-takimi-maci.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.2.2', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const [c1, c2, c3, c4] = s.graph.scenes.s1.cues;
  expect(c1.public.options.find((o: { key: string }) => o.key === c1.answer.correct).text).toBe(String(3 + 2 * 4));
  expect(c2.answer.numeric.value).toBe((3 + 2) * 4); expect(c3.answer.numeric.value).toBe(12 - 6 / 2); expect(c4.answer.numeric.value).toBe(0 + 2 * 1);
  for (const c of s.graph.scenes.s1.cues) expect(c.at).toBeLessThan(s.graph.scenes.s1.duration);
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat522/${f}`, import.meta.url))).toBe(true);
});
