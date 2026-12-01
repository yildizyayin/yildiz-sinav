import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { stageOf } from '../worker/lib/teacher-referrals';

/**
 * Öğretmenin rehbere bildirimi (owner, 1 Dec 2026): a teacher-like form with topic, priority, observation and request;
 * stage tracking; only the guidance teacher and the manager see it; the counsellor's notes never reach the teacher.
 * Synthetic data only.
 */
async function setup() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8-A'),('c8b','school','season',8,'B','8-B');
    UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
    INSERT INTO student_entities(id,first_name,last_name,normalized_name,status) VALUES('s2','AYSE','KAYA','AYSE KAYA','ACTIVE');
    INSERT INTO student_enrollments(id,student_id,institution_id,season_id,class_id,student_number,grade_level,section,status) VALUES('enr2','s2','school','season','c8b','102',8,'B','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('gt','GUIDANCE_TEACHER','Rehber A','u','u',1,'school'),('mgr','INSTITUTION_MANAGER','Müdür','u','u',1,'school'),('t2','TEACHER','Öğretmen İki','u','u',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('g1','gt','school','season','c8a',NULL,'GUIDANCE',1),('a1','teacher','school','season','c8a','sub_mat','SUBJECT',1),('a2','t2','school','season','c8b','sub_tur','SUBJECT',1);`);
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const cookies: Record<string, string> = {};
  const as = async (who: string, path: string, method = 'GET', body?: any) => {
    if (!cookies[who]) cookies[who] = (await createSession(t.env, who, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const res = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} });
    const text = await res.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: res.status, data, text };
  };
  return { ...t, as };
}
const good = { studentId: 's1', topic: 'BEHAVIOR', priority: 'HIGH', request: 'MEET_STUDENT', observation: 'Son iki haftadır derste başını kaldırmıyor, ödev getirmiyor.' };

describe('Rehbere bildir (öğretmen)', () => {
  it('stages follow the counsellor’s work', () => {
    expect(stageOf({ status: 'NEW' })).toBe('SENT');
    expect(stageOf({ status: 'SEEN' })).toBe('RECEIVED');
    expect(stageOf({ status: 'SEEN', met: 1 })).toBe('MET');
    expect(stageOf({ status: 'SEEN', met_at: '2026-12-01' })).toBe('MET');
    expect(stageOf({ status: 'CLOSED', met: 1 })).toBe('CLOSED');
  });

  it('a teacher reports a student of their own class; the counsellor sees topic, priority and request', async () => {
    const t = await setup();
    const mine = await t.as('teacher', '/api/guidance-center/referrals');
    expect(mine.status, mine.text).toBe(200);
    expect(mine.data.students.map((s: any) => s.id)).toEqual(['s1']);
    expect((await t.as('teacher', '/api/guidance-center/referrals', 'POST', { ...good, topic: 'X' })).status).toBe(400);
    expect((await t.as('teacher', '/api/guidance-center/referrals', 'POST', { ...good, observation: 'kısa' })).status).toBe(400);
    expect((await t.as('teacher', '/api/guidance-center/referrals', 'POST', { ...good, studentId: 's2' })).status).toBe(403);
    const r = await t.as('teacher', '/api/guidance-center/referrals', 'POST', good);
    expect(r.status, r.text).toBe(201);
    expect(r.data).toMatchObject({ urgent: false, counselors: 1 });
    expect(t.db.prepare(`SELECT title FROM notifications WHERE recipient_user_id='gt'`).get()).toEqual({ title: 'Öğretmenden bildirim' });
    const inbox = await t.as('gt', '/api/guidance-center/messages');
    expect(inbox.data.messages[0]).toMatchObject({ sender_role: 'TEACHER', referral_topic: 'BEHAVIOR', priority: 'HIGH', request_kind: 'MEET_STUDENT', category: 'WORRY' });
    expect((await t.as('teacher', '/api/guidance-center/referrals')).data.referrals[0]).toMatchObject({ stage: 'SENT', topic: 'BEHAVIOR', student: 'ALI YILMAZ' });
  });

  it('urgent priority is urgent; bullying files under akran zorbalığı', async () => {
    const t = await setup();
    expect((await t.as('teacher', '/api/guidance-center/referrals', 'POST', { ...good, priority: 'URGENT' })).data.urgent).toBe(true);
    await t.as('teacher', '/api/guidance-center/referrals', 'POST', { ...good, topic: 'PEER' });
    expect((t.db.prepare(`SELECT category,urgent FROM guidance_messages WHERE referral_topic='PEER'`).get() as any)).toEqual({ category: 'PEER_BULLYING', urgent: 1 });
  });

  it('the teacher sees stage and reply, never the counsellor’s meeting summary', async () => {
    const t = await setup();
    const id = (await t.as('teacher', '/api/guidance-center/referrals', 'POST', good)).data.id;
    expect((await t.as('teacher', `/api/guidance-center/referrals/${id}/reply`, 'POST', { feedback: 'x' })).status).toBe(403);
    const plan = await t.as('gt', '/api/guidance-center/meetings', 'POST', { studentIds: ['s1'], kind: 'INDIVIDUAL', area: 'ACADEMIC', topic: 'STUDY', scheduledAt: '2026-12-02T10:00', sourceMessageId: id });
    expect(plan.status, plan.text).toBe(201);
    expect((await t.as('teacher', '/api/guidance-center/referrals')).data.referrals[0]).toMatchObject({ stage: 'RECEIVED' });
    expect((await t.as('teacher', '/api/guidance-center/referrals')).data.referrals[0].plannedAt).toBe('2026-12-02T10:00');
    expect((await t.as('gt', `/api/guidance-center/meetings/${plan.data.id}`, 'PATCH', { status: 'DONE', summary: 'GIZLI OZET aile sorunu' })).status).toBe(200);
    const rep = await t.as('gt', `/api/guidance-center/referrals/${id}/reply`, 'POST', { feedback: 'Öğrenciyle görüştüm; derste destek olmanız yeterli.' });
    expect(rep.status, rep.text).toBe(200);
    const seen = await t.as('teacher', '/api/guidance-center/referrals');
    expect(seen.data.referrals[0]).toMatchObject({ stage: 'MET', feedback: 'Öğrenciyle görüştüm; derste destek olmanız yeterli.' });
    expect(seen.text).not.toContain('GIZLI');
    expect(t.db.prepare(`SELECT title FROM notifications WHERE recipient_user_id='teacher' AND type='GUIDANCE_REFERRAL_REPLY'`).get()).toEqual({ title: 'Rehberden dönüş' });
    await t.as('gt', `/api/guidance-center/messages/${id}`, 'PATCH', { status: 'CLOSED' });
    expect((await t.as('teacher', '/api/guidance-center/referrals')).data.referrals[0].stage).toBe('CLOSED');
  });

  it('only the manager sees all teacher referrals; other teachers, parents and students do not', async () => {
    const t = await setup();
    await t.as('teacher', '/api/guidance-center/referrals', 'POST', good);
    const m = await t.as('mgr', '/api/guidance-center/referrals');
    expect(m.data.referrals).toHaveLength(1);
    expect(m.data.referrals[0]).toMatchObject({ teacher: expect.any(String), stage: 'SENT' });
    expect((await t.as('t2', '/api/guidance-center/referrals')).data.referrals).toEqual([]);
    expect((await t.as('parent', '/api/guidance-center/referrals')).status).toBe(403);
    expect((await t.as('stuuser', '/api/guidance-center/referrals')).status).toBe(403);
  });
});
