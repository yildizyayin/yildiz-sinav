import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { similarity, suggestions } from '../worker/lib/video-story-outcomes';

/**
 * Videolu Hikâye ↔ kazanım by academic year (owner, 1 Dec 2026: "müfredat değişirse … 5'in birinci kazanımı 5'in 7'nci
 * kazanımı olursa ya da 7. sınıf kazanımı olursa … videoları ona uydurabilir miyiz?"). The video stays; the link moves,
 * confirmed by the editor; students and the karne follow the link. Synthetic data only.
 */
const story = JSON.parse(readFileSync(new URL('../data/video-stories/fb511-gunes.json', import.meta.url), 'utf8'));

async function setup() {
  const t = await evaluatedExam('direct', { outcomes: true });
  t.db.exec(`UPDATE platform_features SET enabled_default=1 WHERE feature_key='LEARNING_UNIVERSE';
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name) VALUES('c8a','school','season',8,'A','8/A');
    UPDATE student_enrollments SET class_id='c8a' WHERE id='enr1';
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);`);
  const o = t.db.prepare(`SELECT id FROM outcomes WHERE code='M.8.1.1'`).get() as any;
  t.db.prepare(`INSERT INTO video_stories(id,outcome_id,grade_level,title,summary,graph_json,rights,status) VALUES(?,?,8,?,?,?,'OWNED','REVIEW')`)
    .run(story.id, o.id, story.title, story.summary, JSON.stringify({ ...story.graph, note: story.note }));
  return { t, o };
}


it('suggests the closest outcome of a new program: the same code first, then the closest wording', () => {
  expect(similarity('Güneş’in yapısı ve dönme hareketi ile ilgili bilgi toplayabilme', 'Güneş’in yapısını ve dönmesini açıklar')).toBeGreaterThan(.3);
  expect(similarity('Güneş’in yapısı ve dönme hareketi', 'Kuvvetin büyüklüğünü ölçebilme')).toBe(0);
});

it('a story moves to another grade in a new program only after the editor confirms; the karne follows', async () => {
  const { t, o } = await setup();
  try {
    t.db.exec(`UPDATE video_stories SET status='APPROVED';
      INSERT INTO curriculum_versions(id,academic_year,grade_level,program_version,verified,program_code,authority) VALUES('cvnew','2030-2031',7,'MAARIF-2030',1,'SCHOOL','MEB');
      INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) SELECT 'o_new','cvnew',subject_id,7,'M.7.3.2',topic,title,1,1 FROM outcomes WHERE id='${o.id}';
      INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,title,official,active) SELECT 'o_far','cvnew',subject_id,7,'M.7.9.9','x','Olasılık deneylerini yorumlar',1,1 FROM outcomes WHERE id='${o.id}';`);
    t.db.prepare(`INSERT INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,flow,story_id,origin) VALUES('nol_hw','s1','school','season',?,'WEAK_OUTCOME','FEN',?,'ASSIGNMENT')`).run(o.id, story.id);   // the teacher's story homework (owner, 16 Dec 2026)
    // not linked yet: it stays where it was made (8th grade)
    expect((await t.request('/api/video-stories', 'GET', undefined, 'stuuser')).data.stories.map((s: any) => s.id)).toEqual([story.id]);
    // the editor sees the new program's suggestions; the same wording comes first
    const g = await t.request(`/api/video-stories/${story.id}/outcomes?academicYear=2030-2031`, 'GET', undefined, 'admin');
    expect(g.response.status, g.text).toBe(200);
    expect(g.data.suggestions[0]).toMatchObject({ id: 'o_new', code: 'M.7.3.2', grade_level: 7 });
    expect(g.data.suggestions.some((x: any) => x.id === 'o_far')).toBe(false);
    expect((await t.request(`/api/video-stories/${story.id}/outcomes`, 'POST', { academicYear: '2030-2031', outcomeId: 'o_new' }, 'teacher')).response.status).toBe(403);
    expect((await t.request(`/api/video-stories/${story.id}/outcomes`, 'POST', { academicYear: '2030-2031', outcomeId: o.id }, 'admin')).response.status).toBe(400);  // not in that program
    // the old year keeps its own link, the new year gets the new one
    const yr = (t.db.prepare(`SELECT cv.academic_year y FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE o.id=?`).get(o.id) as any).y;
    expect((await t.request(`/api/video-stories/${story.id}/outcomes`, 'POST', { academicYear: yr, outcomeId: o.id }, 'admin')).data.status).toBe('CONFIRMED');
    expect((await t.request(`/api/video-stories/${story.id}/outcomes`, 'POST', { academicYear: '2030-2031', outcomeId: 'o_new', relation: 'EQUIVALENT' }, 'admin')).data.status).toBe('CONFIRMED');
    // the 8th grader of the old year still sees it; move the student into a 7th grade season of the new program
    expect((await t.request('/api/video-stories', 'GET', undefined, 'stuuser')).data.stories).toHaveLength(1);
    t.db.exec(`INSERT INTO institution_seasons(id,institution_id,academic_year,status) VALUES('s2030','school','2030-2031','ACTIVE');
      UPDATE institution_seasons SET status='ARCHIVED' WHERE id='season';
      UPDATE student_enrollments SET season_id='s2030',grade_level=7 WHERE id='enr1';`);
    const list = (await t.request('/api/video-stories', 'GET', undefined, 'stuuser')).data.stories;
    expect(list.map((s: any) => [s.id, s.gradeLevel, s.outcome.code])).toEqual([[story.id, 7, 'M.7.3.2']]);
    // a viewing now counts for the new outcome
    const run = (await t.request(`/api/video-stories/${story.id}/runs`, 'POST', {}, 'stuuser')).data.runId;
    await t.request(`/api/video-stories/runs/${run}/check`, 'POST', { cueId: 'c1', response: { answer: 'B' } }, 'stuuser');
    await t.request(`/api/video-stories/runs/${run}/finish`, 'POST', {}, 'stuuser');
    expect(t.db.prepare(`SELECT outcome_id FROM lu_sessions WHERE student_id='s1'`).all()).toEqual([{ outcome_id: 'o_new' }]);
    // a rejected suggestion is kept as a decision and never shown
    expect((await t.request(`/api/video-stories/${story.id}/outcomes`, 'POST', { academicYear: '2030-2031', outcomeId: 'o_far', reject: true }, 'admin')).data.status).toBe('REJECTED');
  } finally { t.db.close(); }
});
