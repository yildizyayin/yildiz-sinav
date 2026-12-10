import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';

/**
 * Tek kişi, çok kurum (owner, 10 Dec 2026): a teacher works in several institutions, a parent has children in several,
 * a teacher is also a parent. One phone, one password, a switcher; institutions never see each other's data. A phone
 * already registered elsewhere only invites; nothing is tied until its owner accepts. Synthetic data only.
 */
const P = '0532 000 00 21';

async function setup() {
  const t = await evaluatedExam('direct');
  t.db.exec(`UPDATE institutions SET code='ozkan' WHERE id='school';
    INSERT INTO institutions(id,name,code,status) VALUES('kurs','B Kursu','bkurs','ACTIVE'),('third','C Etüt','cetut','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('mgr2','INSTITUTION_MANAGER','M2','u','u',1,'kurs'),('mgr3','INSTITUTION_MANAGER','M3','u','u',1,'third');`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'mgr2', 'mgr3', 'stuuser']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const raw = async (cookie: string | null, path: string, method = 'GET', body?: any) => {
    const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {}, passThroughOnException() {} });
    const text = await res.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ }
    return { status: res.status, text, data, cookie: (res.headers.get('Set-Cookie') || '').split(';')[0] || null };
  };
  const as = (who: string, path: string, method = 'GET', body?: any) => raw(cookies[who], path, method, body);
  const login = (password: string, identifier = P) => raw(null, '/api/auth/login', 'POST', { identifier, password });
  return { ...t, raw, as, login };
}

