import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';

/** Karma sınav 2 (owner, 1 Dec 2026): the teacher writes questions into a test and reuses them. Synthetic data. */
async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO institution_feature_overrides(institution_id,feature_key,enabled) VALUES('school','STUDIO',1);
    INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
    INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta1','teacher','school','season','c8a','sub_mat','SUBJECT',1);
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('teacher3','TEACHER','Üçüncü','u','u',1,'school');`);
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const cookies: Record<string, string> = {};
  const call = async (who: string, path: string, method = 'GET', body?: any) => {
    if (!cookies[who]) cookies[who] = (await createSession(t.env, who, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} });
    const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text };
  };
  return { t, call };
}

describe('Kendi sorum', () => {
  it('writes a multiple-choice and a true/false question, keeps them private, and the test is ready to print', async () => {
    const { t, call } = await world();
    const made = await call('teacher', '/api/quick-tests', 'POST', { title: 'Karma deneme', gradeLevel: 8, subjectLabel: 'Matematik', optionCount: 4, rightsDeclared: true });
    const id = made.data.id;
    expect((await call('teacher', `/api/quick-tests/${id}/own-questions`, 'POST', { stem: '3 + 4 kaçtır?', options: ['5', '6', '7', '8'], correctAnswer: 'C' })).status).toBe(400);
    expect((await call('teacher', `/api/quick-tests/${id}/own-questions`, 'POST', { stem: '3 + 4 kaçtır?', options: ['5', '6', '7'], correctAnswer: 'C', rightsDeclared: true })).status).toBe(400);
    const mc = await call('teacher', `/api/quick-tests/${id}/own-questions`, 'POST', { stem: '3 + 4 kaçtır?', options: ['5', '6', '7', '8'], correctAnswer: 'C', subjectId: 'sub_mat', rightsDeclared: true });
    expect(mc.status, mc.text).toBe(201);
    const tf = await call('teacher', `/api/quick-tests/${id}/own-questions`, 'POST', { type: 'TRUE_FALSE', stem: '0 bir doğal sayıdır.', correctAnswer: 'A', rightsDeclared: true });
    expect(tf.status, tf.text).toBe(201);
    expect((await call('teacher', `/api/quick-tests/${id}/own-questions`, 'POST', { type: 'TRUE_FALSE', stem: 'Geçersiz cevap', correctAnswer: 'C', rightsDeclared: true })).status).toBe(400);

    const detail = await call('teacher', `/api/quick-tests/${id}`);
    expect(detail.data.questions.map((q: any) => [q.kind, q.correctAnswer, q.stem])).toEqual([['BANK', 'C', '3 + 4 kaçtır?'], ['BANK', 'A', '0 bir doğal sayıdır.']]);
    const row = t.db.prepare(`SELECT owner_type,owner_id,review_status,copyright_status,origin_kind FROM question_bank WHERE id=?`).get(mc.data.questionId) as any;
    expect(row).toEqual({ owner_type: 'USER', owner_id: 'teacher', review_status: 'DRAFT', copyright_status: 'USER_PROVIDED', origin_kind: 'TEACHER_WRITTEN' });

    const check = await call('teacher', `/api/quick-tests/${id}/check`);
    expect(check.status, check.text).toBe(200);
    expect(check.data.check.blockers.map((b: any) => b.code)).not.toContain('NOT_APPROVED');
    expect(check.data.check.blockers.map((b: any) => b.code)).not.toContain('RIGHTS_NOT_CLEARED');
    expect(check.data.check.warnings.map((w: any) => w.code)).toContain('NOT_EDITORIALLY_REVIEWED');
  });

  it('lists them under "Benim sorularım" for the teacher only, reusable in another test, never in the pool', async () => {
    const { call } = await world();
    const a = (await call('teacher', '/api/quick-tests', 'POST', { title: 'Deneme A', gradeLevel: 8, subjectLabel: 'Matematik', optionCount: 4, rightsDeclared: true })).data.id;
    const mc = await call('teacher', `/api/quick-tests/${a}/own-questions`, 'POST', { stem: '3 + 4 kaçtır?', options: ['5', '6', '7', '8'], correctAnswer: 'C', subjectId: 'sub_mat', rightsDeclared: true });
    expect(mc.status, mc.text).toBe(201);
    const mine = await call('teacher', '/api/quick-tests/my-questions?gradeLevel=8');
    expect(mine.data.questions.map((q: any) => q.id)).toEqual([mc.data.questionId]);
    expect((await call('teacher3', '/api/quick-tests/my-questions')).data.questions).toEqual([]);
    expect((await call('teacher', '/api/quick-tests/pool-search?gradeLevel=8&subjectId=sub_mat')).data.questions.map((q: any) => q.id)).not.toContain(mc.data.questionId);

    const b = (await call('teacher', '/api/quick-tests', 'POST', { title: 'Deneme B', gradeLevel: 8, subjectLabel: 'Matematik', optionCount: 4, rightsDeclared: true })).data.id;
    expect((await call('teacher', `/api/quick-tests/${b}/bank-questions`, 'POST', { questionIds: [mc.data.questionId] })).data).toMatchObject({ added: 1 });
    const c = (await call('teacher3', '/api/quick-tests', 'POST', { title: 'Deneme C', gradeLevel: 8, subjectLabel: 'Matematik', optionCount: 4, rightsDeclared: true })).data.id;
    expect((await call('teacher3', `/api/quick-tests/${c}/bank-questions`, 'POST', { questionIds: [mc.data.questionId] })).status).toBe(409);
  });
});
