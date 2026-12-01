import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';
import { istanbulToday, readSchedule, scheduleText, sessionDates } from '../worker/lib/support-schedule';

/**
 * Etüt takvimi (owner, 1 Dec 2026): a support group meets weekly, shows in its teacher's, the manager's, its students'
 * and their parents' calendars, the teacher takes attendance, the manager sees attendance and the outcome before/after.
 * Synthetic data only.
 */
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const iso = (d: string) => { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); return w === 0 ? 7 : w; };

describe('Etüt takvimi — kurallar', () => {
  it('reads a weekly day and time', () => {
    expect(readSchedule({})).toBeNull();
    expect(readSchedule({ weekday: 8, startTime: '15:30' })).toHaveProperty('error');
    expect(readSchedule({ weekday: 2, startTime: '23:30' })).toHaveProperty('error');
    expect(readSchedule({ weekday: 2, startTime: '15:30', duration: 5 })).toHaveProperty('error');
    expect(readSchedule({ weekday: 2, startTime: '15:30', startsOn: '2026-12-10', endsOn: '2026-12-01' })).toHaveProperty('error');
    expect(readSchedule({ weekday: 2, startTime: '15:30', place: ' Etüt sınıfı ' }, '2026-12-01')).toEqual({ weekday: 2, startTime: '15:30', duration: 40, startsOn: '2026-12-01', endsOn: null, place: 'Etüt sınıfı' });
    expect(scheduleText({ weekday: 2, start_time: '15:30', duration_minutes: 40, place: 'B-12' })).toBe('Salı 15.30 · 40 dk · B-12');
  });
  it('lists meeting days inside its dates', () => {
    const g = { weekday: 2, starts_on: '2026-12-01', ends_on: '2026-12-22' };
    expect(sessionDates(g, '2026-11-01', '2027-01-31')).toEqual(['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-22']);
    expect(sessionDates({ ...g, closed_at: '2026-12-10 09:00:00' }, '2026-11-01', '2027-01-31')).toEqual(['2026-12-01', '2026-12-08']);
    expect(sessionDates({ weekday: null, starts_on: null, ends_on: null }, '2026-11-01', '2026-12-31')).toEqual([]);
  });
});

