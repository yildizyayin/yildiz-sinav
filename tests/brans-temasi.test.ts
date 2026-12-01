import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { branchOf } from '../worker/lib/lesson-flow';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';

/** Branş rengi (owner, 1 Dec 2026): a teacher's branch tints the theme and adds a motif; the layout stays the same. */
describe('Branş teması', () => {
  it('finds the branch from the subject name', () => {
    expect(['Matematik', 'Fen Bilimleri', 'Fizik', 'Sosyal Bilgiler', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'Türkçe', 'Türk Dili ve Edebiyatı', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi', null].map(branchOf))
      .toEqual(['mat', 'fen', 'fen', 'sos', 'sos', 'tur', 'tur', 'dil', null, null]);
  });

  it('gives a teacher their most-assigned subject’s branch, and nobody else a branch', async () => {
    const t = await evaluatedExam('direct');
    t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1),('c8b','school','season',8,'B','8/B',1);
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1),('ta2','teacher','school','season','c8b','sub_mat','SUBJECT',1),('ta3','teacher','school','season','c8a','sub_tur','SUBJECT',1);`);
    const app = (await import('../worker/preview-policy-production-entry')).default as any;
    const get = async (id: string) => { const c = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0]; const r = await app.fetch(new Request('https://app.anunex.com/api/school/lesson/my-branch', { headers: { Cookie: c, Origin: 'https://app.anunex.com' } }), t.env, { waitUntil() {} }); return r.json(); };
    expect(await get('teacher')).toMatchObject({ branch: 'mat' });
    expect(await get('admin')).toMatchObject({ branch: null });
  });

  it('has a colour and a motif for every branch, in light and dark, and only on the teacher shell', () => {
    const css = readFileSync('src/orbit-theme.css', 'utf8');
    for (const b of ['mat', 'fen', 'sos', 'tur', 'dil']) {
      expect(css).toContain(`.app-shell.orbit[data-branch="${b}"]{--o-accent:`);
      expect(css).toContain(`.app-shell.orbit.orbit-dark[data-branch="${b}"]{--o-accent:`);
      expect(css).toContain(`.app-shell.orbit[data-branch="${b}"] .main-area::after{background-image:url("data:image/svg+xml,`);
    }
    const layout = readFileSync('src/components/Layout.tsx', 'utf8');
    expect(layout).toContain('data-branch={orbitOn&&branch&&branchOn?branch:undefined}');
  });
});
