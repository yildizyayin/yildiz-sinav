import { expect, it } from 'vitest';
import { createSession } from '../worker/lib/auth';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * Cevap anahtarı paylaşımı (owner, 15 Dec 2026: "cevap anahtarı kısmında merkezin onayladığı cevap anahtarlarını
 * görebilsin. kurum yöneticisi rehber isterse öğretmen de öğrenci de görebilsin" — karar: sınav sınav kutucukla,
 * başta kapalı). Synthetic data only.
 */
it('the manager sees the centre key and opens it group by group; others see only what was opened to them', async () => {
  const t = await evaluatedExam('direct');
  try {
    t.db.exec(`UPDATE exams SET status='ACTIVE' WHERE id='${t.examId}';
      INSERT INTO institutions(id,name,code,status) VALUES('other','Başka Okul','OTHER','ACTIVE');
      INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('rehber','GUIDANCE_TEACHER','R','u','u',1,'school'),('othermgr','INSTITUTION_MANAGER','O','u','u',1,'other');`);
    const cookies: Record<string, string> = {};
    for (const id of ['mgr', 'rehber', 'othermgr', 'teacher', 'stuuser']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const app = (await import('../worker/preview-policy-production-entry')).default as any;
    const as = async (who: string, path: string, method = 'GET', body?: any) => { const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {}, passThroughOnException() {} }); return { status: r.status, data: await r.json() as any }; };

    const list = await as('mgr', '/api/answer-keys');
    expect(list.status, JSON.stringify(list.data)).toBe(200);
    expect(list.data.canShare).toBe(true);
    const row = list.data.exams.find((e: any) => e.id === t.examId);
    expect(row.share).toEqual({ guidance: false, teacher: false, student: false });
    const key = await as('mgr', `/api/answer-keys/${t.examId}`);
    expect(key.status).toBe(200);
    expect(key.data.booklets[0].subjects[0].answers.length).toBeGreaterThan(0);
    expect(key.data.booklets[0].subjects[0].answers.every((a: string) => /^[A-E]?$/.test(a))).toBe(true);

    // closed at first
    expect((await as('rehber', '/api/answer-keys')).data.exams).toEqual([]);
    expect((await as('rehber', `/api/answer-keys/${t.examId}`)).status).toBe(404);
    expect((await as('stuuser', `/api/answer-keys/${t.examId}`)).status).toBe(404);

    expect((await as('rehber', `/api/answer-keys/${t.examId}/share`, 'PUT', { guidance: true })).status).toBe(403);
    expect((await as('mgr', `/api/answer-keys/${t.examId}/share`, 'PUT', { guidance: true, teacher: false, student: true })).status).toBe(200);
    expect((await as('rehber', '/api/answer-keys')).data.exams.map((e: any) => e.id)).toEqual([t.examId]);
    expect((await as('rehber', `/api/answer-keys/${t.examId}`)).status).toBe(200);
    expect((await as('stuuser', `/api/answer-keys/${t.examId}`)).status).toBe(200);
    expect((await as('teacher', `/api/answer-keys/${t.examId}`)).status).toBe(404);
    // another school's sharing is its own
    expect((await as('othermgr', '/api/answer-keys')).data.exams.find((e: any) => e.id === t.examId).share).toEqual({ guidance: false, teacher: false, student: false });
    // a draft is not offered
    t.db.exec(`UPDATE exams SET status='DRAFT' WHERE id='${t.examId}'`);
    expect((await as('mgr', '/api/answer-keys')).data.exams.find((e: any) => e.id === t.examId)).toBeUndefined();
    expect((await as('stuuser', `/api/answer-keys/${t.examId}`)).status).toBe(404);
  } finally { t.db.close(); }
}, 60000);
