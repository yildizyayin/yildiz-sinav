import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { publicGraph, validateGraph } from '../worker/lib/video-stories';

/**
 * Videolu Hikâye, Nibiru's voice (owner, 1 Dec 2026: "seslendirme … hikayecimiz öğretmen Nibiru olsun"). The question,
 * the decision and the reactions are spoken; the spoken explanation tells the answer, so it is not in the public
 * story and is handed out only with the reveal, like the written one. Every sound file is ours and exists.
 */
const story = JSON.parse(readFileSync(new URL('../data/video-stories/fb511-gunes.json', import.meta.url), 'utf8'));
const cues = Object.values(story.graph.scenes).flatMap((s: any) => s.cues);
const file = (p: string) => new URL(`../public${p}`, import.meta.url);

it('every question, decision and reaction has Nibiru’s voice, and every file is there', () => {
  expect(validateGraph(story.graph)).toEqual([]);
  for (const c of cues as any[]) { expect(c.voice, c.id).toMatch(/^\/video-hikaye\/.+\.mp3$/); expect(c.explainVoice, c.id).toMatch(/^\/video-hikaye\/.+\.mp3$/); }
  for (const s of Object.values(story.graph.scenes) as any[]) if (s.decision) expect(s.decision.voice).toMatch(/\.mp3$/);
  const r = story.graph.reactions;
  expect(r.right.length).toBeGreaterThanOrEqual(2);
  const all = [...(cues as any[]).flatMap((c) => [c.voice, c.explainVoice]), ...Object.values(story.graph.scenes).flatMap((s: any) => [s.media, s.poster, s.decision?.voice]), ...r.right, r.second, r.wrong, r.reveal, r.end].filter(Boolean);
  for (const p of all) expect(existsSync(file(p)), p).toBe(true);
});

it('the spoken explanation (which tells the answer) stays out of the public story; its file name cannot be guessed', () => {
  const pub = JSON.stringify(publicGraph(story.graph));
  for (const c of cues as any[]) { expect(pub).toContain(c.voice); expect(pub).not.toContain(c.explainVoice); expect(c.explainVoice).toMatch(/-[0-9a-f]{12}\.mp3$/); }
  expect(publicGraph(story.graph).reactions?.right?.length).toBeGreaterThanOrEqual(2);
});

it('a sound from anywhere else is refused', () => {
  const g = JSON.parse(JSON.stringify(story.graph));
  g.scenes.s1.cues[0].voice = 'https://example.com/a.mp3';
  expect(validateGraph(g).join(' ')).toContain('ses ANUNEX’in kendi deposunda olmalı');
});
