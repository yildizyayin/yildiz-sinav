import { afterEach, describe, expect, it, vi } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import app from '../worker/preview-policy-production-entry';
import { hashPassword } from '../worker/lib/auth';

/**
 * Owner, 10 Dec 2026: "şifremi unuttum kısmında … emailine mail gelsin"; "şimdilik eposta ile ücretsiz yapalım".
 * A one-time link (30 min) to the e-mail on a staff or parent account; the answer never tells whether the address is
 * registered; the link works once. The mail provider is faked here; synthetic data only.
 */
async function setup(provider = true) {
  const t = await evaluatedExam('direct');
  if (provider) Object.assign(t.env as any, { RESEND_API_KEY: 'test-key', MAIL_FROM_ADDRESS: 'ANUNEX <bildirim@example.com>' });
  const old = await hashPassword('Eski-Sifre-2026');
  t.db.prepare(`UPDATE users SET email='ogretmen@example.com',password_hash=?,password_salt=?,password_iterations=?,password_algo='PBKDF2-SHA256-v1' WHERE id='teacher'`).run(old.hash, old.salt, old.iterations);
  const mails: any[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: any) => { mails.push({ url, body: JSON.parse(init.body) }); return new Response(JSON.stringify({ id: 'm1' }), { status: 200 }); }));
  const call = async (path: string, body: any) => {
    const r = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method: 'POST', headers: { Origin: 'https://app.anunex.com', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), t.env, { waitUntil() {}, passThroughOnException() {} });
    const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, text, data };
  };
  return { ...t, call, mails };
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('şifremi unuttum (e-posta)', () => {
  it('sends a one-time link to a registered address, sets the new password, and the link works once', async () => {
    const t = await setup();
    try {
      const unknown = await t.call('/api/auth/forgot', { email: 'yok@example.com' });
      const known = await t.call('/api/auth/forgot', { email: 'Ogretmen@Example.com' });
      expect(known.status, known.text).toBe(200);
      expect(unknown.data.message).toBe(known.data.message);
      expect(t.mails).toHaveLength(1);
      expect(t.mails[0].url).toBe('https://api.resend.com/emails');
      expect(t.mails[0].body.to).toEqual(['ogretmen@example.com']);
      const link = /https:\/\/app\.anunex\.com\/sifre-yenile#([0-9a-f]{64})/.exec(t.mails[0].body.text)!;
      expect(link).toBeTruthy();
      expect(t.db.prepare('SELECT token_hash FROM password_reset_tokens').get()).not.toMatchObject({ token_hash: link[1] });

      expect((await t.call('/api/auth/reset', { token: link[1], newPassword: 'kisa' })).status).toBe(400);
      const ok = await t.call('/api/auth/reset', { token: link[1], newPassword: 'Yeni-Sifre-2026' });
      expect(ok.status, ok.text).toBe(200);
      expect((await t.call('/api/auth/login', { identifier: 'ogretmen@example.com', password: 'Eski-Sifre-2026' })).status).toBe(401);
      expect((await t.call('/api/auth/login', { identifier: 'ogretmen@example.com', password: 'Yeni-Sifre-2026' })).status).toBe(200);
      expect((await t.call('/api/auth/reset', { token: link[1], newPassword: 'Baska-Sifre-2026' })).data.error.code).toBe('LINK_INVALID');
    } finally { t.db.close(); }
  }, 60000);

  it('an expired link fails; at most three links an hour; students are never sent one; off without a provider', async () => {
    const t = await setup();
    try {
      await t.call('/api/auth/forgot', { email: 'ogretmen@example.com' });
      const token = /#([0-9a-f]{64})/.exec(t.mails[0].body.text)![1];
      t.db.exec(`UPDATE password_reset_tokens SET expires_at='2000-01-01T00:00:00.000Z'`);
      expect((await t.call('/api/auth/reset', { token, newPassword: 'Yeni-Sifre-2026' })).data.error.code).toBe('LINK_INVALID');
      for (let i = 0; i < 4; i++) await t.call('/api/auth/forgot', { email: 'ogretmen@example.com' });
      expect((t.db.prepare('SELECT count(*) n FROM password_reset_tokens').get() as any).n).toBe(3);
      t.db.exec(`UPDATE users SET email='ogrenci@example.com' WHERE id='stuuser'`);
      const before = t.mails.length;
      expect((await t.call('/api/auth/forgot', { email: 'ogrenci@example.com' })).status).toBe(200);
      expect(t.mails.length).toBe(before);
      expect((await t.call('/api/auth/forgot', { email: 'bozuk' })).status).toBe(400);
    } finally { t.db.close(); }
    const off = await setup(false);
    try { expect((await off.call('/api/auth/forgot', { email: 'ogretmen@example.com' })).data.error.code).toBe('EMAIL_RESET_OFF'); } finally { off.db.close(); }
  }, 60000);
});
