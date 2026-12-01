import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/**
 * Öğretmen ve rehber menüsü (owner, 1 Dec 2026): the flat 34/32-item menus become headings; nothing is removed.
 * Reads Layout.tsx so the flat list (still used as the source of truth for routes) and the grouped one stay in step.
 */
const src = readFileSync('src/components/Layout.tsx', 'utf8');
function block(start: string, endRe: RegExp, from = 0) { const i = src.indexOf(start, from); if (i < 0) throw new Error(start); const rest = src.slice(i + start.length); const m = rest.search(endRe); return rest.slice(0, m); }
const paths = (s: string) => new Set([...s.matchAll(/to: ?'([^']+)'/g)].map((m) => m[1]));

for (const role of ['TEACHER', 'GUIDANCE_TEACHER']) {
  it(`${role}: every page of the old flat menu is still in the grouped menu`, () => {
    const grouped = paths(block(`  ${role}: [\n    { label:`, /\n  \],\n/));
    const flat = paths(block(`  ${role}: [`, /\n  \],\n/, src.indexOf('const nav: Record')));
    expect(flat.size).toBeGreaterThan(20);
    for (const p of flat) expect(grouped.has(p), `${role} ${p}`).toBe(true);
    expect([...paths(block(`  ${role}: [\n    { label:`, /\n  \],\n/))].length).toBeGreaterThanOrEqual(flat.size);
  });
}

it('groups at most eight top-level entries per heading so the menu stays short', () => {
  const t = block(`  TEACHER: [\n    { label:`, /\n  \],\n/);
  const top = [...t.matchAll(/\n {6}\{to:'([^']+)'/g)].map((m) => m[1]);
  expect(top).toEqual(['/', '/classes', '/soru-havuzu', '/exams', '/reports', '/announcements', '/nibiru']);
  expect(src).toContain("if(!user || !(user.role in allGroupedNav)) return null;");
});
