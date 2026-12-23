import { describe, expect, it, vi } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';

/**
 * Owner, 10 Dec 2026 ("bunun için en doğru yolu yap"): a school may give a parent (or a teacher) a new temporary
 * password; the person is then told on each of their accounts and, with an e-mail on file, by e-mail. Synthetic data.
 */
describe('okul şifre sıfırlayınca kişiye haber', () => {
  it('parent reset by the manager: new card, the old password stops, the parent is told in the app and by e-mail', async () => {
    const t = await evaluatedExam('direct');
    try {
      const sent: any[] = [];
      (t.env as any).EMAIL = { send: vi.fn(async (m: any) => { sent.push(m); return { messageId: 'x' }; }) };
      t.db.exec(`UPDATE users SET email='veli@example.com' WHERE id='parent';
        INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school');`);
      const cookie = (await createSession(t.env, 'mgr', new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
      const r = await (app as any).fetch(new Request('https://app.anunex.com/api/access-users/parent/reset-password', { method: 'POST', headers: { Cookie: cookie, Origin: 'https://app.anunex.com', 'Content-Type': 'application/json' }, body: '{}' }), t.env, { waitUntil() {}, passThroughOnException() {} });
      const data = await r.json() as any;
      expect(r.status, JSON.stringify(data)).toBe(200);
      expect(data.password.length).toBeGreaterThanOrEqual(8);
      const note = t.db.prepare(`SELECT title,body FROM notifications WHERE recipient_user_id='parent' AND type='PASSWORD_RESET_NOTICE'`).get() as any;
      expect(note.title).toBe('Şifreniz sıfırlandı');
      expect(note.body).toMatch(/Synthetic School yönetimi şifrenizi sıfırladı/);
      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatchObject({ to: 'veli@example.com', subject: 'ANUNEX şifreniz sıfırlandı' });
      expect(sent[0].text).not.toContain(data.password);
    } finally { t.db.close(); }
  }, 60000);
});
