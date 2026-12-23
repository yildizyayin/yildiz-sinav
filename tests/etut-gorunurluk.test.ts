import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Etütlerim (owner, 16 Dec 2026: "etütlerim kısmı çalışmıyor" → "grubu olana görünsün"). */
it('Etütlerim is in the teacher menu only when the teacher has an etüt group', () => {
  const nav = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
  expect(nav).toContain("{to:'/etutlerim',label:'Etütlerim',icon:LifeBuoy,feature:'ETUT_GROUP'}");
  expect(nav).toContain("api<any>('/api/v2/etut/mine').then(r=>{if((r.groups||[]).length)setEnabledFeatures(prev=>new Set([...prev,'ETUT_GROUP']))})");
  expect(nav).toContain("...(prev.has('ETUT_GROUP')?['ETUT_GROUP']:[])");
});
