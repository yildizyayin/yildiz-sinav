import { expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { istanbulDate } from '../worker/lib/guidance-center';

/** Rehber öğretmenin Bugün ekranı (owner, 1 Dec 2026): rising absence is listed apart, with its reason. Synthetic data only. */
it('the guidance day lists students whose absence rises, with the reason', async () => {
  const t = await evaluatedExam('direct');
  const today = istanbulDate();
  t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8-A');
    UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('gt','GUIDANCE_TEACHER','Rehber A','u','u',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,assignment_type,active) VALUES('g1','gt','school','season','c8a','GUIDANCE',1);
    INSERT INTO attendance_sessions(id,institution_id,class_id,attendance_date,created_by) VALUES('as1','school','c8a','${today}','teacher'),('as2','school','c8a',date('${today}','-1 day'),'teacher'),('as3','school','c8a',date('${today}','-2 day'),'teacher');
    INSERT INTO attendance_records(session_id,student_id,attendance_status,recorded_by) VALUES('as1','s1','ABSENT','teacher'),('as2','s1','ABSENT','teacher'),('as3','s1','ABSENT','teacher');`);
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const cookie = (await createSession(t.env, 'gt', new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const r = await app.fetch(new Request('https://app.anunex.com/api/guidance-center/today', { headers: { Cookie: cookie, Origin: 'https://app.anunex.com' } }), t.env, { waitUntil() {} });
  const data: any = await r.json();
  expect(r.status).toBe(200);
  expect(data.attention.attendance).toEqual([expect.objectContaining({ studentId: 's1', key: 'ATTENDANCE', reason: 'Son 30 günde 3 gün devamsız.', className: '8-A' })]);
  expect(data.attention.drops).toEqual([]);
});
