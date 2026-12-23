import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** ANUNEX Sınıfı: Yerli Malı Haftası (owner, 23 Dec 2026: "tamamdır bu olur"). */
it('Yerli Malı Haftası is whole, tied to MAT.5.2.3, and its answers follow the patterns', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat523-yerli-mali-haftasi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.2.3', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const rule = ['Kayısı', 'Fındık', 'Fındık'], motifs = ['Üçgen', 'Kare', 'Kare'];
  const [c1, c2, c3, c4] = s.graph.scenes.s1.cues; const ans = (c: any) => c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text;
  expect(ans(c1)).toBe(rule[(10 - 1) % 3]); expect(c2.answer.numeric.value).toBe(6 * 3); expect(ans(c3)).toBe(rule[(5 - 1) % 3]); expect(ans(c4)).toBe(motifs[(8 - 1) % 3]);
  for (const c of s.graph.scenes.s1.cues) expect(c.at).toBeLessThan(s.graph.scenes.s1.duration);
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat523/${f}`, import.meta.url))).toBe(true);
});
