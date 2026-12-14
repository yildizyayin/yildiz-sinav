import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { gradeCue, publicGraph, validateGraph } from '../worker/lib/video-stories';
// @ts-expect-error plain ES module script
import { storySql } from '../scripts/video-stories-sql.mjs';

/**
 * İlk matematik hikâyeleri (owner, 14 Dec 2026: "bunu bir kalıp haline getirmeyelim … çeşitlilik önemli";
 * "ela devam edebilir spikerliğe görseller sıradan ve kötü olmasın"; approval: "çok güzel beğendim").
 * MAT.5.1.1 in two styles — canlı yayın and maç anlatımı — so the style report can compare them on one outcome.
 */
const load = (f: string) => JSON.parse(readFileSync(new URL(`../data/video-stories/${f}.json`, import.meta.url), 'utf8'));
const A = load('mat511-rekor-sayaci'), B = load('mat511-dev-final');
const cue = (s: any, id: string) => Object.values<any>(s.graph.scenes).flatMap((x: any) => x.cues).find((c: any) => c.id === id);

it('both episodes serve MAT.5.1.1, each in its own style, owner-approved and whole', () => {
  for (const [s, style] of [[A, 'CANLI_YAYIN'], [B, 'MAC_ANLATIMI']] as const) {
    expect(s).toMatchObject({ outcomeCode: 'MAT.5.1.1', gradeLevel: 5, rights: 'OWNED', tarz: style, onay: { durum: 'APPROVED', tarih: '2026-12-14' } });
    expect(validateGraph(s.graph)).toEqual([]);
    expect(storySql(s)[0]).toContain(`'${style}'`);
    for (const sc of Object.values<any>(s.graph.scenes)) for (const m of [sc.media, sc.poster, sc.decision?.voice, ...sc.cues.flatMap((c: any) => [c.voice, c.explainVoice])].filter(Boolean))
      expect(existsSync(new URL(`../public${m}`, import.meta.url)), m).toBe(true);
    const pub = JSON.stringify(publicGraph(s.graph));
    for (const secret of ['"answer"', '"correct"', '"explain"', 'MISCONCEPTION']) expect(pub).not.toContain(secret);
  }
});

it('the konu özü is asked in both: bölük, reading, zeros, milyar', () => {
  expect(gradeCue(cue(A, 'c1'), { answer: 'A' })).toBe(true);
  expect(gradeCue(cue(A, 'c3'), { value: '15 300 000' })).toBe(true);
  expect(gradeCue(cue(A, 'c3'), { value: '153 000' })).toBe(false);
  expect(gradeCue(cue(A, 'c4'), { blanks: { b1: 'bin' } })).toBe(true);
  expect(gradeCue(cue(B, 'c4'), { value: '7.000.000.000' })).toBe(true);
  expect(gradeCue(cue(B, 'c3'), { order: ['k1', 'k2', 'k3', 'k4'] })).toBe(true);
  expect(gradeCue(cue(B, 'c3'), { order: ['k2', 'k1', 'k3', 'k4'] })).toBe(false);
  for (const s of [A, B]) expect(Object.values<any>(s.graph.scenes).some((x: any) => x.decision?.options.some((o: any) => o.fit === 'MISCONCEPTION'))).toBe(true);
});
