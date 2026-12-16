import { expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { programYear } from '../worker/lib/program-year';

/**
 * Program yılı (owner, 16 Dec 2026: Sınıf Uzay Yarışı ve Evren görevlerinde kazanım çıkmıyordu — test okulu 2026-2027'de,
 * onaylı programlar 2027-2028'de; karar: "aynı kuralı uygula"). A season with no verified program of its own uses the
 * newest verified program of that grade; a season that has its own uses it; unverified programs are never used.
 */
it('a season without its own verified program uses the newest verified one of the grade', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    const m8 = t.db.prepare(`SELECT o.id,o.subject_id s,cv.academic_year y FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.code='M.8.1.1'`).get() as any;
    const [a, b] = m8.y.split('-').map(Number); const earlier = `${a - 1}-${b - 1}`;
    expect(await programYear(t.env, m8.y, 8)).toBe(m8.y);
    expect(await programYear(t.env, earlier, 8)).toBe(m8.y);
    expect(await programYear(t.env, earlier, 3)).toBe(earlier);            // nothing verified for the grade: unchanged
    t.db.exec(`UPDATE curriculum_versions SET verified=0 WHERE academic_year='${m8.y}' AND grade_level=8`);
    expect(await programYear(t.env, earlier, 8)).toBe(earlier);            // unverified programs are never borrowed
    t.db.exec(`UPDATE curriculum_versions SET verified=1 WHERE academic_year='${m8.y}' AND grade_level=8`);

    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
      UPDATE institution_seasons SET academic_year='${earlier}' WHERE id='season';
      INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
      UPDATE student_enrollments SET class_id='c8a',grade_level=8 WHERE institution_id='school';
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','${m8.s}','SUBJECT',1);`);
    const outs = await t.request('/api/reporting/universe/task-outcomes?classId=c8a', 'GET', undefined, 'teacher');
    expect(outs.response.status, outs.text).toBe(200);
    expect(outs.data.academicYear).toBe(m8.y);
    expect(outs.data.outcomes.map((o: any) => o.id)).toContain(m8.id);
    const task = await t.request('/api/reporting/universe/tasks', 'POST', { classId: 'c8a', outcomeId: m8.id }, 'teacher');
    expect(task.response.status, task.text).toBe(201);
    const race = await t.request('/api/class-race/classes', 'GET', undefined, 'teacher');
    expect(race.data.classes.find((c: any) => c.id === 'c8a').academic_year).toBe(m8.y);
  } finally { t.db.close(); }
}, 60000);
