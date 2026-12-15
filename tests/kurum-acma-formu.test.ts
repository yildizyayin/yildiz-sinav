import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { IL_ILCE, ILLER, ilceleri, levelLabel, parseLevels } from '../src/lib/trIller';
import { cleanPhone } from '../src/components/InstitutionFields';

/**
 * Kurum açma formu (owner, 15 Dec 2026 test notları): "il manuel yazıyorsun doğru değil orada liste gelmesi gerekli,
 * ilçede aynı şekilde ili yazdıktan sonra o ilin içerisindeki ilçeler gelmeli. eğitim seviyesi tikli olması gerekli …
 * kurum açarken logo alanı yok … telefon kutusu harfte sınırsız rakamda yazılıyor". Synthetic data only.
 */
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

it('has the 81 provinces and 973 districts, each district under its own province, in Turkish order', () => {
  expect(ILLER).toHaveLength(81);
  expect(Object.values(IL_ILCE).reduce((n, d) => n + d.length, 0)).toBe(973);
  expect(ILLER.slice(0, 4)).toEqual(['Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı']);
  expect(ilceleri('Ankara')).toContain('Çankaya');
  expect(ilceleri('İstanbul')).toEqual(expect.arrayContaining(['Kadıköy', 'Pendik', 'Kartal']));
  expect(ilceleri('İzmir')).toContain('Konak');
  expect(ilceleri('Ankara')).not.toContain('Kadıköy');
  expect(ilceleri('Yok')).toEqual([]);
});

it('education levels are ticked codes, phones keep digits only (max 11)', () => {
  expect(parseLevels('ORTAOKUL,LISE')).toEqual(['ORTAOKUL', 'LISE']);
  expect(levelLabel('ILKOKUL,ORTAOKUL,LISE')).toBe('İlkokul, Ortaokul, Lise');
  expect(cleanPhone('0(532) abc 123-45-67 999')).toBe('05321234567');
});

it('the create form and the card use lists, tick boxes, digit-only phones and a logo picker', () => {
  const form = src('src/pages/Institutions.tsx'), card = src('src/components/InstitutionCardDialog.tsx');
  for (const f of [form, card]) { expect(f).toContain('<CityDistrictSelect'); expect(f).toContain('<EducationLevelChecks'); expect(f).toContain('<PhoneInput'); }
  expect(form).not.toMatch(/İl \*<input/); expect(form).not.toContain('placeholder="İlkokul, ortaokul, lise..."');
  expect(form).toContain('/api/platform/studio/branding/logo?institutionId=');
  expect(card).toContain('<LogoUpload');
});

it('a new institution keeps the picked province, district and levels, and the super admin can give it a logo', async () => {
  const t = await evaluatedExam('direct');
  const files = new Map<string, Uint8Array>();
  Object.assign(t.env, { FILES: { put: async (k: string, v: Uint8Array) => { files.set(k, v); }, get: async () => null, delete: async () => undefined } });
  try {
    const r = await t.request('/api/institutions', 'POST', { sourceType: 'MANUAL', name: 'Deneme Koleji', city: 'İzmir', district: 'Bornova', institutionType: 'PRIVATE_SCHOOL', ownership: 'PRIVATE', educationLevel: 'ORTAOKUL,LISE', academicYear: '2026-2027', studentLimit: 300, userLimit: 0, packageCode: 'STANDARD', features: [], contactPhone: '05321234567', manager: { displayName: 'Deneme Müdür', username: 'deneme.mudur', phone: '05320000000', password: 'GeciciSifre1' } }, 'admin');
    expect(r.response.status, r.text).toBe(201);
    const id = r.data.institution.id;
    const row = t.db.prepare('SELECT city,district,education_level FROM institutions WHERE id=?').get(id) as any;
    expect(row).toEqual({ city: 'İzmir', district: 'Bornova', education_level: 'ORTAOKUL,LISE' });
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const fd = new FormData(); fd.append('file', new File([png], 'logo.png', { type: 'image/png' }));
    const up = await t.request(`/api/platform/studio/branding/logo?institutionId=${id}`, 'POST', fd as any, 'admin');
    expect(up.response.status, up.text).toBe(200);
    const g = await t.request(`/api/platform/studio/branding/logo?institutionId=${id}`, 'GET', undefined, 'admin');
    expect(g.data.hasLogo).toBe(true);
    expect([...files.keys()][0]).toMatch(new RegExp(`^branding/${id}/print-logo-`));
  } finally { t.db.close(); }
}, 60000);
