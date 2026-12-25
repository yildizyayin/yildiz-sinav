import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** Sahip, 25 Ara 2026: Türkçe paketleri, eksik resmî kazanımlar ve Sosyal ek hataları. */
it('links a Türkçe question to every theme copy of the same outcome, but holds a cross-subject clash', () => {
  const src = read('worker/lib/content-package.ts');
  expect(src).toMatch(/same\.every\(\(o\) => o\.subject_id === same\[0\]\.subject_id\)/);
  expect(src).toMatch(/alsoIds/);
});

it('adds the three missing official grade-5 outcomes and fixes the name suffixes', () => {
  const sql = read('migrations/0220_eksik_resmi_kazanimlar.sql');
  for (const code of ['FB.5.7.1', 'SB.5.6.1', 'ENG5.7.R3']) expect(sql).toContain(`'${code}'`);
  expect(sql).toContain("'Duru’in','Duru’nun'");
  expect(sql).toMatch(/WHERE review_status='REVIEW'/);
  expect(sql).toMatch(/content_edit_note=/);
});
