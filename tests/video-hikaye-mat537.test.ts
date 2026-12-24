import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** ANUNEX Sınıfı: Pergelle Üçgen (owner, 24 Dec 2026: "devam edelim. kalanları yapalım"). */
it('Pergelle Üçgen is whole, tied to MAT.5.3.7, and has at least 4 questions inside the video', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat537-pergelle-ucgen.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.3.7', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues.length).toBeGreaterThanOrEqual(4);
  const byId = Object.fromEntries(cues.map((c: any) => [c.id, c]));
  expect(byId.c1.answer.correct).toBe('B');
  expect(byId.c2.answer.correct).toBe('A');
  expect(byId.c3.answer.correct).toBe('B');
  expect(byId.c4.answer.numeric.value).toBe(10);
  for (const c of cues) { expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); expect(c.rewindTo).toBeLessThan(c.at); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat537/${f}`, import.meta.url))).toBe(true);
});
