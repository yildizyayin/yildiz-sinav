import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** 6-A’da Bir Gün 4: Karışık Anons (sahip, 31 Ara 2026: "tamamdır sen bunlarıda ekle"). */
it('tur6-sitkom04-karisik-anons is whole, tied to T.D.6.5, and has 2 questions inside the video', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur6-sitkom04-karisik-anons.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'T.D.6.5', gradeLevel: 6, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength(2);
  const byId = Object.fromEntries(cues.map((c: { id: string }) => [c.id, c]));
  expect(byId.c1.answer.correct).toBe("B");
  expect(byId.c2.answer.correct).toBe("B");
  for (const c of cues) { expect(c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); expect(c.rewindTo).toBeLessThan(c.at); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/tur6-04/${f}`, import.meta.url))).toBe(true);
});
