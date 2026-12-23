import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { gradeCue, publicGraph, validateGraph } from '../worker/lib/video-stories';

/**
 * Videolu Hikâye 3 — Türkçe 5, T.D.5.1 "Doğru Materyali Seç" (owner, 7 Dec 2026: "türkçenin ilk kazanımı ile ilgili bir
 * demo yapalım"). The story is whole, its answers stay on the server, every question grades the Turkish way, and every
 * file it names is ours and present.
 */
const story = JSON.parse(readFileSync(new URL('../data/video-stories/td51-materyal.json', import.meta.url), 'utf8'));
const cue = (id: string) => Object.values(story.graph.scenes).flatMap((s: any) => s.cues).find((c: any) => c.id === id);

it('the Türkçe story is whole and every path rejoins', () => {
  expect(validateGraph(story.graph)).toEqual([]);
  expect([story.outcomeCode, story.gradeLevel, story.rights]).toEqual(['T.D.5.1', 5, 'OWNED']);
  expect(Object.values(story.graph.scenes).flatMap((s: any) => s.cues).map((c: any) => c.kind).sort()).toEqual(['CHOICE', 'CLOZE', 'LETTERS', 'NUMBER', 'SEQUENCE', 'STEPS']);
});

it('the browser never gets the answers', () => {
  const pub = JSON.stringify(publicGraph(story.graph));
  for (const secret of ['"answer"', '"correct"', '"explain"', '"show"', 'MISCONCEPTION', '"fit"', 'MATERYAL', '"numeric"', 'explainVoice']) expect(pub).not.toContain(secret);
});

it('grades every question', () => {
  expect(gradeCue(cue('c1'), { word: 'materyal' })).toBe(true);
  expect(gradeCue(cue('c1'), { word: 'MATERAYL' })).toBe(false);
  expect(gradeCue(cue('c2'), { blanks: { b1: 'Kimin' } })).toBe(true);
  expect(gradeCue(cue('c2'), { blanks: { b1: 'ne zaman' } })).toBe(false);
  expect(gradeCue(cue('c3'), { value: '22' })).toBe(true);
  expect(gradeCue(cue('c3'), { value: '38' })).toBe(false);
  expect(gradeCue(cue('c4'), { answer: 'B' })).toBe(true);
  expect(gradeCue(cue('c4'), { answer: 'D' })).toBe(false);
  expect(gradeCue(cue('c5'), { order: ['w1', 'w2', 'w3', 'w4'] })).toBe(true);
  expect(gradeCue(cue('c5'), { order: ['w2', 'w1', 'w3', 'w4'] })).toBe(false);
  expect(gradeCue(cue('c6'), { steps: { t1: '16', t2: '22' } })).toBe(true);
  expect(gradeCue(cue('c6'), { steps: { t1: '16', t2: '19' } })).toBe(false);
});

it('every video, picture and voice it names is in the app', () => {
  const g = story.graph;
  const files = [...Object.values(g.scenes).flatMap((s: any) => [s.media, s.poster, s.decision?.voice, ...s.cues.flatMap((c: any) => [c.voice, c.explainVoice])]),
    ...(g.reactions ? [...g.reactions.right, g.reactions.second, g.reactions.wrong, g.reactions.reveal, g.reactions.end] : [])].filter(Boolean);
  expect(files.length).toBeGreaterThan(30);
  for (const f of files) expect(existsSync(new URL(`../public${f}`, import.meta.url)), f).toBe(true);
});
