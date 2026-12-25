import { expect, it } from 'vitest';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Cloudflare Workers serves static assets only up to 25 MiB; a larger video breaks the production deploy (25 Dec 2026). */
it('every story video stays under the 25 MiB asset limit', () => {
  const root = new URL('../public/video-hikaye/', import.meta.url).pathname; const big: string[] = [];
  for (const d of readdirSync(root)) { const dir = join(root, d); if (!statSync(dir).isDirectory()) continue; for (const f of readdirSync(dir)) { const s = statSync(join(dir, f)).size; if (s >= 25 * 1024 * 1024) big.push(`${d}/${f} ${(s / 1048576).toFixed(1)} MiB`); } }
  expect(big).toEqual([]);
});
