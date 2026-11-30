import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';

/** Onay önerisi listesi: codes → question ids still in review; nothing is approved or changed. Synthetic data only. */
async function world() {
  const t = await evaluatedExam('direct');
  const opts = `'[{"label":"A","text":"a"},{"label":"B","text":"b"},{"label":"C","text":"c"},{"label":"D","text":"d"}]'`;
  t.db.exec(`INSERT INTO question_bank(id,grade_level,subject_id,stem_text,options_json,correct_answer,solution_text,review_status,origin_kind,copyright_status) VALUES
      ('la1',5,'sub_tur','Liste sorusu bir.',${opts},'A','Çözüm.','REVIEW','AI_GENERATED','OWNED'),
      ('la2',5,'sub_tur','Liste sorusu iki.',${opts},'B','Çözüm.','APPROVED','AI_GENERATED','OWNED'),
      ('la3',5,'sub_tur','Liste sorusu üç.',${opts},'C','Çözüm.','REVIEW','AI_GENERATED','OWNED');
    INSERT INTO content_package_items(external_id,package,question_id,outcome_id,hint,video_code) VALUES('LA-01','sb-5','la1','o_tur1','i','LAAAAA1'),('LA-02','sb-5','la2','o_tur1','i','LAAAAA2'),('LA-03','sb-5','la3','o_tur1','i','LAAAAA3');`);
  return t;
}
const status = (t: any) => t.db.prepare(`SELECT id,review_status FROM question_bank WHERE id LIKE 'la%' ORDER BY id`).all();

describe('Onay önerisi listesi', () => {
  it('turns codes into the questions still waiting for review, in list order, and changes nothing', async () => {
    const t = await world();
    const before = status(t);
    expect((await t.request('/api/question-bank-standard/approval-list', 'POST', { externalIds: ['LA-01'] }, 'teacher')).response.status).toBe(403);
    const r = await t.request('/api/question-bank-standard/approval-list', 'POST', { externalIds: ['LA-03', 'LA-02', 'LA-01', 'YOK-9'] }, 'admin');
    expect(r.response.status, r.text).toBe(200);
    expect(r.data).toMatchObject({ requested: 4, questionIds: ['la3', 'la1'], approved: 1, missingCount: 1, missing: ['YOK-9'], notInReviewCount: 1 });
    expect(status(t)).toEqual(before);
    expect((await t.request('/api/question-bank-standard/approval-list', 'POST', { externalIds: ['LA-01', 'LA-01'] }, 'admin')).data.error.code).toBe('LIST_INVALID');
    expect((await t.request('/api/question-bank-standard/approval-list', 'POST', { externalIds: [] }, 'admin')).data.error.code).toBe('LIST_REQUIRED');
  });

  it('the review list can show exactly one group of chosen questions', async () => {
    const t = await world();
    const r = await t.request('/api/platform/questions?questionIds=la1,la3', 'GET', undefined, 'admin');
    expect(r.response.status, r.text).toBe(200);
    expect(r.data.questions.map((q: any) => q.id).sort()).toEqual(['la1', 'la3']);
    const tooMany = Array.from({ length: 51 }, (_, i) => `x${i}`).join(',');
    expect((await t.request(`/api/platform/questions?questionIds=${tooMany}`, 'GET', undefined, 'admin')).data.error.code).toBe('INVALID_QUESTION_IDS');
  });
});
