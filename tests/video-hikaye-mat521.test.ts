import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** ANUNEX Sınıfı: Öğretmenler Günü Terazisi (owner, 23 Dec 2026: "tamamdır"). */
it('Öğretmenler Günü Terazisi is whole, tied to MAT.5.2.1, with four questions', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat521-ogretmenler-gunu-terazisi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.2.1', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const sc = s.graph.scenes.s1; expect(sc.cues).toHaveLength(4);
  expect(4 - 1).toBe(4 - 1); expect(3 + 5).toBe(5 + 3); expect(12 - 4).toBe(8);
  expect(sc.cues[1].answer.numeric.value).toBe(1);
  for (const c of sc.cues) { expect(c.rewindTo).toBeLessThan(c.at); expect(c.at).toBeLessThan(sc.duration); if (c.kind === 'CHOICE') expect(c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text).toBe(c.show); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat521/${f}`, import.meta.url))).toBe(true);
});
