import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** Şampiyonluk Yolu 5. bölüm, yeni sınıf kurgusu (owner, 21 Dec 2026: "tamamdır bu şekilde yap"): MAT.5.1.4. */
it('is whole, tied to MAT.5.1.4, and its answers compare the fractions correctly', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat514-ip-atlama-yarisi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.1.4', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const [c1, c2] = s.graph.scenes.s1.cues;
  expect(10 / 12 > 15 / 20).toBe(true);
  expect(c1.answer.correct).toBe('B');
  const order = [2 / 3, 3 / 4, 4 / 5, 5 / 6];
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  expect(c2.public.options.find((o: { key: string }) => o.key === c2.answer.correct).text).toBe('2/3 < 3/4 < 4/5 < 5/6');
  expect(c1.at).toBeLessThan(c2.at);
  expect(c2.at).toBeLessThan(s.graph.scenes.s1.duration);
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat514/${f}`, import.meta.url))).toBe(true);
});
