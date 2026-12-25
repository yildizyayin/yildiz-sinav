import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** 5-A'da Bir Gün 14 (sahip, 25 Ara 2026: "türkçeleride bitirelim"). */
it('sitkom 14 is whole and tied to T.D.5.12', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur5-sitkom14-arilar-nasil-haberlesir.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'T.D.5.12', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength(2);
  for (const c of cues) { expect(c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/tur-sitkom14/${f}`, import.meta.url))).toBe(true);
});
