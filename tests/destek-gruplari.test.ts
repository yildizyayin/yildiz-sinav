import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';

/** Destek (owner, 30 Nov 2026): weak outcomes → students → an etüt group, within the manager's own institution. Synthetic data. */
async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO institutions(id,name,code,status) VALUES('other','Other','OTHER','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('othermgr','INSTITUTION_MANAGER','O','u','u',1,'other'),('t2','TEACHER','Başka Okul','u','u',1,'other');
    INSERT INTO student_entities(id,first_name,last_name,normalized_name,status) VALUES('s2','AYŞE','KAYA','ayse kaya','ACTIVE'),('s9','DIŞ','ÖĞRENCİ','dis ogrenci','ACTIVE');
    INSERT INTO student_enrollments(id,student_id,institution_id,season_id,student_number,grade_level,section,status) VALUES('enr2','s2','school','season','102',8,'A','ACTIVE');
    INSERT INTO exams(id,owner_type,institution_id,academic_year,title,exam_type,grade_level,status,sponsor_mode,created_by,exam_date) VALUES('xs1','INSTITUTION','school','2026-2027','Destek denemesi','STANDARD',8,'ACTIVE','ADMIN_SPONSORED','admin',date('now','-3 days'));
    DELETE FROM outcome_results WHERE student_id IN ('s1','s2');
    INSERT INTO outcome_results(id,student_id,exam_id,outcome_id,evidence_count,correct_count,success_rate,mastery_status) VALUES
      ('r1','s1','xs1','o_mat1',4,1,0.25,'DEVELOPING'),('r2','s2','xs1','o_mat1',4,1,0.25,'DEVELOPING'),('r3','s2','xs1','o_tur1',4,4,1,'STRONG');`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'othermgr', 'teacher']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const as = async (who: string, path: string, method = 'GET', body?: any) => {
    const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} });
    const text = await res.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: res.status, text, data };
  };
  return { ...t, as };
}

describe('Destek grupları', () => {
  it('lists weak outcomes with this school’s students and sets up an etüt for them', async () => {
    const t = await world();
    expect((await t.as('teacher', '/api/v2/support/needs')).status).toBe(403);
    const n = await t.as('mgr', '/api/v2/support/needs');
    expect(n.status, n.text).toBe(200);
    expect(n.data.outcomes.map((o: any) => [o.code, o.students.map((s: any) => s.id).sort()])).toEqual([['M.8.1.1', ['s1', 's2']]]);
    expect(n.data.teachers.map((x: any) => x.id)).toEqual(['teacher']);
    expect((await t.as('othermgr', '/api/v2/support/needs')).data.outcomes).toEqual([]);
    const c = await t.as('mgr', '/api/v2/support/groups', 'POST', { title: 'Üslü ifadeler etüdü', kind: 'ETUT', outcomeId: 'o_mat1', teacherUserId: 'teacher', schedule: 'Salı 15.30', studentIds: ['s1', 's2'] });
    expect(c.status, c.text).toBe(201);
    const g = (await t.as('mgr', '/api/v2/support/groups')).data.groups;
    expect(g).toMatchObject([{ title: 'Üslü ifadeler etüdü', kind: 'ETUT', status: 'ACTIVE', teacherName: 'Synthetic Teacher', studentCount: 2, schedule: 'Salı 15.30', outcome: { code: 'M.8.1.1' } }]);
    expect((await t.as('othermgr', '/api/v2/support/groups')).data.groups).toEqual([]);
    expect((await t.as('othermgr', `/api/v2/support/groups/${c.data.id}/close`, 'POST', {})).status).toBe(404);
    expect((await t.as('mgr', `/api/v2/support/groups/${c.data.id}/close`, 'POST', {})).status).toBe(200);
  });

  it('refuses another school’s students or teacher', async () => {
    const t = await world();
    expect((await t.as('mgr', '/api/v2/support/groups', 'POST', { title: 'Etüt', kind: 'ETUT', studentIds: ['s9'] })).data.error.code).toBe('STUDENT_NOT_IN_INSTITUTION');
    expect((await t.as('mgr', '/api/v2/support/groups', 'POST', { title: 'Etüt', kind: 'ETUT', teacherUserId: 't2', studentIds: ['s1'] })).data.error.code).toBe('TEACHER_NOT_IN_INSTITUTION');
    expect((await t.as('mgr', '/api/v2/support/groups', 'POST', { title: 'Etüt', kind: 'KAMP', studentIds: ['s1'] })).data.error.code).toBe('INVALID_KIND');
    expect(t.db.prepare('SELECT count(*) c FROM support_groups').get()).toEqual({ c: 0 });
  });
});
