import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** Şampiyonluk Yolu: Yeni Antrenman Sahası (owner, 24 Dec 2026: "bu 7 videoyu planla ve hazırla hepsini birden yap"). */
it('Yeni Antrenman Sahası is whole, tied to MAT.5.4.4, and has at least 4 questions inside the video', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/mat544-yeni-antrenman-sahasi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'MAT.5.4.4', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues.length).toBeGreaterThanOrEqual(4);
  const byId = Object.fromEntries(cues.map((c: any) => [c.id, c]));
  expect(byId.c1.answer.numeric.value).toBe(120);
  expect(byId.c2.answer.numeric.value).toBe(360);
  expect(byId.c3.answer.numeric.value).toBe(800);
  expect(byId.c4.answer.numeric.value).toBe(200);
  for (const c of cues) { expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); expect(c.rewindTo).toBeLessThan(c.at); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/mat544/${f}`, import.meta.url))).toBe(true);
});
