import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { gradeCue, publicGraph, validateGraph } from '../worker/lib/video-stories';

/**
 * Videolu Hikâye — Fen 5: kütle ve ağırlık, sürtünme, bitki ve hayvan hücresi, hücreden organizmaya (owner, 7 Dec 2026).
 * Each story is whole, its answers stay on the server, every question grades as taught, and every file it names is present.
 */
const load = (f: string) => JSON.parse(readFileSync(new URL(`../data/video-stories/${f}.json`, import.meta.url), 'utf8'));
const cueOf = (s: any) => (id: string) => Object.values(s.graph.scenes).flatMap((x: any) => x.cues).find((c: any) => c.id === id);
const STORIES: [string, string, Record<string, [any, any]>][] = [
  ['fb523-kutle-agirlik', 'FB.5.2.3', { c1: [{ answer: 'B' }, { answer: 'A' }], c2: [{ value: '100' }, { value: '600' }], c3: [{ blanks: { b1: 'dinamometre' } }, { blanks: { b1: 'terazi' } }], c4: [{ word: 'kütle' }, { word: 'KÜLTE' }] }],
  ['fb524-surtunme', 'FB.5.2.4', { c1: [{ order: ['w1', 'w2', 'w3', 'w4'] }, { order: ['w4', 'w3', 'w2', 'w1'] }], c2: [{ value: '4' }, { value: '90' }], c3: [{ blanks: { b1: 'direnci' } }, { blanks: { b1: 'akıntısı' } }], c4: [{ answer: 'B' }, { answer: 'A' }] }],
  ['fb531-hucre', 'FB.5.3.1', { c1: [{ answer: 'C' }, { answer: 'A' }], c2: [{ word: 'çekirdek' }, { word: 'ÇEKİRKED' }], c3: [{ blanks: { b1: 'duvarı' } }, { blanks: { b1: 'zarı' } }], c4: [{ order: ['w1', 'w2', 'w3', 'w4'] }, { order: ['w2', 'w1', 'w3', 'w4'] }] }],
  ['fb532-organizma', 'FB.5.3.2', { c1: [{ order: ['w1', 'w2', 'w3', 'w4', 'w5'] }, { order: ['w1', 'w3', 'w2', 'w4', 'w5'] }], c2: [{ answer: 'B' }, { answer: 'A' }], c3: [{ word: 'organ' }, { word: 'ORNAG' }], c4: [{ blanks: { b1: 'doku' } }, { blanks: { b1: 'organ' } }] }],
];
for (const [file, code, grades] of STORIES) {
  const story = load(file), cue = cueOf(story);
  it(`${code}: whole, owner-approved, answers stay on the server`, () => {
    expect(validateGraph(story.graph)).toEqual([]);
    expect([story.outcomeCode, story.gradeLevel, story.rights, story.onay?.durum]).toEqual([code, 5, 'OWNED', 'APPROVED']);
    const pub = JSON.stringify(publicGraph(story.graph));
    for (const secret of ['"answer"', '"correct"', '"explain"', '"show"', 'MISCONCEPTION', '"fit"', '"numeric"', 'explainVoice']) expect(pub).not.toContain(secret);
  });
  it(`${code}: grades every question`, () => {
    for (const [id, [right, wrong]] of Object.entries(grades)) { expect(gradeCue(cue(id), right), `${id} doğru`).toBe(true); expect(gradeCue(cue(id), wrong), `${id} yanlış`).toBe(false); }
  });
  it(`${code}: every video, picture and voice it names is in the app`, () => {
    const g = story.graph;
    const files = [...Object.values(g.scenes).flatMap((s: any) => [s.media, s.poster, s.decision?.voice, ...s.cues.flatMap((c: any) => [c.voice, c.explainVoice])]),
      ...[...g.reactions.right, g.reactions.second, g.reactions.wrong, g.reactions.reveal, g.reactions.end]].filter(Boolean);
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) expect(existsSync(new URL(`../public${f}`, import.meta.url)), f).toBe(true);
  });
}
