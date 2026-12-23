import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { gradeCue, publicGraph, validateGraph } from '../worker/lib/video-stories';

/**
 * Videolu Hikâye — Fen 6 (son kısım: biyoçeşitlilik ve çevre) ve Fen 7 (1. kısım: uzay, iş ve enerji, sindirim ve dolaşım) (owner, 7 Dec 2026: kazanım türüne göre biçim —
 * manga, röportaj, deney, model, haber). Each story is whole and owner-approved, its answers stay on the server,
 * every question accepts its key and refuses a wrong answer, and every file it names is present.
 */
const FILES = ['fb671-biyocesitlilik', 'fb672-tehditler', 'fb673-yakitlar', 'fb674-cevre-projesi', 'fb712-gozlem-araclari', 'fb713-uzay-copu', 'fb714-yildizlarin-yasami', 'fb715-galaksi-evren', 'fb721-is', 'fb722-kinetik-potansiyel', 'fb723-enerji-donusumu', 'fb731-sindirim', 'fb732-sindirim-sagligi', 'fb733-dolasim'];
const right = (c: any): any => {
  switch (c.kind) {
    case 'CHOICE': return { answer: c.answer.correct };
    case 'CLOZE': return { blanks: Object.fromEntries(Object.entries(c.answer.blanks).map(([k, v]: any) => [k, v.accept[0]])) };
    case 'NUMBER': return { value: String(c.answer.numeric.value) };
    case 'LETTERS': return { word: c.answer.word.toLocaleLowerCase('tr-TR') };
    case 'SEQUENCE': return { order: c.answer.order };
    default: throw new Error(`beklenmeyen soru türü ${c.kind}`);
  }
};
const wrong = (c: any): any => {
  switch (c.kind) {
    case 'CHOICE': return { answer: c.answer.correct === 'A' ? 'B' : 'A' };
    case 'CLOZE': return { blanks: Object.fromEntries(Object.keys(c.answer.blanks).map((k) => [k, 'zzz'])) };
    case 'NUMBER': return { value: String(Number(c.answer.numeric.value) + 7) };
    case 'LETTERS': return { word: 'zzzz' };
    case 'SEQUENCE': return { order: [...c.answer.order].reverse() };
    default: throw new Error(`beklenmeyen soru türü ${c.kind}`);
  }
};

for (const f of FILES) {
  const story = JSON.parse(readFileSync(new URL(`../data/video-stories/${f}.json`, import.meta.url), 'utf8'));
  const cues = Object.values(story.graph.scenes).flatMap((s: any) => s.cues);
  it(`${story.outcomeCode}: whole, owner-approved, answers stay on the server`, () => {
    expect(validateGraph(story.graph)).toEqual([]);
    expect([story.gradeLevel, story.rights, story.onay?.durum]).toEqual([story.outcomeCode.startsWith('FB.7.') ? 7 : 6, 'OWNED', 'APPROVED']);
    expect(cues).toHaveLength(4);
    const pub = JSON.stringify(publicGraph(story.graph));
    for (const secret of ['"answer"', '"correct"', '"explain"', '"show"', 'MISCONCEPTION', '"fit"', '"numeric"', 'explainVoice']) expect(pub).not.toContain(secret);
  });
  it(`${story.outcomeCode}: every question accepts its key and refuses a wrong answer`, () => {
    for (const c of cues as any[]) { expect(gradeCue(c, right(c)), `${c.id} doğru`).toBe(true); expect(gradeCue(c, wrong(c)), `${c.id} yanlış`).toBe(false); }
  });
  it(`${story.outcomeCode}: every video, picture and voice it names is in the app`, () => {
    const g = story.graph;
    const files = [...Object.values(g.scenes).flatMap((s: any) => [s.media, s.poster, s.decision?.voice, ...s.cues.flatMap((c: any) => [c.voice, c.explainVoice])]), ...g.reactions.right, g.reactions.second, g.reactions.wrong, g.reactions.reveal, g.reactions.end].filter(Boolean);
    expect(files.length).toBeGreaterThan(20);
    for (const p of files) expect(existsSync(new URL(`../public${p}`, import.meta.url)), p).toBe(true);
  });
}
