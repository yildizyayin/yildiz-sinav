import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession, hashPassword } from '../worker/lib/auth';
import { accessCardHtml } from '../src/lib/printAccessCard';

/**
 * Şifre yönetimi (owner, 30 Nov 2026: "öğrencilere şifre nasıl atayacağız, unuttuklarında nasıl yenileyecekler").
 * No SMS: the school opens accounts with printable cards and resets a forgotten password from the student's summary.
 * Synthetic data only.
 */
async function world() {
  const t = await evaluatedExam('direct');
  const p = await hashPassword('EskiSifre123');
  t.db.exec(`INSERT INTO institutions(id,name,code,status) VALUES('other','Other','OTHER','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('othermgr','INSTITUTION_MANAGER','O','u','u',1,'other');`);
  t.db.prepare(`UPDATE users SET institution_id='school',password_hash=?,password_salt=?,password_iterations=?,password_algo='PBKDF2-SHA256-v1',username='veli1' WHERE id='parent'`).run(p.hash, p.salt, p.iterations);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'othermgr', 'teacher', 'parent']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const as = async (who: string, path: string, method = 'GET', body?: any) => { const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} }); const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text }; };
  return { ...t, as };
}

describe('Şifre yönetimi', () => {
  it('the manager sees sign-in details on the student summary, opens the account and resets a parent password', async () => {
    const t = await world();
    const card = await t.as('mgr', '/api/v2/cards/student/s1');
    expect(card.status, card.text).toBe(200);
    expect(card.data.access.parents).toEqual([{ userId: 'parent', name: 'Veli', username: 'veli1', active: true }]);
    // the student's own account (fixture: stuuser) is shown with its user name
    expect(card.data.access.student?.userId).toBe('stuuser');
    // teachers do not get sign-in details
    expect((await t.as('teacher', '/api/v2/cards/student/s1')).data?.access ?? null).toBeNull();

    const r = await t.as('mgr', '/api/access-users/parent/reset-password', 'POST', {});
    expect(r.status, r.text).toBe(200);
    expect(r.data).toMatchObject({ userId: 'parent', role: 'PARENT', username: 'veli1', institution: 'Synthetic School' });
    expect(String(r.data.password).length).toBeGreaterThanOrEqual(8);
    const u = t.db.prepare(`SELECT must_change_password m FROM users WHERE id='parent'`).get() as any;
    expect(u.m).toBe(1);
    expect((t.db.prepare(`SELECT count(*) n FROM sessions WHERE user_id='parent' AND revoked_at IS NULL`).get() as any).n).toBe(0);
    expect((t.db.prepare(`SELECT count(*) n FROM audit_logs WHERE action='ACCESS_PASSWORD_RESET' AND entity_id='parent'`).get() as any).n).toBe(1);
  });

  it('only the own institution’s manager can reset, and never a staff account', async () => {
    const t = await world();
    expect((await t.as('othermgr', '/api/access-users/parent/reset-password', 'POST', {})).status).toBe(404);
    expect((await t.as('teacher', '/api/access-users/parent/reset-password', 'POST', {})).status).toBe(403);
    expect((await t.as('mgr', '/api/access-users/teacher/reset-password', 'POST', {})).status).toBe(404);
  });

  it('prints a small card with the address, user name and temporary password, escaping names', () => {
    const html = accessCardHtml({ institution: 'Örnek <Okul>', name: 'Ali Yılmaz', username: 'ornek-101', password: 'Gecici-123' });
    expect(html).toContain('Örnek &lt;Okul&gt;');
    expect(html).toContain('ornek-101');
    expect(html).toContain('Gecici-123');
    expect(html).toContain('app.anunex.com');
    expect(html).toContain('İlk girişte yeni şifrenizi belirleyin');
  });
});
