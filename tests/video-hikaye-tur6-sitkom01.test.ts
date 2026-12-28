import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** 6-A'da Bir Gün 1 (sahip, 28 Ara 2026: "evet bu olmuş ... bunu sisteme ekle"). Sitkom: tam 2 soru. */
it('6. sınıf sitkom 1 is whole and tied to T.D.6.1', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur6-sitkom01-yanlis-yayin.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'T.D.6.1', gradeLevel: 6, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength(2);
  for (const c of cues) { expect(c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); expect(c.rewindTo).toBeLessThan(c.at); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/tur6-01/${f}`, import.meta.url))).toBe(true);
});
