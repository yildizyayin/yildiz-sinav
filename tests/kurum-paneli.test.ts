import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { studentsByGrade, teachersBySubject } from '../src/pages/InstitutionPanelV2';

/**
 * Kurum paneli (owner, 15 Dec 2026 test notları): "sağda sistemdeki son sınavlardan ziyade kurumun uyguladığı
 * sınavların listesi olmalı … ana panelde öğretmen sayısını da göstermeli, tıkladığında hangi derste kaç öğretmen var
 * … öğrenci sayısına tıkladığında sınıf sınıf şube şube 5-50, 6-45 … 5lere tıkladığında 5/a 20, 5/b 30".
 * Synthetic data only.
 */
it('groups students by grade then section, and teachers by subject', () => {
  const g = studentsByGrade([{ gradeLevel: 5, name: '5/A', studentCount: 20 }, { gradeLevel: 6, name: '6/A', studentCount: 45 }, { gradeLevel: 5, name: '5/B', studentCount: 30 }]);
  expect(g).toEqual([{ grade: 5, total: 50, sections: [{ name: '5/A', n: 20 }, { name: '5/B', n: 30 }] }, { grade: 6, total: 45, sections: [{ name: '6/A', n: 45 }] }]);
  const t = teachersBySubject([{ name: 'Ayşe', subjects: ['Matematik'] }, { name: 'Can', subjects: ['Matematik', 'Fen Bilimleri'] }, { name: 'Ece', subjects: [] }]);
  expect(t).toEqual([{ subject: 'Matematik', names: ['Ayşe', 'Can'] }, { subject: 'Fen Bilimleri', names: ['Can'] }, { subject: 'Ders atanmamış', names: ['Ece'] }]);
});

it('the home screen lists the exams this institution applied, its teachers with subjects and the licence count', async () => {
  const t = await evaluatedExam('direct');
  try {
    t.db.exec(`CREATE TEMP TABLE tx AS SELECT * FROM exams WHERE id='${t.examId}'; UPDATE tx SET id='other_central',title='Başka kurumların sınavı'; INSERT INTO exams SELECT * FROM tx; SELECT 1 FROM exams WHERE id='${t.examId}';
      INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
      UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
      INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('t2','TEACHER','Deneme Öğretmen','unused','unused',1,'school');
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);
      INSERT INTO institution_license_state(id,institution_id,season_id,licensed_student_limit,licensed_student_count,agreement_status) VALUES('ls1','school','season',500,0,'ACTIVE');`);
    const r = await t.request('/api/v2/institution-dashboard?institutionId=school', 'GET', undefined, 'admin');
    expect(r.response.status, r.text).toBe(200);
    const ids = r.data.recentExams.map((e: any) => e.id);
    expect(ids).toContain(t.examId);
    expect(ids).not.toContain('other_central');
    expect(Number(r.data.recentExams.find((e: any) => e.id === t.examId).participant_count)).toBeGreaterThan(0);
    const mat = t.db.prepare(`SELECT name FROM subjects WHERE id='sub_mat'`).get() as any;
    expect(r.data.teachers).toEqual(expect.arrayContaining([{ id: 'teacher', name: 'Synthetic Teacher', role: 'TEACHER', subjects: [mat.name] }, { id: 't2', name: 'Deneme Öğretmen', role: 'TEACHER', subjects: [] }]));
    expect(r.data.quota).toMatchObject({ limit: 500, used: 1, left: 499 });
    const ui = readFileSync(new URL('../src/pages/InstitutionPanelV2.tsx', import.meta.url), 'utf8');
    expect(ui).toContain('Kurumun sınavları'); expect(ui).not.toContain('>Son sınavlar<');
  } finally { t.db.close(); }
}, 60000);
