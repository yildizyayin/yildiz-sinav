import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Owner, 21 Dec 2026: "cızırtı". The voiced-video builder strips Gemini's C2PA block and cleans every line before mixing. */
it('cleans voice lines and softens effect onsets', () => {
  const src = readFileSync(new URL('../scripts/video-stories/build-voiced.cjs', import.meta.url), 'utf8');
  expect(src).toContain("indexOf('C2PA')");
  for (const f of ['adeclip', 'adeclick=', 'deesser=']) expect(src).toContain(f);
  expect(src).toMatch(/afade=t=in:d=0\.005,volume=/);
  expect(src).toMatch(/alimiter=limit=0\.85:attack=5:release=80/);
});
