import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** 5-A'da Bir Gün, Türkçe sitkomu 1. bölüm (owner, 21 Dec 2026: "evet güzel olmuş"): T.D.5.17 söz varlığı (deyimler). */
it('is whole, tied to T.D.5.17, and asks about idioms', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur5-sitkom1-deyim-kazasi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'T.D.5.17', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const [c1, c2] = s.graph.scenes.s1.cues;
  expect(c1.public.options.find((o: { key: string }) => o.key === c1.answer.correct).text).toBe('Çok sevinmek');
  expect(c2.public.options.find((o: { key: string }) => o.key === c2.answer.correct).text).toContain('kulağıma küpe');
  expect(c2.at).toBeLessThan(s.graph.scenes.s1.duration);
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/tur-sitkom1/${f}`, import.meta.url))).toBe(true);
});
