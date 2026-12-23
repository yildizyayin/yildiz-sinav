import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error plain ES module script
import { build, packFiles } from '../scripts/oyun-paketleri-sql.mjs';

/**
 * The games grade by card id, not by text (grading.ts): if two right-hand cards of a matching activity read the same,
 * a child who links the "other" identical card is marked wrong. Same for two identical steps in an ordering activity.
 * So every pack keeps its right-hand cards and its ordering items distinct.
 */
const ROOT = new URL('../data/oyun-paketleri/', import.meta.url).pathname;

it('matching right cards and ordering items are distinct in every pack activity', () => {
  const problems: string[] = [];
  for (const f of packFiles(ROOT)) {
    for (const row of JSON.parse(readFileSync(f, 'utf8')).etkinlikler) {
      const b = build(row);
      const texts: string[] = b.kind === 'PAIRS' ? b.public.right.map((x: any) => x.text) : b.kind === 'SEQUENCE' ? b.public.items.map((x: any) => x.text) : [];
      const left: string[] = b.kind === 'PAIRS' ? b.public.left.map((x: any) => x.text) : [];
      if (new Set(texts).size !== texts.length || new Set(left).size !== left.length) problems.push(`${row.kazanim} ${row.baslik}`);
    }
  }
  expect(problems).toEqual([]);
});
