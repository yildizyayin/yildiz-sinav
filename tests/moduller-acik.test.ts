import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * Tek paket, bütün modüller açık (owner, 15 Dec 2026: "Hepsini aç"). The teacher panel had no Ödev Merkezi, question-pool
 * tests or Öğrenme Evreni because those modules were off by default for every institution.
 */
it('Ödev Merkezi, question-pool tests and Öğrenme Evreni are on for an institution by default', async () => {
  const t = await evaluatedExam('direct');
  try {
    const rows = t.db.prepare(`SELECT feature_key k,enabled_default d FROM platform_features WHERE feature_key IN ('ASSIGNMENTS','STUDIO','LEARNING_UNIVERSE') ORDER BY 1`).all() as any[];
    expect(rows).toEqual([{ k: 'ASSIGNMENTS', d: 1 }, { k: 'LEARNING_UNIVERSE', d: 1 }, { k: 'STUDIO', d: 1 }]);
    const f = await t.request('/api/platform/features', 'GET', undefined, 'teacher');
    expect(f.response.status, f.text).toBe(200);
    const on = new Set(f.data.features.filter((x: any) => Number(x.effective_enabled) === 1).map((x: any) => x.feature_key));
    for (const k of ['ASSIGNMENTS', 'STUDIO', 'LEARNING_UNIVERSE']) expect(on.has(k)).toBe(true);
    const nav = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(nav.indexOf("{to:'/assignments',label:'Ödev Merkezi'")).toBeLessThan(nav.indexOf("{to:'/soru-havuzu/testlerim',label:'Testlerim'"));
  } finally { t.db.close(); }
}, 60000);

it('the test builder starts on the teacher’s own class and subject when nothing is remembered', () => {
  const src = readFileSync(new URL('../src/pages/TestPrepare.tsx', import.meta.url), 'utf8');
  expect(src).toContain('/api/school/lesson/my-day?date=');
  expect(src).toContain('setGrade(Number(c.gradeLevel)); setSubjectId(String(c.subjectId))');
});
