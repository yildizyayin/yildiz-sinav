import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** ANUNEX Sınıfı · Fener Alayı (owner, 21 Dec 2026): MAT.5.1.3, the same fraction in four representations. */
it('is whole, tied to MAT.5.1.3, and its keys are the equivalent fractions', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat513-fener-alayi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.1.3', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const [c1, c2] = s.graph.scenes.s1.cues;
  expect(9 / 24).toBe(3 / 8);
  expect(c1.public.options.find((o: { key: string }) => o.key === c1.answer.correct).text).toBe('3/8');
  expect(6 / 8).toBe(3 / 4);
  expect(c2.public.options.find((o: { key: string }) => o.key === c2.answer.correct).text).toContain('6/8');
  expect(c1.at).toBeLessThan(c2.at);
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat513/${f}`, import.meta.url))).toBe(true);
});
