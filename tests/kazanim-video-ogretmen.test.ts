import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * Kazanım videoları, öğretmen görünümü (owner, 15 Dec 2026: "öğretmen panelinde kazanım videolarının hepsi var bu iyi
 * bir şey değil … otomatik bölüm bulundu, bugünkü YouTube araması, ücretsiz kota, Gemini ile izleme … yazıyor olmaz").
 * Synthetic data only.
 */
it('a teacher sees only the outcomes of the classes and subjects they teach, without the search machinery', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);`);
    const r = await t.request('/api/outcome-videos', 'GET', undefined, 'teacher');
    expect(r.response.status, r.text).toBe(200);
    expect(r.data.outcomes.length).toBeGreaterThan(0);
    expect(new Set(r.data.outcomes.map((o: any) => o.code.split('.')[0]))).toEqual(new Set(['M']));
    expect(r.data.outcomes.every((o: any) => o.grade === 8)).toBe(true);
    expect(r.data.subjects.map((s: any) => s.id)).toEqual(['sub_mat']);
    expect(r.data.grades).toEqual([8]);
    expect(r.data.status).toBeUndefined();
    const admin = await t.request('/api/outcome-videos', 'GET', undefined, 'admin');
    expect(admin.data.status).toBeTruthy();
    expect(admin.data.outcomes.some((o: any) => o.code.startsWith('T.'))).toBe(true);
    const ui = readFileSync(new URL('../src/pages/OutcomeVideos.tsx', import.meta.url), 'utf8');
    expect(ui).toContain("{st && user?.role === 'SUPER_ADMIN' && <div className=\"ov-stats\">");
    expect(ui).toContain("{user?.role === 'SUPER_ADMIN' && <details className=\"ov-coverage\"");
  } finally { t.db.close(); }
}, 60000);
