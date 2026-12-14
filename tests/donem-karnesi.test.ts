import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';
import { currentTerm, termWindow } from '../worker/lib/term-report';

/**
 * Dönem karnesi (owner, 14 Dec 2026): ortaokul ve lise; screen + PDF; kazanım, deneme, ödev ve çalışmalar, öğretmen ve
 * rehber notu; at term end and whenever the school asks. Synthetic data only.
 */
async function setup() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE student_id='s1';
    INSERT OR IGNORE INTO subjects(id,code,name,category) VALUES('sub_mat','MAT','Matematik','NUMERIC'),('sub_tur','TUR','Türkçe','VERBAL');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES('tam','teacher','school','season','c8a','sub_mat','SUBJECT');
    INSERT INTO institutions(id,name,code,status) VALUES('other','Diğer','DIGER','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','Müdür','u','u',1,'school'),('mgr2','INSTITUTION_MANAGER','Başka','u','u',1,'other'),('rehber','GUIDANCE_TEACHER','Rehber','u','u',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type) VALUES('tag','rehber','school','season','c8a',NULL,'GUIDANCE');
    INSERT INTO video_stories(id,outcome_id,grade_level,title,graph_json,status) VALUES('st1','o_mat1',8,'H1','{}','APPROVED'),('st2','o_mat1',8,'H2','{}','APPROVED');
    INSERT INTO video_story_runs(id,story_id,user_id,student_id,institution_id,path_json,answers_json,status,started_at,finished_at) VALUES('vr1','st1','stuuser','s1','school','[]','{}','FINISHED','2026-11-02 10:00:00','2026-11-02 10:05:00'),('vr2','st2','stuuser','s1','school','[]','{}','FINISHED','2027-03-02 10:00:00','2027-03-02 10:05:00');`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'mgr2', 'rehber', 'teacher', 'stuuser', 'parent']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const as = async (who: string, path: string, method = 'GET', body?: any) => {
    const r = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {}, passThroughOnException() {} });
    const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text };
  };
  return { ...t, as };
}

describe('dönem karnesi', () => {
  it('terms follow the MEB 2026-2027 calendar', () => {
    expect(termWindow('2026-2027', 1)).toEqual(['2026-09-14', '2027-01-22']);
    expect(termWindow('2026-2027', 2)).toEqual(['2027-02-08', '2027-06-25']);
    expect(termWindow('2027-2028', 2)).toEqual(['2028-02-01', '2028-06-30']);
    expect(currentTerm('2026-2027', '2026-12-14')).toBe(1);
    expect(currentTerm('2026-2027', '2027-02-10')).toBe(2);
  });

  it('school sees it any time; student and parent only after the term or when the manager publishes; notes by subject and guidance', async () => {
    const t = await setup();
    const K = '/api/reporting/students/s1/term-report?academicYear=2026-2027&term=1';
    try {
      const m = await t.as('mgr', K);
      expect(m.status, m.text).toBe(200);
      expect(m.data).toMatchObject({ ready: true, term: 1, student: { name: 'ALI YILMAZ', className: '8/A' }, work: { stories: 1 } });
      expect(m.data).toHaveProperty('outcomes.subjects');
      expect(m.data).toHaveProperty('exams.list');
      expect(JSON.stringify(m.data)).not.toMatch(/institution_rank|_rank"/);
      expect((await t.as('mgr2', K)).status).toBe(403);

      const today = new Date().toISOString().slice(0, 10);
      if (today <= '2027-01-22') {
        expect((await t.as('stuuser', K)).data).toMatchObject({ ready: false });
        expect((await t.as('parent', K)).data).toMatchObject({ ready: false });
        expect(m.data.canPublish).toBe(true);
      }
      expect((await t.as('teacher', '/api/reporting/term-reports/publish', 'POST', { academicYear: '2026-2027', term: 1 })).status).toBe(403);
      expect((await t.as('mgr', '/api/reporting/term-reports/publish', 'POST', { academicYear: '2026-2027', term: 1 })).status).toBe(200);
      expect((await t.as('stuuser', K)).data).toMatchObject({ ready: true, canNote: false });
      expect((await t.as('parent', K)).data).toMatchObject({ ready: true });

      // notes: the maths teacher for maths only; guidance in general; a student cannot write
      const N = '/api/reporting/students/s1/term-report/notes';
      expect((await t.as('teacher', N, 'POST', { academicYear: '2026-2027', term: 1, subjectId: 'sub_tur', body: 'x' })).status).toBe(403);
      expect((await t.as('teacher', N, 'POST', { academicYear: '2026-2027', term: 1, body: 'Üslü ifadelerde çok ilerledi.' })).status).toBe(200);
      expect((await t.as('rehber', N, 'POST', { academicYear: '2026-2027', term: 1, body: 'Düzenli çalışıyor.' })).status).toBe(200);
      expect((await t.as('stuuser', N, 'POST', { academicYear: '2026-2027', term: 1, body: 'x' })).status).toBe(403);
      expect((await t.as('teacher', N, 'POST', { academicYear: '2026-2027', term: 1, body: 'x'.repeat(601) })).status).toBe(400);
      const s = await t.as('stuuser', K);
      expect(s.data.notes.map((n: any) => [n.role, n.subject])).toEqual([['GUIDANCE_TEACHER', null], ['TEACHER', 'Matematik']]);
      // the teacher sees only their subject's part
      const tv = await t.as('teacher', K);
      expect(tv.data.restrictedToSubjects).toBe(true);
      // the second term's story is not counted in the first term
      expect((await t.as('mgr', '/api/reporting/students/s1/term-report?academicYear=2026-2027&term=2')).data.work.stories).toBe(1);
      // an empty note removes it
      await t.as('teacher', N, 'POST', { academicYear: '2026-2027', term: 1, body: '' });
      expect((await t.as('mgr', K)).data.notes).toHaveLength(1);
    } finally { t.db.close(); }
  }, 90000);
});
