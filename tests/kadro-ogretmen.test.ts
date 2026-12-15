import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { phoneDigits } from '../src/components/StaffAccounts';

/**
 * Kadro (owner, 15 Dec 2026 test notları): "kadroda öğretmen listesi ayrı bir şekilde olmalı. öğretmene otomatik şifre
 * vermiyor … öğretmen kayıt esnasında telefon kutusu harfte sınırsız rakamda yazılıyor bu olmamalı". Synthetic data only.
 */
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

it('the phone box keeps digits only, at most 11', () => {
  expect(phoneDigits('05a3b2 111-22-33 4455')).toBe('05321112233');
  expect(phoneDigits('abc')).toBe('');
  const f = src('src/components/StaffAccounts.tsx');
  expect(f).toContain('maxLength={11}'); expect(f).toContain('phoneDigits(e.target.value)');
});

it('a new teacher gets a temporary password that is shown on screen; teachers have their own list', async () => {
  const t = await evaluatedExam('direct');
  try {
    const r = await t.request('/api/staff-accounts', 'POST', { institutionId: 'school', rows: [{ displayName: 'Deneme Öğretmen', phone: '05321112233', email: '', role: 'Öğretmen' }, { displayName: 'Harfli Telefon', phone: '0532abc', email: '', role: 'Öğretmen' }], preview: false, invite: true }, 'admin');
    expect(r.response.status, r.text).toBe(201);
    expect(r.data.created).toHaveLength(1);
    expect(r.data.created[0]).toMatchObject({ displayName: 'Deneme Öğretmen', phone: '05321112233' });
    expect(String(r.data.created[0].password || '').length).toBeGreaterThanOrEqual(8);
    expect(r.data.problems).toHaveLength(1);
    const u = t.db.prepare(`SELECT role,must_change_password m FROM users WHERE display_name='Deneme Öğretmen'`).get() as any;
    expect(u).toEqual({ role: 'TEACHER', m: 1 });
    const ui = src('src/components/StaffAccounts.tsx'), page = src('src/pages/Users.tsx');
    expect(ui).toContain('<code>{c.password}</code>');
    expect(page).toContain('Öğretmenler ('); expect(page).toContain('Kurum yöneticileri');
    expect(page).toContain('yeni geçici şifre: ${c.password}');
  } finally { t.db.close(); }
}, 60000);
