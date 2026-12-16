import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { STUDENT_GROUPS, studentGroups } from '../src/components/StudentNav';

/** Öğrenci menüsü (owner, 16 Dec 2026): five places — Ana Sayfa · Nibiru · Çalış · Takvim · Ben — instead of 15 bare icons. */
it('puts every student page under one of five places, keeps switched-off pages hidden and loses none', () => {
  expect(STUDENT_GROUPS.map((g) => g.label)).toEqual(['Ana Sayfa', 'Nibiru', 'Çalış', 'Takvim', 'Ben']);
  const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
  const block = layout.slice(layout.indexOf('  STUDENT: ['), layout.indexOf('  PARENT: ['));
  const paths = [...block.matchAll(/to: '([^']+)'/g)].map((m) => m[1]);
  const known = STUDENT_GROUPS.flatMap((g) => g.paths);
  for (const p of paths) expect(known, p).toContain(p);                 // every menu page has its place
  const items = paths.map((to) => ({ to, label: to, icon: null }));
  const groups = studentGroups(items);
  expect(groups.flatMap((g) => g.items.map((i) => i.to)).sort()).toEqual([...paths].sort());
  // a page the institution switched off is simply absent; an unknown page lands under "Ben"
  const fewer = studentGroups([{ to: '/', label: 'Ana Sayfa', icon: null }, { to: '/yeni-sayfa', label: 'Yeni', icon: null }]);
  expect(fewer.map((g) => [g.key, g.items.map((i) => i.to)])).toEqual([['home', ['/']], ['ben', ['/yeni-sayfa']]]);
  expect(layout).toContain("{user.role==='STUDENT'?<StudentNav items={visibleNav}");
  expect(block).not.toContain('Recovery');
});
