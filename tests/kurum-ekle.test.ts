import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession, hashPassword } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';

/**
 * Kurum ekle (owner, 14 Dec 2026): a student with an account in a second institution adds it from their own account with
 * that institution's card; then one password opens both and the switcher appears. Nobody else can do it for them,
 * a wrong card never links, and institutions still see only their own data. Synthetic data only.
 */
async function setup() {
  const t = await evaluatedExam('direct');
  const mine = await hashPassword('Benim-Sifrem-1'), card = await hashPassword('Kart-Sifre-55'), other = await hashPassword('Baska-Sifre-9');
  t.db.exec(`INSERT INTO institutions(id,name,code,status) VALUES('kurs','B Kursu','bkurs','ACTIVE');
    INSERT INTO student_entities(id,first_name,last_name,normalized_name) VALUES('s55','Ali','Yılmaz','ali yilmaz'),('s66','Can','Su','can su');`);
  const ins = t.db.prepare(`INSERT INTO users(id,role,display_name,username,password_hash,password_salt,password_iterations,password_algo,active,institution_id,student_id,must_change_password) VALUES(?,?,?,?,?,?,?,'PBKDF2-SHA256-v1',1,?,?,?)`);
  t.db.prepare(`UPDATE users SET username='ozkan-101',password_hash=?,password_salt=?,password_iterations=?,password_algo='PBKDF2-SHA256-v1' WHERE id='stuuser'`).run(mine.hash, mine.salt, mine.iterations);
  ins.run('kursstu', 'STUDENT', 'Ali', 'bkurs-55', card.hash, card.salt, card.iterations, 'kurs', 's55', 1);
  ins.run('samestu', 'STUDENT', 'Can', 'ozkan-102', other.hash, other.salt, other.iterations, 'school', 's66', 1);
  const cookies: Record<string, string> = {};
  for (const id of ['stuuser', 'teacher']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const raw = async (cookie: string | null, path: string, method = 'GET', body?: any) => {
    const r = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {}, passThroughOnException() {} });
    const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ }
    return { status: r.status, data, text, cookie: (r.headers.get('Set-Cookie') || '').split(';')[0] || null };
  };
  return { ...t, raw, as: (who: string, path: string, method?: string, body?: any) => raw(cookies[who], path, method, body) };
}

describe('öğrenci: kurum ekle', () => {
  it('adds the second institution with its card; one password opens both; the switcher appears', async () => {
    const t = await setup();
    try {
      expect((await t.as('stuuser', '/api/person/accounts')).data.accounts).toEqual([]);
      expect((await t.as('stuuser', '/api/person/link-student', 'POST', { identifier: 'bkurs-55', password: 'yanlis' })).data.error.code).toBe('CARD_INVALID');
      expect((await t.as('stuuser', '/api/person/link-student', 'POST', { identifier: 'ozkan-102', password: 'Baska-Sifre-9' })).data.error.code).toBe('SAME_INSTITUTION');
      expect((await t.as('teacher', '/api/person/link-student', 'POST', { identifier: 'bkurs-55', password: 'Kart-Sifre-55' })).status).toBe(403);
      const ok = await t.as('stuuser', '/api/person/link-student', 'POST', { identifier: 'BKURS-55', password: 'Kart-Sifre-55' });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.data.accounts.map((a: any) => a.institution).sort()).toEqual(['B Kursu', 'Synthetic School']);
      // the card password is spent; the student's own password opens the second account too, and nothing must be changed
      expect((await t.raw(null, '/api/auth/login', 'POST', { identifier: 'bkurs-55', password: 'Kart-Sifre-55' })).status).toBe(401);
      const l = await t.raw(null, '/api/auth/login', 'POST', { identifier: 'bkurs-55', password: 'Benim-Sifrem-1' });
      expect(l.status, l.text).toBe(200);
      expect((t.db.prepare(`SELECT must_change_password m FROM users WHERE id='kursstu'`).get() as any).m).toBe(0);
      const sw = await t.raw(l.cookie, '/api/person/switch', 'POST', { userId: 'stuuser' });
      expect(sw.status, sw.text).toBe(200);
      // a second linking of the same card is harmless; another student's account cannot be pulled in by a third
      expect((await t.as('stuuser', '/api/person/link-student', 'POST', { identifier: 'bkurs-55', password: 'Benim-Sifrem-1' })).status).toBe(200);
    } finally { t.db.close(); }
  }, 90000);

  it('eight wrong cards lock the attempts for a while', async () => {
    const t = await setup();
    try {
      for (let i = 0; i < 8; i++) await t.as('stuuser', '/api/person/link-student', 'POST', { identifier: 'bkurs-55', password: `yanlis-${i}` });
      expect((await t.as('stuuser', '/api/person/link-student', 'POST', { identifier: 'bkurs-55', password: 'Kart-Sifre-55' })).status).toBe(429);
    } finally { t.db.close(); }
  }, 90000);
});
