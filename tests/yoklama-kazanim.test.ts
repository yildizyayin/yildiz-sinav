import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { codeOrder } from '../worker/lib/lesson-flow';

/**
 * Kazanımlı ders yoklaması ve ders akışı (owner, 1 Dec 2026). Synthetic data only.
 */
async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
    UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('teacher2','TEACHER','Başka','u','u',1,'school');
    INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) VALUES
      ('o_mat2','cv8','sub_mat',8,'M.8.1.2','Üslü ifadeler','Üslü ifadeleri karşılaştırır.',1,1),
      ('o_mat10','cv8','sub_mat',8,'M.8.1.10','Kareköklü ifadeler','Karekök kavramını açıklar.',1,1);`);
  const cookies: Record<string, string> = {};
  for (const id of ['teacher', 'teacher2']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const as = async (who: string, path: string, method = 'GET', body?: any) => { const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} }); const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text }; };
  const lesson = (date: string, periodNo: number, outcomeIds: string[] | undefined, status = 'PRESENT') => as('teacher', '/api/school/attendance', 'POST', { classId: 'c8a', date, sessionType: 'PERIOD', periodNo, subjectId: 'sub_mat', records: [{ studentId: 's1', status }], ...(outcomeIds ? { outcomeIds } : {}) });
  return { ...t, as, lesson };
}

describe('Kazanımlı ders yoklaması', () => {
  it('orders outcomes as in the programme', () => {
    expect(['M.8.1.10', 'M.8.1.2', 'M.8.1.1'].sort(codeOrder)).toEqual(['M.8.1.1', 'M.8.1.2', 'M.8.1.10']);
  });

  it('saves the taught outcome with the lesson and tells next time what was done, who missed it and what comes next', async () => {
    const t = await world();
    const first = await t.as('teacher', '/api/school/lesson/context?classId=c8a&date=2026-11-24&periodNo=3');
    expect(first.status, first.text).toBe(200);
    expect(first.data.subjectId).toBe('sub_mat');
    expect(first.data.candidates.map((o: any) => o.code)).toEqual(['M.8.1.1', 'M.8.1.2', 'M.8.1.10']);
    expect(first.data.last).toBeNull();
    expect(first.data.suggestion.next.code).toBe('M.8.1.1');

    const s = await t.lesson('2026-11-24', 3, ['o_mat1'], 'ABSENT');
    expect(s.status, s.text).toBe(200);
    expect(s.data.outcomeCount).toBe(1);

    const next = await t.as('teacher', '/api/school/lesson/context?classId=c8a&date=2026-12-01&periodNo=3');
    expect(next.data.last).toMatchObject({ date: '2026-11-24', periodNo: 3 });
    expect(next.data.last.outcomes.map((o: any) => o.code)).toEqual(['M.8.1.1']);
    expect(next.data.last.absent).toEqual([{ id: 's1', name: 'ALI YILMAZ' }]);
    expect(next.data.suggestion).toMatchObject({ continue: ['o_mat1'], next: { code: 'M.8.1.2' } });
    expect(next.data.coverage).toEqual({ taught: 1, total: 3 });

    // the teacher's usual Tuesday lesson is learned from last week's attendance
    const day = await t.as('teacher', '/api/school/lesson/my-day?date=2026-12-01');
    expect(day.status, day.text).toBe(200);
    expect(day.data.lessons).toEqual([{ periodNo: 3, classId: 'c8a', className: '8/A', gradeLevel: 8, subjectId: 'sub_mat', subject: expect.any(String), seenWeeks: 1, taken: false }]);
    expect(day.data.classes.map((c: any) => c.className)).toEqual(['8/A']);
  });

  it('refuses an outcome of another subject or grade and saves nothing; old clients without outcomes still work', async () => {
    const t = await world();
    const wrong = await t.lesson('2026-11-25', 1, ['o_tur1']);
    expect(wrong.status).toBe(400);
    expect((t.db.prepare(`SELECT count(*) n FROM attendance_period_sessions WHERE attendance_date='2026-11-25'`).get() as any).n).toBe(0);
    expect((await t.lesson('2026-11-25', 1, ['o_mat1', 'o_mat2', 'o_mat10', 'o_mat1', 'x', 'y'])).status).toBe(400);
    const plain = await t.lesson('2026-11-25', 2, undefined);
    expect(plain.status, plain.text).toBe(200);
    expect(plain.data.outcomeCount).toBeNull();
    expect((await t.as('teacher2', '/api/school/lesson/context?classId=c8a&date=2026-12-01')).status).toBe(403);
  });
});
