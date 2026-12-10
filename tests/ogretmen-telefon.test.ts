import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import app from '../worker/preview-policy-production-entry';
import { nameSlug, normalizeMobile, roleFromText } from '../worker/lib/staff-accounts';
import { parseStaffRows, staffCards } from '../src/components/StaffAccounts';

/**
 * Owner, 10 Dec 2026: "öğretmen için telefon zorunlu olsun"; the teacher signs in with the phone, the system makes the
 * password, the manager prints a card and can give a forgotten password a new one. Synthetic data only.
 */
async function setup() {
  const t = await evaluatedExam('direct');
  t.db.exec(`UPDATE institutions SET code='ozkan' WHERE id='school';
    INSERT INTO institutions(id,name,code,status) VALUES('other','Diğer Okul','DIGER','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('mgr2','INSTITUTION_MANAGER','M2','u','u',1,'other');`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'mgr2', 'teacher', 'admin']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const as = async (who: string | null, path: string, method = 'GET', body?: any) => {
    const res = await (app as any).fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { ...(who ? { Cookie: cookies[who] } : {}), Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {}, passThroughOnException() {} });
    const text = await res.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: res.status, text, data };
  };
  return { ...t, as };
}

describe('öğretmen hesapları telefonla', () => {
  it('reads Turkish mobile numbers in any spelling and refuses the rest', () => {
    for (const p of ['0532 123 45 67', '05321234567', '+90 532 123 45 67', '532-123-45-67', '(0532) 123 4567', '905321234567']) expect(normalizeMobile(p), p).toBe('05321234567');
    for (const p of ['0212 123 45 67', '123', '', '0532 123 45', null]) expect(normalizeMobile(p)).toBeNull();
    expect(nameSlug('Ayşe Gül Çağlar')).toBe('ayse.gul.caglar');
    expect(roleFromText('Rehber öğretmen')).toBe('GUIDANCE_TEACHER');
    expect(roleFromText('')).toBe('TEACHER');
    expect(roleFromText('Branş öğretmeni')).toBe('TEACHER');
  });

  it('the Excel template columns are read in Turkish', () => {
    const rows = parseStaffRows('Ad Soyad;Telefon;E-posta;Rol\nAYŞE KAYA;0532 000 00 01;;Öğretmen\n\nMEHMET DEMİR;0533 000 00 02;m@ornek.com;Rehber öğretmen');
    expect(rows).toEqual([{ displayName: 'AYŞE KAYA', phone: '0532 000 00 01', email: '', role: 'Öğretmen' }, { displayName: 'MEHMET DEMİR', phone: '0533 000 00 02', email: 'm@ornek.com', role: 'Rehber öğretmen' }]);
    const card = staffCards('Okul', [{ id: 'x', displayName: 'A', role: 'TEACHER', phone: '05320000001', email: null, username: 'ozkan-a', password: 'P' }])[0];
    expect(card.username).toBe('0532 000 00 01');
  });

  it('manager adds teachers by phone; they sign in with the phone; the manager resets a forgotten password', async () => {
    const t = await setup();
    try {
      const rows = [
        { displayName: 'Ayşe Kaya', phone: '0532 000 00 01', role: 'Öğretmen' },
        { displayName: 'Mehmet Demir', phone: '+90 533 000 00 02', email: 'mehmet@ornek.com', role: 'Rehber öğretmen' },
        { displayName: 'Telefonsuz', phone: '', role: 'Öğretmen' },
        { displayName: 'Aynı Telefon', phone: '05320000001', role: 'Öğretmen' },
        { displayName: 'Müdür Olmak İsteyen', phone: '0534 000 00 03', role: 'Kurum yöneticisi' },
      ];
      const preview = await t.as('mgr', '/api/staff-accounts', 'POST', { rows, preview: true });
      expect(preview.status, preview.text).toBe(200);
      expect(preview.data.toCreate).toBe(2);
      expect(preview.data.problems.map((p: any) => p.row)).toEqual([3, 4, 5]);
      expect(t.db.prepare(`SELECT count(*) c FROM users WHERE display_name='Ayşe Kaya'`).get()).toMatchObject({ c: 0 });

      const made = await t.as('mgr', '/api/staff-accounts', 'POST', { rows });
      expect(made.status, made.text).toBe(201);
      const ayse = made.data.created.find((c: any) => c.displayName === 'Ayşe Kaya');
      expect(ayse).toMatchObject({ role: 'TEACHER', phone: '05320000001', username: 'ozkan-ayse.kaya' });
      expect(ayse.password.length).toBeGreaterThanOrEqual(8);
      expect(made.data.created.find((c: any) => c.displayName === 'Mehmet Demir')).toMatchObject({ role: 'GUIDANCE_TEACHER', phone: '05330000002' });
      const row = t.db.prepare(`SELECT institution_id,must_change_password,phone FROM users WHERE username='ozkan-ayse.kaya'`).get() as any;
      expect(row).toMatchObject({ institution_id: 'school', must_change_password: 1, phone: '05320000001' });

      // the teacher signs in with the phone, however written, or with the fallback user name
      for (const identifier of ['0532 000 00 01', '+905320000001', '5320000001', 'ozkan-ayse.kaya']) {
        const r = await t.as(null, '/api/auth/login', 'POST', { identifier, password: ayse.password });
        expect(r.status, `${identifier}: ${r.text}`).toBe(200);
      }
      expect((await t.as(null, '/api/auth/login', 'POST', { identifier: '05320000001', password: 'yanlis-sifre-1' })).status).toBe(401);

      // the same phone again, in this school or in another, never makes a second account
      const again = await t.as('mgr', '/api/staff-accounts', 'POST', { rows: [{ displayName: 'Ayşe Kaya', phone: '05320000001' }] });
      expect(again.data.created).toEqual([]);
      const elsewhere = await t.as('mgr2', '/api/staff-accounts', 'POST', { rows: [{ displayName: 'Ayşe Kaya', phone: '05320000001' }] });
      expect(elsewhere.data.created).toEqual([]);
      expect(elsewhere.data.problems[0].message).toMatch(/başka bir kurumda/);

      // reset: the old password stops working, the new one works; another school's manager and a teacher cannot
      const id = ayse.id;
      expect((await t.as('mgr2', `/api/staff-accounts/${id}/reset-password`, 'POST', {})).status).toBe(404);
      expect((await t.as('teacher', `/api/staff-accounts/${id}/reset-password`, 'POST', {})).status).toBe(403);
      const reset = await t.as('mgr', `/api/staff-accounts/${id}/reset-password`, 'POST', {});
      expect(reset.status, reset.text).toBe(200);
      expect(reset.data.card).toMatchObject({ displayName: 'Ayşe Kaya', phone: '05320000001' });
      expect((await t.as(null, '/api/auth/login', 'POST', { identifier: '05320000001', password: ayse.password })).status).toBe(401);
      expect((await t.as(null, '/api/auth/login', 'POST', { identifier: '05320000001', password: reset.data.card.password })).status).toBe(200);
      expect((await t.as('mgr', '/api/staff-accounts/mgr/reset-password', 'POST', {})).status).toBe(404);

      // Super Admin may add a manager; the request must come from the app
      const sa = await t.as('admin', '/api/staff-accounts', 'POST', { institutionId: 'school', rows: [{ displayName: 'Yeni Müdür', phone: '0535 000 00 04', role: 'Kurum yöneticisi' }] });
      expect(sa.data.created[0]).toMatchObject({ role: 'INSTITUTION_MANAGER' });
    } finally { t.db.close(); }
  }, 90000);
});
