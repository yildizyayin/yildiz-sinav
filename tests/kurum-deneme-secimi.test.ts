import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeInstitutionCreateBody } from '../worker/lib/institution-onboarding';

/** Owner, 10 Dec 2026: "7 günlük deneme benim kararıma bağlı olsun". The form starts with the trial off; ticking it still starts one. */
const src = readFileSync(new URL('../src/pages/Institutions.tsx', import.meta.url), 'utf8');

it('the institution form opens with the 7-day trial unticked', () => {
  expect(src).toMatch(/startTrial: false/);
  expect(src).not.toMatch(/startTrial: true/);
});

it('an explicit choice reaches the server either way', () => {
  const base = { name: 'Sentetik Okul', city: 'İzmir', district: 'Konak', academicYear: '2026-2027', manager: { displayName: 'Yönetici', username: 'sentetik.yonetici', password: 'Gecici1234!' } } as any;
  expect(normalizeInstitutionCreateBody({ ...base, startTrial: false }).startTrial).toBe(false);
  expect(normalizeInstitutionCreateBody({ ...base, startTrial: true }).startTrial).toBe(true);
});
