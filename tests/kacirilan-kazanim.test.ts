import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { lessonPresence, missedOutcomes } from '../worker/lib/missed-outcomes';

/**
 * Kaçırılan kazanımlar (owner, 1 Dec 2026): the lesson attendance tells which outcome a student missed; the card shows
 * it, the support list says "dersi kaçırdı" or "derste vardı", and the teacher gets a make-up suggestion that closes
 * once a review task is given. Parents are not told. Synthetic data only.
 */
async function setup() {
  const t = await evaluatedExam('direct', { outcomes: true });
  const o = t.db.prepare(`SELECT o.id,o.subject_id FROM outcomes o WHERE o.code='M.8.1.1'`).get() as any;
  const day = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE student_id='s1';
    INSERT INTO student_entities(id,first_name,last_name,normalized_name,status) VALUES('s2','EFE','KAYA','efe kaya','ACTIVE');
    INSERT INTO student_enrollments(id,student_id,institution_id,season_id,class_id,student_number,grade_level,section,status) VALUES('enr2','s2','school','season','c8a','102',8,'A','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('turk','TEACHER','Türkçe Öğretmeni','u','u',1,'school'),('mgr','INSTITUTION_MANAGER','Müdür','u','u',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','${o.subject_id}','SUBJECT',1),('ta2','turk','school','season','c8a','sub_tur','SUBJECT',1);
    INSERT INTO attendance_period_sessions(id,institution_id,class_id,attendance_date,session_type,period_no,subject_id,status,created_by) VALUES('ls1','school','c8a','${day(2)}','PERIOD',3,'${o.subject_id}','COMPLETED','teacher');
    INSERT INTO attendance_session_outcomes(session_id,outcome_id,created_by) VALUES('ls1','${o.id}','teacher');
    INSERT INTO attendance_period_records(session_id,student_id,attendance_status,recorded_by) VALUES('ls1','s1','ABSENT','teacher'),('ls1','s2','PRESENT','teacher');`);
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const cookies: Record<string, string> = {};
  const as = async (who: string, path: string, method = 'GET', body?: any) => {
    if (!cookies[who]) cookies[who] = (await createSession(t.env, who, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} });
    const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text };
  };
  return { ...t, o, as };
}

describe('Kaçırılan kazanımlar', () => {
  it('knows who missed the lesson and who was there', async () => {
    const t = await setup();
    expect((await missedOutcomes(t.env, 's1')).map((x) => x.code)).toEqual(['M.8.1.1']);
    expect(await missedOutcomes(t.env, 's2')).toEqual([]);
    expect(await missedOutcomes(t.env, 's1', ['sub_tur'])).toEqual([]);
    const p = await lessonPresence(t.env, [{ studentId: 's1', outcomeId: t.o.id }, { studentId: 's2', outcomeId: t.o.id }, { studentId: 's2', outcomeId: 'nope' }]);
    expect(p.get(`s1|${t.o.id}`)?.lesson).toBe('MISSED');
    expect(p.get(`s2|${t.o.id}`)?.lesson).toBe('PRESENT');
    expect(p.get('s2|nope')).toBeUndefined();
  });

  it('the student card shows it to the subject teacher and the manager, not to another subject’s teacher', async () => {
    const t = await setup();
    const own = await t.as('teacher', '/api/v2/cards/student/s1');
    expect(own.status, own.text).toBe(200);
    expect(own.data.missedOutcomes.map((x: any) => x.code)).toEqual(['M.8.1.1']);
    expect((await t.as('mgr', '/api/v2/cards/student/s1')).data.missedOutcomes).toHaveLength(1);
    expect((await t.as('turk', '/api/v2/cards/student/s1')).data.missedOutcomes).toEqual([]);
  });

  it('the teacher gets a make-up suggestion; giving the review task clears it; nothing goes to parents', async () => {
    const t = await setup();
    const m = await t.as('teacher', '/api/school/lesson/makeup');
    expect(m.status, m.text).toBe(200);
    expect(m.data.items).toHaveLength(1);
    expect(m.data.items[0]).toMatchObject({ className: '8/A', outcome: { code: 'M.8.1.1' }, students: [{ id: 's1' }] });
    expect((await t.as('mgr', '/api/school/lesson/makeup')).status).toBe(403);
    const task = await t.as('teacher', '/api/reporting/universe/tasks', 'POST', { outcomeId: t.o.id, studentIds: ['s1'], note: 'Telafi' });
    expect(task.status, task.text).toBe(201);
    expect((await t.as('teacher', '/api/school/lesson/makeup')).data.items).toEqual([]);
    expect(t.db.prepare(`SELECT count(*) c FROM notifications n JOIN users u ON u.id=n.recipient_user_id WHERE u.role='PARENT'`).get()).toEqual({ c: 0 });
  });
});
