import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import app from '../worker/preview-policy-production-entry';

/**
 * Owner, 10 Dec 2026: "sadece cloudflare emaili kullanmamız daha doğru olur". The reset link goes out through the
 * Worker's Cloudflare Email Service binding from bildirim@anunex.com; a failed send (for example a full daily quota)
 * tells the Super Admins at once, at most once an hour per reason. Synthetic data; the binding is faked.
 */
async function setup(fail?: string) {
  const t = await evaluatedExam('direct');
  const sent: any[] = [];
  (t.env as any).EMAIL = { send: vi.fn(async (m: any) => { if (fail) throw Object.assign(new Error('x'), { code: fail }); sent.push(m); return { messageId: 'cf1' }; }) };
  t.db.exec(`UPDATE users SET email='veli@example.com' WHERE id='parent'`);
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('no outside calls'); }));
  const call = async (path: string, body: any) => {
    const r = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method: 'POST', headers: { Origin: 'https://app.anunex.com', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), t.env, { waitUntil() {}, passThroughOnException() {} });
    return { status: r.status, data: await r.json() as any };
  };
  return { ...t, sent, call };
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('şifre yenileme e-postası Cloudflare ile', () => {
  it('production binds Cloudflare Email Service and may send only from bildirim@anunex.com', () => {
    const cfg = JSON.parse(readFileSync(new URL('../wrangler.production.jsonc', import.meta.url), 'utf8'));
    expect(cfg.send_email).toEqual([{ name: 'EMAIL', allowed_sender_addresses: ['bildirim@anunex.com'] }]);
  });

  it('a parent gets the link through the binding; nothing goes to any other mail service', async () => {
    const t = await setup();
    try {
      const r = await t.call('/api/auth/forgot', { email: 'veli@example.com' });
      expect(r.status).toBe(200);
      expect(r.data.message).toMatch(/okul yöneticinizden/);
      expect(t.sent).toHaveLength(1);
      expect(t.sent[0]).toMatchObject({ from: { email: 'bildirim@anunex.com', name: 'ANUNEX' }, to: 'veli@example.com', subject: 'ANUNEX şifre yenileme' });
      expect(t.sent[0].text).toMatch(/\/sifre-yenile#[0-9a-f]{64}/);
      expect(globalThis.fetch).not.toHaveBeenCalled();
    } finally { t.db.close(); }
  }, 60000);

  it('a full daily quota: the person still gets the same answer, the Super Admins are told once', async () => {
    const t = await setup('E_DAILY_LIMIT_EXCEEDED');
    try {
      const a = await t.call('/api/auth/forgot', { email: 'veli@example.com' });
      await t.call('/api/auth/forgot', { email: 'veli@example.com' });
      expect(a.status).toBe(200);
      const notes = t.db.prepare(`SELECT recipient_user_id,body FROM notifications WHERE type='EMAIL_SEND_FAILED'`).all() as any[];
      expect(notes).toHaveLength(1);
      expect(notes[0].recipient_user_id).toBe('admin');
      expect(notes[0].body).toMatch(/günlük e-posta kotası doldu/);
    } finally { t.db.close(); }
  }, 60000);
});
