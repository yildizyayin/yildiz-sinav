import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { parentMessage } from '../worker/lib/attendance-approval';

/**
 * Yoklama onayı ve veliye bildirim (owner, 1 Dec 2026): a teacher's attendance waits for the manager; on approval
 * only the parents of absent or late students are told, once. Synthetic data only.
 */
async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO institutions(id,name,code,status) VALUES('other','Other','OTHER','ACTIVE');
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
    UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
    INSERT INTO student_entities(id,first_name,last_name,normalized_name,status) VALUES('s2','EFE','KAYA','efe kaya','ACTIVE');
    INSERT INTO student_enrollments(id,student_id,institution_id,season_id,class_id,student_number,grade_level,section,status) VALUES('enr2','s2','school','season','c8a','102',8,'A','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('othermgr','INSTITUTION_MANAGER','O','u','u',1,'other'),('parent2','PARENT','Veli 2','u','u',1,'school');
    INSERT INTO parent_student_links(id,parent_user_id,student_id,relationship,active) VALUES('pl2','parent2','s2','Veli',1);
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'othermgr', 'teacher']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const as = async (who: string, path: string, method = 'GET', body?: any) => { const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} }); const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text }; };
  const take = (who: string, records: any[], extra: any = {}) => as(who, '/api/school/attendance', 'POST', { classId: 'c8a', date: '2026-12-01', sessionType: 'PERIOD', periodNo: 3, subjectId: 'sub_mat', records, ...extra });
  const notes = () => t.db.prepare(`SELECT recipient_user_id r,title,body FROM notifications WHERE type='ATTENDANCE' ORDER BY recipient_user_id`).all() as any[];
  return { ...t, as, take, notes };
}

describe('Yoklama onayı', () => {
  it('a teacher’s attendance waits; on approval only the absent student’s parent is told, once', async () => {
    const t = await world();
    const s = await t.take('teacher', [{ studentId: 's1', status: 'ABSENT' }, { studentId: 's2', status: 'PRESENT' }]);
    expect(s.status, s.text).toBe(200);
    expect(s.data).toMatchObject({ approval: 'PENDING', notified: 0 });
    expect(t.notes()).toEqual([]);

    const list = await t.as('mgr', '/api/school/attendance/approvals');
    expect(list.data.pending).toHaveLength(1);
    expect(list.data.pending[0]).toMatchObject({ className: '8/A', periodNo: 3, absent: 1, late: 0, total: 2 });
    expect((await t.as('teacher', '/api/school/attendance/approvals')).status).toBe(403);
    expect((await t.as('othermgr', '/api/school/attendance/approvals', 'POST', { sessionIds: [list.data.pending[0].sessionId], action: 'APPROVE' })).data.decided).toBe(0);

    const ok = await t.as('mgr', '/api/school/attendance/approvals', 'POST', { sessionIds: [list.data.pending[0].sessionId], action: 'APPROVE' });
    expect(ok.data).toMatchObject({ decided: 1, notified: 1 });
    const n = t.notes();
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ r: 'parent', title: 'Yoklama bilgisi' });
    expect(n[0].body).toMatch(/^ALI YILMAZ .*3\. ders .*derste yoktu\.$/);

    // a correction goes back to the queue; re-approval does not tell the same parent again, a new late one is told
    await t.take('teacher', [{ studentId: 's1', status: 'ABSENT' }, { studentId: 's2', status: 'LATE', minutesLate: 10 }], { correctionReason: 'Efe geç geldi' });
    const again = await t.as('mgr', '/api/school/attendance/approvals');
    await t.as('mgr', '/api/school/attendance/approvals', 'POST', { sessionIds: again.data.pending.map((p: any) => p.sessionId), action: 'APPROVE' });
    expect(t.notes().map((x) => x.r)).toEqual(['parent', 'parent2']);
    expect(t.notes()[1].body).toContain('10 dakika geç kaldı');
  });

  it('a manager’s own attendance is approved at once; a returned attendance tells the teacher why', async () => {
    const t = await world();
    const m = await t.take('mgr', [{ studentId: 's1', status: 'ABSENT' }, { studentId: 's2', status: 'PRESENT' }]);
    expect(m.data).toMatchObject({ approval: 'APPROVED', notified: 1 });

    const s = await t.as('teacher', '/api/school/attendance', 'POST', { classId: 'c8a', date: '2026-12-02', sessionType: 'PERIOD', periodNo: 1, subjectId: 'sub_mat', records: [{ studentId: 's1', status: 'ABSENT' }, { studentId: 's2', status: 'PRESENT' }] });
    expect(s.data.approval).toBe('PENDING');
    const id = (await t.as('mgr', '/api/school/attendance/approvals')).data.pending[0].sessionId;
    expect((await t.as('mgr', '/api/school/attendance/approvals', 'POST', { sessionIds: [id], action: 'REJECT' })).status).toBe(400);
    const back = await t.as('mgr', '/api/school/attendance/approvals', 'POST', { sessionIds: [id], action: 'REJECT', note: 'Ali bugün raporlu, düzeltin.' });
    expect(back.data).toMatchObject({ decided: 1, notified: 0 });
    const tn = t.db.prepare(`SELECT title,body FROM notifications WHERE recipient_user_id='teacher' AND type='ATTENDANCE_RETURNED'`).get() as any;
    expect(tn.body).toContain('Ali bugün raporlu');
    const view = await t.as('teacher', `/api/school/attendance?classId=c8a&date=2026-12-02&sessionType=PERIOD&periodNo=1`);
    expect(view.data.approval).toMatchObject({ status: 'REJECTED', note: 'Ali bugün raporlu, düzeltin.' });
  });

  it('writes plain sentences for daily and lesson attendance', () => {
    const st = { first_name: 'Elif', last_name: 'Arslan' };
    expect(parentMessage({ ...st, attendance_status: 'ABSENT' }, { attendance_date: '2026-12-01', session_type: 'DAILY', period_no: 0 })).toBe('Elif Arslan 1 Aralık Salı okulda yoktu.');
    expect(parentMessage({ ...st, attendance_status: 'LATE', minutes_late: 15 }, { attendance_date: '2026-12-01', session_type: 'PERIOD', period_no: 3, subject: 'Matematik' })).toBe('Elif Arslan 1 Aralık Salı, 3. ders (Matematik) derse 15 dakika geç kaldı.');
  });
});