async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('t2','TEACHER','Başka Öğretmen','u','u',1,'school');
    INSERT INTO student_entities(id,first_name,last_name,normalized_name,status) VALUES('s2','AYŞE','KAYA','ayse kaya','ACTIVE');
    INSERT INTO student_enrollments(id,student_id,institution_id,season_id,student_number,grade_level,section,status) VALUES('enr2','s2','school','season','102',8,'A','ACTIVE');
    INSERT INTO exams(id,owner_type,institution_id,academic_year,title,exam_type,grade_level,status,sponsor_mode,created_by,exam_date) VALUES('xs1','INSTITUTION','school','2026-2027','Önce','STANDARD',8,'ACTIVE','ADMIN_SPONSORED','admin',date('now','-30 days'));
    DELETE FROM outcome_results WHERE student_id IN ('s1','s2');
    INSERT INTO outcome_results(id,student_id,exam_id,outcome_id,evidence_count,correct_count,success_rate,mastery_status) VALUES('r1','s1','xs1','o_mat1',4,1,0.25,'DEVELOPING'),('r2','s2','xs1','o_mat1',4,1,0.25,'DEVELOPING');`);
  const cookies: Record<string, string> = {};
  const as = async (who: string, path: string, method = 'GET', body?: any) => {
    if (!cookies[who]) cookies[who] = (await createSession(t.env, who, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} });
    const text = await res.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: res.status, text, data };
  };
  const today = istanbulToday();
  const start = plus(today, -14);
  const c = await as('mgr', '/api/v2/support/groups', 'POST', { title: 'Üslü ifadeler etüdü', kind: 'ETUT', outcomeId: 'o_mat1', teacherUserId: 'teacher', studentIds: ['s1', 's2'], weekday: iso(today), startTime: '15:30', duration: 40, place: 'B-12' });
  t.db.prepare(`UPDATE support_groups SET starts_on=?,created_at=datetime('now','-20 days') WHERE id=?`).run(start, c.data.id);
  return { ...t, as, gid: c.data.id, today, start, created: c };
}

describe('Etüt takvimi — akış', () => {
  it('a group with a day and time shows in the right calendars only', async () => {
    const t = await world();
    expect(t.created.status, t.created.text).toBe(201);
    const q = `/api/calendar?from=${t.today}&to=${plus(t.today, 1)}`;
    for (const who of ['teacher', 'mgr', 'stuuser', 'parent']) {
      const r = await t.as(who, q);
      expect(r.status, `${who} ${r.text}`).toBe(200);
      expect(r.data.events.filter((e: any) => e.source === 'SUPPORT').map((e: any) => e.title), who).toEqual(['Etüt: Üslü ifadeler etüdü']);
    }
    expect((await t.as('t2', q)).data.events.filter((e: any) => e.source === 'SUPPORT')).toEqual([]);
    const ev = (await t.as('teacher', q)).data.events.find((e: any) => e.source === 'SUPPORT');
    expect(new Date(ev.starts_at).toISOString()).toBe(new Date(`${t.today}T15:30:00+03:00`).toISOString());
  });

  it('the group’s teacher takes attendance; the manager sees attendance and the outcome before and after', async () => {
    const t = await world();
    const mine = await t.as('teacher', '/api/v2/etut/mine');
    expect(mine.status, mine.text).toBe(200);
    expect(mine.data.groups[0]).toMatchObject({ title: 'Üslü ifadeler etüdü', today: true, day: t.today, schedule: expect.stringContaining('15.30') });
    expect(mine.data.groups[0].pastDays).toEqual([t.today, plus(t.today, -7), t.start]);
    expect((await t.as('t2', `/api/v2/etut/${t.gid}/attendance`, 'POST', { date: t.today, present: ['s1'] })).status).toBe(404);
    expect((await t.as('teacher', `/api/v2/etut/${t.gid}/attendance`, 'POST', { date: plus(t.today, 7), present: [] })).status).toBe(400);
    expect((await t.as('teacher', `/api/v2/etut/${t.gid}/attendance`, 'POST', { date: plus(t.today, -1), present: [] })).status).toBe(400);
    expect((await t.as('teacher', `/api/v2/etut/${t.gid}/attendance`, 'POST', { date: t.today, present: ['s9'] })).status).toBe(400);
    const a = await t.as('teacher', `/api/v2/etut/${t.gid}/attendance`, 'POST', { date: t.today, present: ['s1'] });
    expect(a.data).toMatchObject({ present: 1, absent: 1 });
    await t.as('teacher', `/api/v2/etut/${t.gid}/attendance`, 'POST', { date: plus(t.today, -7), present: ['s1', 's2'] });
    t.db.exec(`INSERT INTO exams(id,owner_type,institution_id,academic_year,title,exam_type,grade_level,status,sponsor_mode,created_by,exam_date) VALUES('xs2','INSTITUTION','school','2026-2027','Sonra','STANDARD',8,'ACTIVE','ADMIN_SPONSORED','admin',date('now','-1 days'));
      INSERT INTO outcome_results(id,student_id,exam_id,outcome_id,evidence_count,correct_count,success_rate,mastery_status) VALUES('r3','s1','xs2','o_mat1',4,3,0.75,'STRONG'),('r4','s2','xs2','o_mat1',4,2,0.5,'DEVELOPING');`);
    const g = (await t.as('mgr', '/api/v2/support/groups')).data.groups[0];
    expect(g).toMatchObject({ weekday: iso(t.today), startTime: '15:30', place: 'B-12', report: { sessions: 2, attendanceRate: 75, outcomeBefore: 25, outcomeAfter: 63 } });
    expect((await t.as('teacher', '/api/v2/etut/mine')).data.groups[0].students.map((s: any) => [s.id, s.present])).toEqual([['s1', true], ['s2', false]]);
  });

  it('the manager gives an old group a day and time', async () => {
    const t = await world();
    const old = await t.as('mgr', '/api/v2/support/groups', 'POST', { title: 'Eski grup', kind: 'KURS', studentIds: ['s1'], schedule: 'Cuma öğleden sonra' });
    expect((await t.as('mgr', `/api/v2/support/groups/${old.data.id}/schedule`, 'POST', { weekday: 9 })).status).toBe(400);
    expect((await t.as('teacher', `/api/v2/support/groups/${old.data.id}/schedule`, 'POST', { weekday: 5, startTime: '14:00' })).status).toBe(403);
    expect((await t.as('mgr', `/api/v2/support/groups/${old.data.id}/schedule`, 'POST', { weekday: 5, startTime: '14:00', teacherUserId: 't2' })).status).toBe(200);
    expect(t.db.prepare(`SELECT schedule_text,teacher_user_id FROM support_groups WHERE id=?`).get(old.data.id)).toEqual({ schedule_text: 'Cuma 14.00 · 40 dk', teacher_user_id: 't2' });
  });
});
