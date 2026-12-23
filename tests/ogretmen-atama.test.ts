import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { istanbulToday, planDiff, substituteWindow, syncStaffing } from '../worker/lib/teacher-staffing';

/**
 * Öğretmen atamaları (owner, 1 Dec 2026): many classes and subjects in one save, substitutes for a day / a date range /
 * X lessons, moving a teacher to other classes and a teacher leaving the school. Synthetic data only.
 */
async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO institutions(id,name,code,status) VALUES('other','Other','OTHER','ACTIVE');
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c5a','school','season',5,'A','5/A',1),('c7c','school','season',7,'C','7/C',1),('c9a','school','season',9,'A','9/A',1),('c8a','school','season',8,'A','8/A',1);
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('othermgr','INSTITUTION_MANAGER','O','u','u',1,'other'),
      ('t2','TEACHER','Ayşe Vekil','u','u',1,'school'),('t3','TEACHER','Can Yeni','u','u',1,'school');
    INSERT OR IGNORE INTO subjects(id,code,name,category,active) VALUES('sub_fiz','FIZ','Fizik','FEN',1);`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'othermgr', 'teacher', 't2']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const as = async (who: string, path: string, method = 'GET', body?: any) => { const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} }); const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text }; };
  const active = (user: string) => (t.db.prepare(`SELECT class_id c,coalesce(subject_id,'G') s,role_kind k FROM teacher_assignments WHERE user_id=? AND active=1 ORDER BY class_id,subject_id`).all(user) as any[]).map((r) => `${r.c}:${r.s}${r.k === 'SUBSTITUTE' ? ':V' : ''}`);
  return { ...t, as, active };
}

describe('Öğretmen atamaları — kurallar', () => {
  it('plan diff opens new classes and closes dropped ones', () => {
    expect(planDiff([{ id: 'a', classId: 'c1' }, { id: 'b', classId: 'c2' }], ['c2', 'c3'])).toEqual({ add: ['c3'], close: ['a'] });
  });
  it('substitute windows: today, a range, a lesson count', () => {
    expect(substituteWindow({ mode: 'TODAY' }, '2026-12-01')).toEqual({ startsOn: '2026-12-01', endsOn: '2026-12-01', lessonLimit: null });
    expect(substituteWindow({ mode: 'RANGE', startsOn: '2026-12-02', endsOn: '2026-12-05' }, '2026-12-01')).toEqual({ startsOn: '2026-12-02', endsOn: '2026-12-05', lessonLimit: null });
    expect(substituteWindow({ mode: 'RANGE', startsOn: '2026-12-05', endsOn: '2026-12-02' }, '2026-12-01')).toHaveProperty('error');
    expect(substituteWindow({ mode: 'RANGE', startsOn: '2026-12-01', endsOn: '2027-06-01' }, '2026-12-01')).toHaveProperty('error');
    expect(substituteWindow({ mode: 'LESSONS', lessonLimit: 5 }, '2026-12-01')).toEqual({ startsOn: '2026-12-01', endsOn: null, lessonLimit: 5 });
    expect(substituteWindow({ mode: 'LESSONS', lessonLimit: 0 }, '2026-12-01')).toHaveProperty('error');
    expect(substituteWindow({}, '2026-12-01')).toHaveProperty('error');
  });
});

describe('Öğretmen atamaları — API', () => {
  it('one save gives a teacher Matematik in many classes plus Fizik; a later save moves them', async () => {
    const t = await world();
    const r = await t.as('mgr', '/api/staffing/teacher/teacher/plan', 'POST', { items: [{ subjectId: 'sub_mat', classIds: ['c5a', 'c7c', 'c8a'] }, { subjectId: 'sub_fiz', classIds: ['c9a'] }] });
    expect(r.status, r.text).toBe(200);
    expect(r.data).toMatchObject({ added: 4, closed: 0 });
    expect(t.active('teacher')).toEqual(['c5a:sub_mat', 'c7c:sub_mat', 'c8a:sub_mat', 'c9a:sub_fiz']);

    const moved = await t.as('mgr', '/api/staffing/teacher/teacher/plan', 'POST', { items: [{ subjectId: 'sub_mat', classIds: ['c5a', 'c9a'] }] });
    expect(moved.data).toMatchObject({ added: 1, closed: 2 });
    expect(t.active('teacher')).toEqual(['c5a:sub_mat', 'c9a:sub_fiz', 'c9a:sub_mat']);
    expect((t.db.prepare(`SELECT DISTINCT end_reason r FROM teacher_assignments WHERE user_id='teacher' AND ended_at IS NOT NULL`).all() as any[]).map((x) => x.r)).toEqual(['MOVED']);

    const ov = await t.as('mgr', '/api/staffing/overview');
    expect(ov.status, ov.text).toBe(200);
    expect(ov.data.openSlots.map((s: any) => `${s.className} ${s.subjectName}`).sort()).toEqual(['7/C Matematik', '8/A Matematik'].sort());
    expect(ov.data.teachers.find((x: any) => x.id === 'teacher').assignments).toHaveLength(3);
  });

  it('only the own institution’s manager can plan; teachers cannot', async () => {
    const t = await world();
    expect((await t.as('teacher', '/api/staffing/overview')).status).toBe(403);
    expect((await t.as('othermgr', '/api/staffing/teacher/teacher/plan', 'POST', { items: [{ subjectId: 'sub_mat', classIds: ['c5a'] }] })).status).toBe(404);
    expect((await t.as('mgr', '/api/staffing/teacher/teacher/plan', 'POST', { items: [{ subjectId: 'sub_mat', classIds: ['nope'] }] })).status).toBe(404);
    expect(t.active('teacher')).toEqual([]);
  });

  it('a substitute for today gets the class, the absent teacher keeps it, and it closes the next day', async () => {
    const t = await world();
    await t.as('mgr', '/api/staffing/teacher/teacher/plan', 'POST', { items: [{ subjectId: 'sub_mat', classIds: ['c5a', 'c7c'] }] });
    const ids = (t.db.prepare(`SELECT id FROM teacher_assignments WHERE user_id='teacher' AND class_id='c5a'`).all() as any[]).map((x) => x.id);
    const s = await t.as('mgr', '/api/staffing/substitute', 'POST', { absentUserId: 'teacher', substituteUserId: 't2', assignmentIds: ids, mode: 'TODAY' });
    expect(s.status, s.text).toBe(201);
    expect(t.active('t2')).toEqual(['c5a:sub_mat:V']);
    expect(t.active('teacher')).toEqual(['c5a:sub_mat', 'c7c:sub_mat']);
    const note = t.db.prepare(`SELECT title,body FROM notifications WHERE recipient_user_id='t2' AND type='STAFFING'`).get() as any;
    expect(note.body).toContain('5/A Matematik');
    expect((await t.as('mgr', '/api/staffing/substitute', 'POST', { absentUserId: 'teacher', substituteUserId: 't2', assignmentIds: ids, mode: 'TODAY' })).status).toBe(409);
    expect((await t.as('mgr', '/api/staffing/substitute', 'POST', { absentUserId: 'teacher', substituteUserId: 'teacher', assignmentIds: ids, mode: 'TODAY' })).status).toBe(400);

    const tomorrow = new Date(Date.now() + 86400000);
    await syncStaffing(t.env, istanbulToday(tomorrow));
    expect(t.active('t2')).toEqual([]);
    expect((t.db.prepare(`SELECT end_reason r FROM teacher_assignments WHERE user_id='t2'`).get() as any).r).toBe('EXPIRED');
  });

  it('a future range waits, then opens; an "X ders" substitution closes after the Xth lesson', async () => {
    const t = await world();
    await t.as('mgr', '/api/staffing/teacher/teacher/plan', 'POST', { items: [{ subjectId: 'sub_mat', classIds: ['c5a', 'c7c'] }] });
    const [a5, a7] = ['c5a', 'c7c'].map((c) => (t.db.prepare(`SELECT id FROM teacher_assignments WHERE user_id='teacher' AND class_id=?`).get(c) as any).id);
    const today = istanbulToday(); const plus = (n: number) => istanbulToday(new Date(Date.now() + n * 86400000));
    expect((await t.as('mgr', '/api/staffing/substitute', 'POST', { absentUserId: 'teacher', substituteUserId: 't2', assignmentIds: [a5], mode: 'RANGE', startsOn: plus(2), endsOn: plus(4) })).status).toBe(201);
    expect(t.active('t2')).toEqual([]);
    await syncStaffing(t.env, plus(2));
    expect(t.active('t2')).toEqual(['c5a:sub_mat:V']);
    await syncStaffing(t.env, plus(5));
    expect(t.active('t2')).toEqual([]);

    expect((await t.as('mgr', '/api/staffing/substitute', 'POST', { absentUserId: 'teacher', substituteUserId: 't2', assignmentIds: [a7], mode: 'LESSONS', lessonLimit: 2 })).status).toBe(201);
    t.db.exec(`INSERT INTO attendance_period_sessions(id,institution_id,class_id,attendance_date,session_type,period_no,subject_id,status,created_by) VALUES
      ('ls1','school','c7c','${today}','PERIOD',1,'sub_mat','COMPLETED','t2'),('ls2','school','c7c','${plus(1)}','PERIOD',2,'sub_mat','COMPLETED','t2')`);
    await syncStaffing(t.env, plus(1));
    expect(t.active('t2')).toEqual(['c7c:sub_mat:V']);
    await syncStaffing(t.env, plus(2));
    expect(t.active('t2')).toEqual([]);
    expect((t.db.prepare(`SELECT end_reason r FROM teacher_assignments WHERE user_id='t2' AND class_id='c7c'`).get() as any).r).toBe('LIMIT');
  });

  it('the returning teacher sees what the substitute taught', async () => {
    const t = await world();
    await t.as('mgr', '/api/staffing/teacher/teacher/plan', 'POST', { items: [{ subjectId: 'sub_mat', classIds: ['c5a'] }] });
    const a5 = (t.db.prepare(`SELECT id FROM teacher_assignments WHERE user_id='teacher'`).get() as any).id;
    await t.as('mgr', '/api/staffing/substitute', 'POST', { absentUserId: 'teacher', substituteUserId: 't2', assignmentIds: [a5], mode: 'TODAY' });
    const o = t.db.prepare(`SELECT id FROM outcomes LIMIT 1`).get() as any;
    t.db.exec(`INSERT INTO attendance_period_sessions(id,institution_id,class_id,attendance_date,session_type,period_no,subject_id,status,created_by) VALUES('ls1','school','c5a','${istanbulToday()}','PERIOD',1,'sub_mat','COMPLETED','t2')`);
    if (o) t.db.prepare(`INSERT INTO attendance_session_outcomes(session_id,outcome_id,created_by) VALUES('ls1',?,'t2')`).run(o.id);
    const w = await t.as('teacher', '/api/staffing/while-away');
    expect(w.status, w.text).toBe(200);
    expect(w.data.items[0]).toMatchObject({ substitute: 'Ayşe Vekil', className: '5/A', subjectName: 'Matematik', lessons: 1, ongoing: true });
    expect(w.data.items[0].outcomes).toHaveLength(o ? 1 : 0);
  });

  it('a teacher who leaves is frozen, not deleted; their classes become open slots and can be handed over', async () => {
    const t = await world();
    await t.as('mgr', '/api/staffing/teacher/teacher/plan', 'POST', { items: [{ subjectId: 'sub_mat', classIds: ['c5a', 'c7c'] }, { subjectId: null, classIds: ['c5a'] }] });
    const l = await t.as('mgr', '/api/staffing/teacher/teacher/leave', 'POST', {});
    expect(l.data).toMatchObject({ ok: true, closed: 3 });
    expect(t.db.prepare(`SELECT active FROM users WHERE id='teacher'`).get()).toEqual({ active: 0 });
    expect(t.active('teacher')).toEqual([]);
    expect((await t.as('teacher', '/api/staffing/while-away')).status).toBe(401);

    const ov = await t.as('mgr', '/api/staffing/overview');
    expect(ov.data.openSlots.map((s: any) => `${s.className} ${s.subjectName}`).sort()).toEqual(['5/A Matematik', '5/A Rehberlik', '7/C Matematik']);
    const h = await t.as('mgr', '/api/staffing/handover', 'POST', { slots: ov.data.openSlots.map((s: any) => ({ classId: s.classId, subjectId: s.subjectId, toUserId: s.subjectId ? 't3' : 't2' })) });
    expect(h.data).toMatchObject({ created: 3 });
    expect(t.active('t3')).toEqual(['c5a:sub_mat', 'c7c:sub_mat']);
    expect(t.active('t2')).toEqual(['c5a:G']);
    expect((await t.as('mgr', '/api/staffing/overview')).data.openSlots).toEqual([]);
    expect((await t.as('mgr', '/api/staffing/handover', 'POST', { slots: [{ classId: 'c5a', subjectId: 'sub_mat', toUserId: 'teacher' }] })).status).toBe(404);
  });
});
