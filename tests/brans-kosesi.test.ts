import { expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { cornerSentence } from '../src/components/BranchCorner';

/** Branş köşesi (owner, 1 Dec 2026): the hardest outcomes of the teacher's own classes in their branch, and a branch tool. Synthetic. */
it('shows the branch, the outcome most students find hard and only those students', async () => {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE student_id='s1';
    INSERT INTO student_entities(id,first_name,last_name,normalized_name,status) VALUES('s2','EFE','KAYA','efe kaya','ACTIVE'),('s3','ADA','YURT','ada yurt','ACTIVE');
    INSERT INTO student_enrollments(id,student_id,institution_id,season_id,class_id,student_number,grade_level,section,status) VALUES('enr2','s2','school','season','c8a','102',8,'A','ACTIVE'),('enr3','s3','school','season',NULL,'103',8,'B','ACTIVE');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);
    INSERT INTO exams(id,owner_type,institution_id,academic_year,title,exam_type,grade_level,status,sponsor_mode,created_by,exam_date) VALUES('xb','INSTITUTION','school','2026-2027','B','STANDARD',8,'ACTIVE','ADMIN_SPONSORED','admin',date('now','-5 days'));
    DELETE FROM outcome_results;
    INSERT INTO outcome_results(id,student_id,exam_id,outcome_id,evidence_count,correct_count,success_rate,mastery_status) VALUES
      ('r1','s1','xb','o_mat1',4,1,0.25,'DEVELOPING'),('r2','s2','xb','o_mat1',4,4,1,'STRONG'),('r3','s3','xb','o_mat1',4,0,0,'DEVELOPING'),('r4','s1','xb','o_tur1',4,0,0,'DEVELOPING');`);
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const get = async (who: string) => { const c = (await createSession(t.env, who, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const r = await app.fetch(new Request('https://app.anunex.com/api/school/lesson/branch-corner', { headers: { Cookie: c, Origin: 'https://app.anunex.com' } }), t.env, { waitUntil() {} }); return { status: r.status, data: await r.json() as any }; };
  const r = await get('teacher');
  expect(r.status).toBe(200);
  expect(r.data).toMatchObject({ subject: { id: 'sub_mat' }, branch: 'mat', tool: { to: '/quick-tests' } });
  expect(r.data.outcomes).toEqual([expect.objectContaining({ id: 'o_mat1', measured: 2, weak: 1, average: 63, studentIds: ['s1'] })]);
  expect((await get('parent')).status).toBe(403);
});
it('says it plainly', () => {
  expect(cornerSentence({ code: 'M.8.1.1', title: 'Çarpanlar', weak: 3, measured: 10, average: 58 })).toBe('M.8.1.1 “Çarpanlar”: 10 öğrenciden 3’i %50’nin altında (ortalama %58).');
});
