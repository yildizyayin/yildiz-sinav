import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * Branş öğretmeni (owner, 16 Dec 2026): "branş öğretmeni tüm evrendeki hikâyeleri görüyor, aslında kendi branşı ile ilgili
 * görmeli … branş öğretmeni dejavu kitaplarına ulaşamasın … sınıf uzay yarışında kazanımlar çıkmıyor … canlı kitaplarda
 * kendi branşındaki kitapları görsün … oyunlarda da sadece kendi branşındakini … oyunu o kazanım için daha önce bu sınıfa
 * vermişse uyarı almalı, tekrar vermek ister misin diye sorsun". Synthetic data only.
 */
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

it('a subject teacher sees stories, books, labs, games and race outcomes of own subject and grade only', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE'`);
    const m8 = t.db.prepare(`SELECT o.id,o.subject_id s,cv.academic_year y FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.code='M.8.1.1'`).get() as any;
    const tr8 = t.db.prepare(`SELECT o.id,o.subject_id s FROM outcomes o WHERE o.grade_level=8 AND o.subject_id<>? LIMIT 1`).get(m8.s) as any;
    expect(tr8).toBeTruthy();
    t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','${m8.s}','SUBJECT',1);
      INSERT INTO video_stories(id,outcome_id,grade_level,title,graph_json,status) VALUES('vs_m','${m8.id}',8,'Matematik hikâyesi','{}','APPROVED'),('vs_t','${tr8.id}',8,'Başka ders hikâyesi','{}','APPROVED');
      INSERT INTO live_books(id,outcome_id,grade_level,title,summary,book_json,rights,status) VALUES('lb_m','${m8.id}',8,'Matematik kitabı','Ö','{}','OWNED','APPROVED'),('lb_t','${tr8.id}',8,'Başka kitap','Ö','{}','OWNED','APPROVED');`);
    const c = t.db.prepare(`INSERT INTO lu_game_contents(id,content_kind,outcome_id,academic_year,grade_level,subject_id,public_json,answer_json,copyright_status,review_status,owner_type,owner_id) VALUES(?,?,?,?,8,?,'{}','{}','OWNED','APPROVED','PLATFORM',NULL)`);
    c.run('g_m', 'PAIRS', m8.id, m8.y, m8.s); c.run('g_t', 'PAIRS', tr8.id, m8.y, tr8.s);

    const stories = await t.request('/api/video-stories', 'GET', undefined, 'teacher');
    expect(stories.response.status, stories.text).toBe(200);
    const sIds = (stories.data.stories || stories.data.items || []).map((x: any) => x.id);
    expect(sIds).toContain('vs_m'); expect(sIds).not.toContain('vs_t');
    const books = await t.request('/api/live-books', 'GET', undefined, 'teacher');
    const bIds = (books.data.books || books.data.items || []).map((x: any) => x.id);
    expect(bIds).toContain('lb_m'); expect(bIds).not.toContain('lb_t');
    const lib = await t.request('/api/reporting/universe/library', 'GET', undefined, 'teacher');
    expect(lib.data.library.map((x: any) => x.outcome.id)).toEqual([m8.id]);
    const race = await t.request(`/api/reporting/universe/outcomes?gradeLevel=8&academicYear=${m8.y}`, 'GET', undefined, 'teacher');
    expect(race.data.outcomes.length).toBeGreaterThan(0);
    expect(race.data.outcomes.every((o: any) => o.academic_year === m8.y)).toBe(true);
    expect(race.data.outcomes.map((o: any) => o.id)).toContain(m8.id);
    expect(race.data.outcomes.map((o: any) => o.id)).not.toContain(tr8.id);
    // the super admin still sees everything
    const all = await t.request('/api/video-stories', 'GET', undefined, 'admin');
    expect((all.data.stories || all.data.items || []).map((x: any) => x.id)).toEqual(expect.arrayContaining(['vs_m', 'vs_t']));
  } finally { t.db.close(); }
}, 60000);

it('the same game for the same outcome to the same class asks before it is given again', async () => {
  const t = await evaluatedExam('direct', { outcomes: true });
  try {
    t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE'`);
    const m8 = t.db.prepare(`SELECT o.id,o.subject_id s,cv.academic_year y FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.code='M.8.1.1'`).get() as any;
    t.db.exec(`UPDATE institution_seasons SET academic_year='${m8.y}' WHERE id='season';
      INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
      UPDATE student_enrollments SET class_id='c8a',grade_level=8 WHERE institution_id='school';
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','${m8.s}','SUBJECT',1);`);
    const body = { classId: 'c8a', outcomeId: m8.id, templateCode: null };
    const first = await t.request('/api/reporting/universe/tasks', 'POST', body, 'teacher');
    expect(first.response.status, first.text).toBe(201);
    const again = await t.request('/api/reporting/universe/tasks', 'POST', body, 'teacher');
    expect(again.response.status).toBe(409);
    expect(again.data.error.code).toBe('ALREADY_GIVEN');
    expect(again.data.error.message).toContain('Tekrar vermek ister misiniz?');
    const yes = await t.request('/api/reporting/universe/tasks', 'POST', { ...body, confirmRepeat: true }, 'teacher');
    expect(yes.response.status, yes.text).toBe(201);
    expect(src('src/pages/UniverseTasksStaff.tsx')).toContain("e?.code === 'ALREADY_GIVEN'");
  } finally { t.db.close(); }
}, 60000);

it('Dejavu books are not in the subject teacher’s menu or route', () => {
  const nav = src('src/components/Layout.tsx'), app = src('src/App.tsx');
  // every teacher menu block ends where the guidance block begins; Dejavu may appear only in guidance blocks
  const blocks = [...nav.matchAll(/\n  (TEACHER|GUIDANCE_TEACHER): \[/g)].map((m) => ({ role: m[1], at: m.index! }));
  const teacherParts = blocks.filter((b) => b.role === 'TEACHER').map((b) => nav.slice(b.at, (blocks.find((x) => x.at > b.at) || { at: nav.length }).at));
  expect(teacherParts.length).toBeGreaterThanOrEqual(2);
  for (const part of teacherParts) expect(part).not.toContain("to:'/dejavu'");
  // owner (16 Dec 2026): Dejavu is the institution manager's and the super admin's only — not the guidance teacher's either
  for (const part of blocks.map((b) => nav.slice(b.at, (blocks.find((x) => x.at > b.at) || { at: nav.length }).at))) expect(part).not.toMatch(/to: ?'\/dejavu'/);
  expect(nav).toContain("to:'/dejavu'");
  expect(app).toContain("path=\"dejavu\" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}");
});
