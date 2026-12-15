import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * İçerik kütüphaneleri (owner, 15 Dec 2026: "videolu hikayelerin filtrelemesi yok, oyunların göründüğü bir yer yok
 * sadece onay yeri var … canlı kitaplar ile keşif lab aynı sekme içerisinde olmamalı … filtreleme sınıf ve ders bazlı
 * olmalı en azından rehber veya öğretmen ona uygun iş yapabilmeli"). Synthetic data only.
 */
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

it('staff see the approved games outcome by outcome, with grade and subject; drafts and other schools stay out', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE'`);
    const o = t.db.prepare(`SELECT o.id,o.subject_id,cv.academic_year y,s.name sname FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id LEFT JOIN subjects s ON s.id=o.subject_id WHERE o.code='M.8.1.1'`).get() as any;
    const c = t.db.prepare(`INSERT INTO lu_game_contents(id,content_kind,outcome_id,academic_year,grade_level,subject_id,public_json,answer_json,copyright_status,review_status,owner_type,owner_id) VALUES(?,?,?,?,8,?,'{}','{}','OWNED',?,?,?)`);
    c.run('g1', 'PAIRS', o.id, o.y, o.subject_id, 'APPROVED', 'PLATFORM', null);
    c.run('g2', 'PAIRS', o.id, o.y, o.subject_id, 'APPROVED', 'PLATFORM', null);
    c.run('g3', 'SEQUENCE', o.id, o.y, o.subject_id, 'APPROVED', 'PLATFORM', null);
    c.run('g4', 'CLOZE', o.id, o.y, o.subject_id, 'REVIEW', 'PLATFORM', null);
    c.run('g5', 'STEPS', o.id, o.y, o.subject_id, 'APPROVED', 'INSTITUTION', 'other-school');
    const r = await t.request('/api/reporting/universe/library', 'GET', undefined, 'teacher');
    expect(r.response.status, r.text).toBe(200);
    expect(r.data.library).toHaveLength(1);
    expect(r.data.library[0]).toMatchObject({ outcome: { id: o.id, code: 'M.8.1.1', gradeLevel: 8, subject: o.sname }, kinds: { PAIRS: 2, SEQUENCE: 1 }, games: 3 });
    expect((await t.request('/api/reporting/universe/library', 'GET', undefined, 'stuuser')).response.status).toBe(403);
  } finally { t.db.close(); }
}, 60000);

it('every library has the grade and subject filter; Keşif Lab and Oyunlar have their own pages and menu entries', () => {
  const filter = src('src/components/LibraryFilter.tsx');
  expect(filter).toContain('Tüm sınıflar'); expect(filter).toContain('Tüm dersler');
  for (const p of ['src/pages/VideoStories.tsx', 'src/pages/LiveBooks.tsx', 'src/pages/GameLibrary.tsx', 'src/components/universe/BundleReview.tsx']) expect(src(p), p).toContain('useLibraryFilter(');
  const books = src('src/pages/LiveBooks.tsx');
  expect(books).toMatch(/Boolean\(b\.lab\) === lab/);
  expect(books).toContain('export function KesifLabs');
  const app = src('src/App.tsx');
  expect(app).toContain('path="kesif-lablar"'); expect(app).toContain('path="oyunlar"');
  const nav = src('src/components/Layout.tsx');
  expect((nav.match(/\/kesif-lablar/g) || []).length).toBe((nav.match(/'\/canli-kitaplar'/g) || []).length);
  expect((nav.match(/\/oyunlar/g) || []).length).toBe((nav.match(/'\/canli-kitaplar'/g) || []).length);
  expect(src('worker/lib/video-stories.ts')).toContain('subject: s.subject_name');
  expect(src('worker/lib/live-books.ts')).toContain('subject: b.subject_name');
  expect(src('src/pages/UniverseTasksStaff.tsx')).toContain("params.get('kazanim')");
});
