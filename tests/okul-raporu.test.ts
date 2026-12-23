import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';

/** Okulun geneli (owner, 30 Nov 2026: "rapor ekranı kötü"): opens ready with the last published exam. Synthetic data. */
async function world() {
  const t = await evaluatedExam('direct', { outcomes: true });
  t.db.exec(`INSERT INTO institutions(id,name,code,status) VALUES('other','Other','OTHER','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('othermgr','INSTITUTION_MANAGER','O','u','u',1,'other');`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'othermgr', 'teacher']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const as = async (who: string, path: string) => {
    const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com' } }), t.env, { waitUntil() {} });
    const text = await res.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: res.status, text, data };
  };
  return { ...t, as };
}

describe('Okulun geneli raporu', () => {
  it('shows nothing before results are published, then opens ready for the manager’s own school only', async () => {
    const t = await world();
    expect((await t.as('teacher', '/api/v2/reports/school')).status).toBe(403);
    const before = await t.as('mgr', '/api/v2/reports/school');
    expect(before.status, before.text).toBe(200);
    expect(before.data.exams).toEqual([]);

    await t.request(`/api/platform/exam-center/${t.examId}/freeze`, 'POST'); await t.request(`/api/platform/exam-center/${t.examId}/publish`, 'POST');
    const r = await t.as('mgr', '/api/v2/reports/school');
    expect(r.status, r.text).toBe(200);
    expect(r.data.scope).toBe('last');
    expect(r.data.exams.map((e: any) => e.id)).toEqual([t.examId]);
    expect(r.data.summary.participants).toBeGreaterThan(0);
    expect(r.data.summary.participants).toBeLessThanOrEqual(r.data.summary.expected);
    expect(typeof r.data.summary.success).toBe('number');
    expect(r.data.subjects.length).toBeGreaterThan(0);
    expect(r.data.trend[0].points.length).toBe(1);
    expect(Array.isArray(r.data.outcomes)).toBe(true);

    // another school sees none of it; a level with no students is empty, not an error
    expect((await t.as('othermgr', '/api/v2/reports/school')).data.exams).toEqual([]);
    const lise = await t.as('mgr', '/api/v2/reports/school?level=LISE&scope=season');
    expect(lise.status).toBe(200);
    expect(lise.data.exams).toEqual([]);
    expect(lise.data.summary.students).toBe(0);
  });
});
