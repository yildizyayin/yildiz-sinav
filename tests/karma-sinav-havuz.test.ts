import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';

/** Karma sınav, 1. parça (owner, 1 Dec 2026): a cropped test takes questions picked from the pool. Synthetic data. */
async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO institution_feature_overrides(institution_id,feature_key,enabled) VALUES('school','STUDIO',1);
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);
    INSERT OR IGNORE INTO learning_nodes(id,academic_year,node_type,subject_id,grade_level,code,title) VALUES('ln_o_mat1','2026-2027','OUTCOME','sub_mat',8,'M.8.1.1','Üslü ifadeler');
    INSERT INTO question_bank(id,owner_type,grade_level,subject_id,question_type,difficulty,stem_text,options_json,correct_answer,copyright_status,review_status) VALUES
      ('pq1','PLATFORM',8,'sub_mat','MULTIPLE_CHOICE',2,'2 üssü 3 kaçtır?','["6","8","9","12"]','B','OWNED','APPROVED'),
      ('pq2','PLATFORM',8,'sub_mat','MULTIPLE_CHOICE',2,'Telifli soru','["1","2","3","4"]','A','RESTRICTED','APPROVED'),
      ('pq3','PLATFORM',8,'sub_mat','MULTIPLE_CHOICE',2,'Taslak soru','["1","2","3","4"]','A','OWNED','DRAFT'),
      ('pq4','PLATFORM',8,'sub_tur','MULTIPLE_CHOICE',2,'Türkçe sorusu','["1","2","3","4"]','A','OWNED','APPROVED');
    INSERT INTO question_learning_links(question_id,node_id) VALUES('pq1','ln_o_mat1'),('pq2','ln_o_mat1'),('pq3','ln_o_mat1');`);
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const cookie = (await createSession(t.env, 'teacher', new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const call = async (path: string, method = 'GET', body?: any) => { const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookie, Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} }); const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text }; };
  return { t, call };
}

describe('Karma sınav: havuzdan soru seç', () => {
  it('lists only usable pool questions by outcome and adds them to a cropped test, once', async () => {
    const { call } = await world();
    const made = await call('/api/quick-tests', 'POST', { title: 'Karma deneme', gradeLevel: 8, subjectLabel: 'Matematik', optionCount: 4, rightsDeclared: true });
    expect(made.status, made.text).toBe(201);
    const id = made.data.id;

    const out = await call('/api/quick-tests/pool-outcomes?gradeLevel=8&subjectId=sub_mat');
    expect(out.status, out.text).toBe(200);
    expect(out.data.outcomes).toEqual([{ id: 'o_mat1', code: 'M.8.1.1', title: expect.any(String), count: 1 }]);
    const found = await call('/api/quick-tests/pool-search?gradeLevel=8&subjectId=sub_mat&outcomeId=o_mat1');
    expect(found.data.questions.map((q: any) => q.id)).toEqual(['pq1']);
    expect(found.data.questions[0]).toMatchObject({ stem: '2 üssü 3 kaçtır?', options: ['6', '8', '9', '12'], correctAnswer: 'B', codes: 'M.8.1.1' });
    expect((await call('/api/quick-tests/pool-search?gradeLevel=8&subjectId=sub_tur')).status).toBe(403);

    const add = await call(`/api/quick-tests/${id}/bank-questions`, 'POST', { questionIds: ['pq1'] });
    expect(add.status, add.text).toBe(200);
    expect(add.data).toMatchObject({ added: 1, skipped: 0 });
    expect((await call(`/api/quick-tests/${id}/bank-questions`, 'POST', { questionIds: ['pq1'] })).data).toMatchObject({ added: 0, skipped: 1 });
    expect((await call(`/api/quick-tests/${id}/bank-questions`, 'POST', { questionIds: ['pq2'] })).status).toBe(409);
    expect((await call(`/api/quick-tests/${id}/bank-questions`, 'POST', { questionIds: ['pq3'] })).status).toBe(409);

    const detail = await call(`/api/quick-tests/${id}`);
    expect(detail.data.questions).toHaveLength(1);
    expect(detail.data.questions[0]).toMatchObject({ kind: 'BANK', correctAnswer: 'B' });
  });
});
