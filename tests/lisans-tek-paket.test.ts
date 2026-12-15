import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * Tek paket lisans ve öğrenci kotası (owner, 15 Dec 2026: "lisans ve modüller karmaşık aslında demo ve yıllık lisansımız
 * olacak premium vs gibi gerekli değil tek paketimiz olacak … panelde lisansla belirtilen öğrenci sayısı örnek 500
 * kayıtlı 485 gibi olmalı 501 yapamaz yada ek paket alması gerekli … 1 kurumun 20 yada 1500 yada 5000 öğrencisi
 * olabilir"). Synthetic data only.
 */
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const body = (o: any) => ({ sourceType: 'MANUAL', name: 'Kota Okulu', city: 'Ankara', district: 'Çankaya', institutionType: 'PRIVATE_SCHOOL', ownership: 'PRIVATE', academicYear: '2026-2027', studentLimit: 3, packageCode: 'STANDARD', features: ['EXAM_CENTER', 'GUIDANCE_TESTS', 'QUESTION_BANK', 'GAMES', 'MOBILE_API'], manager: { displayName: 'Kota Müdür', username: `kota.${o.licenseType || 'x'}`, password: 'GeciciSifre1' }, ...o });

it('the form offers only Demo or Annual plus a student count; no package or module choice', () => {
  const f = src('src/pages/Institutions.tsx');
  expect(f).toContain("licenseType: form.licenseType");
  expect(f).toContain('Demo (7 gün)'); expect(f).toContain('Yıllık lisans'); expect(f).toContain('Öğrenci sayısı *');
  expect(f).not.toContain('<option value="PREMIUM">'); expect(f).not.toContain('Kullanıcı limiti'); expect(f).not.toContain('toggleFeature');
});

it('Annual opens a 365-day licence, Demo a 7-day one; an unknown type is refused', async () => {
  const t = await evaluatedExam('direct');
  try {
    const a = await t.request('/api/institutions', 'POST', body({ licenseType: 'ANNUAL' }), 'admin');
    expect(a.response.status, a.text).toBe(201);
    expect(a.data.license).toMatchObject({ planCode: 'ANNUAL' }); expect(a.data.license.daysRemaining).toBeGreaterThan(360);
    const feats = t.db.prepare('SELECT count(*) n FROM institution_feature_overrides WHERE institution_id=? AND enabled=1').get(a.data.institution.id) as any;
    expect(feats.n).toBe(5);
    const d = await t.request('/api/institutions', 'POST', body({ licenseType: 'DEMO', name: 'Demo Okulu' }), 'admin');
    expect(d.response.status, d.text).toBe(201);
    expect(d.data.license).toMatchObject({ planCode: 'TRIAL_7_DAY' }); expect(d.data.license.daysRemaining).toBeLessThanOrEqual(7);
    const bad = await t.request('/api/institutions', 'POST', body({ licenseType: 'PREMIUM', name: 'Kötü Okul' }), 'admin');
    expect(bad.response.status).toBe(400);
    const list = await t.request('/api/institutions', 'GET', undefined, 'admin');
    expect(list.data.institutions.find((r: any) => r.id === a.data.institution.id)).toMatchObject({ student_limit: 3, active_students: 0 });
  } finally { t.db.close(); }
}, 60000);

it('a list that would pass the licensed count is refused whole; one that fits goes in and the panel shows used / limit', async () => {
  const t = await evaluatedExam('direct');
  Object.assign(t.env, { FILES: { put: async () => undefined, get: async () => null, delete: async () => undefined } });
  try {
    const a = await t.request('/api/institutions', 'POST', body({ licenseType: 'ANNUAL' }), 'admin');
    const inst = a.data.institution.id;
    const q0 = await t.request(`/api/institution/student-quota?institutionId=${inst}`, 'GET', undefined, 'admin');
    expect(q0.data.quota).toMatchObject({ limit: 3, used: 0, left: 3 });
    const preview = async (rows: string[]) => { const fd = new FormData(); fd.append('file', new File([['numara;ad_soyad;sınıf', ...rows].join('\n')], 'liste.csv', { type: 'text/csv' })); fd.append('sourceSystem', 'EXCEL_CSV'); fd.append('institutionId', inst); const r = await t.request('/api/imports/preview', 'POST', fd as any, 'admin'); expect(r.response.status, r.text).toBeLessThan(300); return r.data.importJobId as string; };
    const big = await preview(['1;ALFA BİR;5/A', '2;BETA İKİ;5/A', '3;GAMA ÜÇ;5/B', '4;DELTA DÖRT;6/A']);
    const c1 = await t.request(`/api/imports/${big}/commit`, 'POST', undefined, 'admin');
    expect(c1.response.status, c1.text).toBe(409);
    expect(c1.data.error.code).toBe('LICENSE_LIMIT_REACHED'); expect(c1.data.error.message).toContain('Lisans 3 öğrenci'); expect(c1.data.error.message).toContain('ek paket');
    expect((t.db.prepare('SELECT count(*) n FROM student_enrollments WHERE institution_id=?').get(inst) as any).n).toBe(0);
    const ok = await preview(['1;ALFA BİR;5/A', '2;BETA İKİ;5/A', '3;GAMA ÜÇ;5/B']);
    const c2 = await t.request(`/api/imports/${ok}/commit`, 'POST', undefined, 'admin');
    expect(c2.response.status, c2.text).toBe(200); expect(c2.data.created).toBe(3);
    const q1 = await t.request(`/api/institution/student-quota?institutionId=${inst}`, 'GET', undefined, 'admin');
    expect(q1.data.quota).toMatchObject({ limit: 3, used: 3, left: 0 });
    expect((t.db.prepare('SELECT licensed_student_count n FROM institution_license_state WHERE institution_id=?').get(inst) as any).n).toBe(3);
    const one = await preview(['9;EPSİLON DOKUZ;5/A']);
    expect((await t.request(`/api/imports/${one}/commit`, 'POST', undefined, 'admin')).response.status).toBe(409);
    expect(src('src/components/StudentBulkImport.tsx')).toContain('/api/institution/student-quota');
  } finally { t.db.close(); }
}, 60000);
