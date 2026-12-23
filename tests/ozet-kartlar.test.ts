import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';

/**
 * Özet kartları (owner, 30 Nov 2026): a short summary with Nibiru's suggestions when a student, a class (şube), a grade
 * level or a teacher is clicked — the manager sees the school, a branch teacher only the own subject, the guidance
 * teacher the guidance file. Synthetic data only.
 */
async function world() {
  const t = await evaluatedExam('direct', { outcomes: true });
  t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
    UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('rehber','GUIDANCE_TEACHER','Rehber','u','u',1,'school'),('teacher2','TEACHER','Başka','u','u',1,'school');
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1),('ta2','rehber','school','season','c8a',NULL,'GUIDANCE',1);`);
  await t.request(`/api/platform/exam-center/${t.examId}/freeze`, 'POST'); await t.request(`/api/platform/exam-center/${t.examId}/publish`, 'POST');
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'rehber', 'teacher', 'teacher2', 'parent']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const as = async (who: string, path: string) => {
    const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com' } }), t.env, { waitUntil() {} });
    const text = await res.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: res.status, text, data };
  };
  return { ...t, as };
}

describe('Özet kartları', () => {
  it('student: the manager sees all, the branch teacher only the own subject, the guidance teacher the guidance file', async () => {
    const t = await world();
    const m = await t.as('mgr', '/api/v2/cards/student/s1');
    expect(m.status, m.text).toBe(200);
    expect(m.data.student).toMatchObject({ name: 'ALI YILMAZ', className: '8/A', gradeLevel: 8 });
    expect(m.data.view).toMatchObject({ restricted: false, guidance: 'FLAG' });
    expect(m.data.exams.length).toBe(1);
    expect(m.data.guidance).toEqual({ following: false });
    expect(m.data.flags.parentAccount).toBe(true);
    expect(m.data.suggestions.length).toBeGreaterThan(0);
    expect(m.data.suggestions.length).toBeLessThanOrEqual(3);
    expect(m.data.subjects.length).toBeGreaterThan(1);

    const b = await t.as('teacher', '/api/v2/cards/student/s1');
    expect(b.status, b.text).toBe(200);
    expect(b.data.view.restricted).toBe(true);
    expect(b.data.guidance).toBeNull();
    expect(b.data.subjects.length).toBe(1);
    expect(b.data.outcomes.every((o: any) => o.code.startsWith('M.'))).toBe(true);

    const g = await t.as('rehber', '/api/v2/cards/student/s1');
    expect(g.status, g.text).toBe(200);
    expect(g.data.view).toMatchObject({ restricted: false, guidance: 'FULL' });
    expect(g.data.guidance).toMatchObject({ following: false, meetings: 0, to: '/rehberlik/ogrenciler/s1' });

    expect((await t.as('teacher2', '/api/v2/cards/student/s1')).status).toBe(403);
    expect((await t.as('parent', '/api/v2/cards/student/s1')).status).toBe(403);
  });

  it('class, grade and teacher summaries follow the same rules', async () => {
    const t = await world();
    const c = await t.as('mgr', '/api/v2/cards/class/c8a');
    expect(c.status, c.text).toBe(200);
    expect(c.data.class).toMatchObject({ name: '8/A', studentCount: 1, gradeLevel: 8 });
    expect(c.data.students.map((s: any) => s.id)).toEqual(['s1']);
    expect(typeof c.data.success).toBe('number');
    const ct = await t.as('teacher', '/api/v2/cards/class/c8a');
    expect(ct.data.view.restricted).toBe(true);
    expect(ct.data.subjects.length).toBe(1);
    expect((await t.as('teacher2', '/api/v2/cards/class/c8a')).status).toBe(403);

    const gr = await t.as('mgr', '/api/v2/cards/grade/8');
    expect(gr.status, gr.text).toBe(200);
    expect(gr.data.classes.map((x: any) => x.name)).toEqual(['8/A']);
    expect((await t.as('teacher', '/api/v2/cards/grade/8')).status).toBe(403);

    const self = await t.as('teacher', '/api/v2/cards/teacher/teacher');
    expect(self.status, self.text).toBe(200);
    expect(self.data.self).toBe(true);
    expect(self.data.lessons.map((l: any) => l.className)).toEqual(['8/A']);
    expect(self.data.lessons[0].points.length).toBe(1);
    expect((await t.as('mgr', '/api/v2/cards/teacher/teacher')).data.self).toBe(false);
    expect((await t.as('teacher2', '/api/v2/cards/teacher/teacher')).status).toBe(403);
  });
});