describe('tek kişi, çok kurum', () => {
  it('a second institution invites; after acceptance one phone and one password open both, with a switcher', async () => {
    const t = await setup();
    try {
      const a = await t.as('mgr', '/api/staff-accounts', 'POST', { rows: [{ displayName: 'Ayşe Kaya', phone: P }], invite: true });
      expect(a.status, a.text).toBe(201);
      const pw = a.data.created[0].password, schoolId = a.data.created[0].id;

      const b = await t.as('mgr2', '/api/staff-accounts', 'POST', { rows: [{ displayName: 'Ayşe Kaya', phone: '+90 532 000 00 21' }], invite: true });
      expect(b.status, b.text).toBe(201);
      expect(b.data.created[0]).toMatchObject({ invite: true, password: null });
      const kursId = b.data.created[0].id;
      expect((t.db.prepare(`SELECT count(*) n FROM notifications WHERE recipient_user_id=? AND type='PERSON_LINK_INVITE'`).get(schoolId) as any).n).toBe(1);

      // before accepting: her password opens only her own school; the invited account cannot be entered
      const first = await t.login(pw);
      expect(first.status, first.text).toBe(200);
      const me = await t.raw(first.cookie, '/api/auth/me');
      expect(me.data.user?.id ?? me.data.id).toBe(schoolId);
      const before = await t.raw(first.cookie, '/api/person/accounts');
      expect(before.data.accounts).toHaveLength(1);
      expect(before.data.invites).toEqual([expect.objectContaining({ institution: 'B Kursu', roleLabel: 'Öğretmen' })]);
      // nobody else can answer her invitation
      expect((await t.as('mgr', `/api/person/invites/${before.data.invites[0].id}`, 'POST', { decision: 'ACCEPT' })).status).toBe(404);

      const ok = await t.raw(first.cookie, `/api/person/invites/${before.data.invites[0].id}`, 'POST', { decision: 'ACCEPT' });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.data.accounts.map((x: any) => x.institution).sort()).toEqual(['B Kursu', 'Synthetic School']);

      // the same phone and password now open either account (the one used last), never "ambiguous"
      const again = await t.login(pw);
      expect(again.status, again.text).toBe(200);
      const sw = await t.raw(again.cookie, '/api/person/switch', 'POST', { userId: kursId });
      expect(sw.status, sw.text).toBe(200);
      expect((await t.raw(sw.cookie, '/api/auth/me')).data.user?.id ?? (await t.raw(sw.cookie, '/api/auth/me')).data.id).toBe(kursId);
      expect((await t.raw(again.cookie, '/api/auth/me')).status).toBe(401);
      // she cannot switch into an account that is not hers
      expect((await t.raw(sw.cookie, '/api/person/switch', 'POST', { userId: 'mgr' })).status).toBe(403);
      const last = await t.login(pw);
      expect((await t.raw(last.cookie, '/api/auth/me')).data.user?.id ?? (await t.raw(last.cookie, '/api/auth/me')).data.id).toBe(kursId);

      // one password: a change in one place changes both; a manager's reset in the other school also applies to both
      const ch = await t.raw(last.cookie, '/api/auth/change-password', 'POST', { currentPassword: pw, newPassword: 'Yeni-Sifre-2026' });
      expect(ch.status, ch.text).toBe(200);
      expect((await t.login(pw)).status).toBe(401);
      expect((await t.login('Yeni-Sifre-2026')).status).toBe(200);
      const hashes = t.db.prepare(`SELECT DISTINCT password_hash FROM users WHERE id IN (?,?)`).all(schoolId, kursId);
      expect(hashes).toHaveLength(1);
      const reset = await t.as('mgr', `/api/staff-accounts/${schoolId}/reset-password`, 'POST', {});
      expect((await t.login(reset.data.card.password)).status).toBe(200);
      expect((t.db.prepare(`SELECT DISTINCT password_hash FROM users WHERE id IN (?,?)`).all(schoolId, kursId))).toHaveLength(1);

      // each institution still sees only its own staff
      const kursStaff = (await t.as('mgr2', '/api/users')).data.users.map((u: any) => u.id);
      expect(kursStaff).toContain(kursId);
      expect(kursStaff).not.toContain(schoolId);
    } finally { t.db.close(); }
  }, 120000);

  it('a mistyped phone: the stranger declines and nothing is tied; students and parents of one school see no switcher', async () => {
    const t = await setup();
    try {
      const a = await t.as('mgr', '/api/staff-accounts', 'POST', { rows: [{ displayName: 'Ayşe Kaya', phone: P }], invite: true });
      const pw = a.data.created[0].password;
      const c = await t.as('mgr3', '/api/staff-accounts', 'POST', { rows: [{ displayName: 'Başka Biri', phone: P }], invite: true });
      const wrongId = c.data.created[0].id;
      const s = await t.login(pw);
      const inv = (await t.raw(s.cookie, '/api/person/accounts')).data.invites[0];
      expect(inv.institution).toBe('C Etüt');
      expect((await t.raw(s.cookie, `/api/person/invites/${inv.id}`, 'POST', { decision: 'DECLINE' })).data.status).toBe('DECLINED');
      expect((t.db.prepare('SELECT active FROM users WHERE id=?').get(wrongId) as any).active).toBe(0);
      expect((await t.raw(s.cookie, '/api/person/accounts')).data).toMatchObject({ accounts: [expect.objectContaining({ current: true })], invites: [] });
      expect((t.db.prepare('SELECT count(*) n FROM person_links').get() as any).n).toBe(0);
      // a student never gets the switcher
      expect((await t.as('stuuser', '/api/person/accounts')).data).toMatchObject({ accounts: [], invites: [] });
    } finally { t.db.close(); }
  }, 120000);

  it('a teacher who is also a parent in her school is invited as the parent, not given a second password', async () => {
    const t = await setup();
    try {
      const a = await t.as('mgr', '/api/staff-accounts', 'POST', { rows: [{ displayName: 'Ayşe Kaya', phone: P }], invite: true });
      t.db.prepare(`UPDATE student_enrollments SET student_number='301' WHERE student_id='s1'`).run();
      const p = await t.as('mgr', '/api/parent-access/auto', 'POST', { rows: [{ studentNumber: '301', parentName: 'Ayşe Kaya', phone: P, relationship: 'Anne' }], invite: true });
      expect(p.status, p.text).toBe(201);
      expect(p.data.created[0]).toMatchObject({ invite: true, password: null });
      const s = await t.login(a.data.created[0].password);
      const inv = (await t.raw(s.cookie, '/api/person/accounts')).data.invites;
      expect(inv).toEqual([expect.objectContaining({ roleLabel: 'Veli', institution: 'Synthetic School' })]);
      // without the invitation option the old answer stays: a new parent account with its own card
      const old = await t.as('mgr', '/api/parent-access/auto', 'POST', { rows: [{ studentNumber: '301', parentName: 'Mehmet Kaya', phone: '0533 000 00 99', relationship: 'Baba' }] });
      expect(old.data.created[0].password).toBeTruthy();
    } finally { t.db.close(); }
  }, 120000);
});
