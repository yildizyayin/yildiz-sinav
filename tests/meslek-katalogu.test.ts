import { expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';

/** Owner, 16 Dec 2026: "hayalimdeki meslekler kısıtlı … filtreleyerek". */
it('the catalog has well over 100 professions in many categories, and search + category filter work', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  const rows = t.db.prepare('SELECT code,title,motivation_title,category FROM profession_catalog WHERE active=1').all() as any[];
  expect(rows.length).toBeGreaterThanOrEqual(130);
  expect(new Set(rows.map((r) => r.category)).size).toBeGreaterThanOrEqual(15);
  for (const r of rows) expect(r.motivation_title.startsWith('Geleceğin ')).toBe(true);
  const { filterProfessions, professionCategories } = await import('../src/pages/StudentTargetsV2');
  expect(professionCategories(rows)).toContain('Spor');
  expect(filterProfessions(rows, 'PİLOT', '').map((r: any) => r.code)).toEqual(expect.arrayContaining(['PILOT', 'DRONE_PILOT']));
  expect(filterProfessions(rows, '', 'Sağlık').every((r: any) => r.category === 'Sağlık')).toBe(true);
  expect(filterProfessions(rows, 'doktor', 'Sağlık').length).toBeGreaterThanOrEqual(2);
});
