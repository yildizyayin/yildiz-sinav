import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** Şampiyonluk Yolu: Korner Açısı (owner, 24 Dec 2026: "devam edelim. kalanları yapalım"). */
it('Korner Açısı is whole, tied to MAT.5.3.3, and has at least 4 questions inside the video', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat533-korner-acisi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.3.3', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues.length).toBeGreaterThanOrEqual(4);
  const byId = Object.fromEntries(cues.map((c: any) => [c.id, c]));
  expect(byId.c1.answer.correct).toBe('B');
  expect(byId.c2.answer.correct).toBe('C');
  expect(byId.c3.answer.numeric.value).toBe(90);
  expect(byId.c4.answer.numeric.value).toBe(40);
  expect(byId.c5.answer.correct).toBe('A');
  expect(byId.c6.answer.correct).toBe('B');
  for (const c of cues) { expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); expect(c.rewindTo).toBeLessThan(c.at); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat533/${f}`, import.meta.url))).toBe(true);
});
