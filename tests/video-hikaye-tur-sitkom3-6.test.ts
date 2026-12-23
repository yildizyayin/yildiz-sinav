import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** 5-A'da Bir Gün 3–6 (owner, 21 Dec 2026: "EVET BUNLARI KAZANIMLARA EKLEYEBİLİRSİN SEVDİM."). */
it('sitkom 3 is whole and tied to T.D.5.11', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur5-sitkom3-kutuphanede-kayip-kitap.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'T.D.5.11', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength(2);
  for (const c of cues) { expect(c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/tur-sitkom3/${f}`, import.meta.url))).toBe(true);
});
it('sitkom 4 is whole and tied to T.D.5.7', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur5-sitkom4-kantin-reklami.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'T.D.5.7', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength(2);
  for (const c of cues) { expect(c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/tur-sitkom4/${f}`, import.meta.url))).toBe(true);
});
it('sitkom 5 is whole and tied to T.D.5.19', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur5-sitkom5-babaanneye-sesli-mesaj.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'T.D.5.19', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength(2);
  for (const c of cues) { expect(c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/tur-sitkom5/${f}`, import.meta.url))).toBe(true);
});
it('sitkom 6 is whole and tied to T.D.5.16', () => {
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur5-sitkom6-nasreddin-hoca-gosterisi.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({ outcomeCode: 'T.D.5.16', gradeLevel: 5, rights: 'OWNED', onay: { durum: 'APPROVED' } });
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength(2);
  for (const c of cues) { expect(c.public.options.find((o: { key: string }) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); }
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/tur-sitkom6/${f}`, import.meta.url))).toBe(true);
});
