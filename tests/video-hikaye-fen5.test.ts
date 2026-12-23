import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { gradeCue, publicGraph, validateGraph } from '../worker/lib/video-stories';

/**
 * Videolu Hikâye — Fen 5, 1. ve 2. ünite (owner, 7 Dec 2026: "önce fen bilimlerini bitireceğiz"). Each story is whole,
 * its answers stay on the server, every question grades as taught, and every file it names is ours and present.
 */
const load = (f: string) => JSON.parse(readFileSync(new URL(`../data/video-stories/${f}.json`, import.meta.url), 'utf8'));
const cueOf = (s: any) => (id: string) => Object.values(s.graph.scenes).flatMap((x: any) => x.cues).find((c: any) => c.id === id);
const STORIES: [string, string, Record<string, [any, any]>][] = [
  ['fb513-evreler', 'FB.5.1.3', { c1: [{ order: ['w1', 'w2', 'w3', 'w4'] }, { order: ['w1', 'w3', 'w2', 'w4'] }], c2: [{ blanks: { b1: 'yarısını' } }, { blanks: { b1: 'tamamını' } }], c3: [{ answer: 'C' }, { answer: 'A' }], c4: [{ word: 'hilal' }, { word: 'HALİL' }] }],
  ['fb514-model', 'FB.5.1.4', { c1: [{ value: '4' }, { value: '109' }], c2: [{ answer: 'A' }, { answer: 'B' }], c3: [{ order: ['w1', 'w2', 'w3', 'w4'] }, { order: ['w2', 'w1', 'w3', 'w4'] }], c4: [{ steps: { t1: '109', t2: '436' } }, { steps: { t1: '109', t2: '400' } }] }],
  ['fb521-kuvvet', 'FB.5.2.1', { c1: [{ answer: 'D' }, { answer: 'C' }], c2: [{ word: 'newton' }, { word: 'NEWTNO' }], c3: [{ blanks: { b1: 'Dinamometre' } }, { blanks: { b1: 'terazi' } }], c4: [{ value: '8' }, { value: '6' }] }],
  ['fb522-dinamometre', 'FB.5.2.2', { c1: [{ order: ['w1', 'w2', 'w3', 'w4'] }, { order: ['w2', 'w1', 'w3', 'w4'] }], c2: [{ value: '5' }, { value: '45' }], c3: [{ answer: 'B' }, { answer: 'D' }], c4: [{ blanks: { b1: 'kalın' } }, { blanks: { b1: 'ince' } }] }],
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
