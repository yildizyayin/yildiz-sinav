// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

/** Test Hazırla, Kazanım Testi (owner, 1 Dec 2026): "kazanımlar liste şeklinde, yanlarında kutucuk olsun, tik yapınca seçmiş olsun" — any number of outcomes from any unit. */
const calls: Array<[string, string, any]> = [];
let brand: any = { institutionId: 'school', institutionName: 'Yıldız Koleji', hasLogo: false, canUpload: false };
let checked: any = null;
let items = [
  { position: 1, id: 'q1', stem: 'Kuvvet nedir?', options: [{ label: 'A', text: 'İtme' }, { label: 'B', text: 'Renk' }], band: 'EASY', outcomes: 'FB.5.2.1' },
  { position: 2, id: 'q2', stem: 'Sürtünme nerede vardır?', options: [{ label: 'A', text: 'Her yerde' }, { label: 'B', text: 'Hiçbir yerde' }], band: 'MEDIUM', outcomes: 'FB.5.2.2' },
];
vi.mock('../src/auth', () => ({ useAuth: () => ({ user: { id: 'u1', role: 'TEACHER' } }) }));
vi.mock('../src/api', () => ({
  api: async (url: string, init?: any) => {
    calls.push([init?.method || 'GET', url, init?.body ? JSON.parse(init.body) : null]);
    if (url.startsWith('/api/platform/studio/catalog')) {
      const q = new URL(url, 'https://x').searchParams;
      if (q.get('outcomeCodes') || q.get('questionCount')) return { available: q.get('outcomeCodes') === 'FB.5.1.1' ? 0 : 40, bands: {} };
      if (!q.get('subjectId')) return { subjects: [{ id: 'sub_fen', name: 'Fen Bilimleri', approved: 60 }] };
      return { outcomes: [
        { code: 'FB.5.1.1', title: 'Güneş’in yapısını açıklar.', unit: '1. Ünite: Gökyüzündeki Komşularımız Ve Biz', topic: '', academicYear: '2027-2028', approved: 0 },
        { code: 'FB.5.2.1', title: 'Kuvveti tanır.', unit: '2. Ünite: Kuvveti Tanıyalım', topic: '', academicYear: '2027-2028', approved: 25 },
        { code: 'FB.5.2.2', title: 'Sürtünmeyi açıklar.', unit: '2. Ünite: Kuvveti Tanıyalım', topic: '', academicYear: '2027-2028', approved: 20 },
      ] };
    }
    if (url === '/api/platform/studio' && init?.method === 'POST') return { ok: true, id: 'std_new' };
    if (url === '/api/teacher-tests/branding') return brand;
    if (url === '/api/teacher-tests/t1') return { test: { id: 't1', title: 'Kuvveti Tanıyalım · Ünite testi', type: 'WORKSHEET', gradeLevel: 5, subject: 'Fen Bilimleri', status: 'DRAFT', locked: false, doc: { id: 't1', config_json: '{"bookletCodes":["A","B"]}' } }, checked, deliveries: [] };
    if (url.includes('/items')) return { items };
    if (url.endsWith('/swap')) { items = [{ ...items[0], id: 'q9', stem: 'Yeni soru' }, items[1]]; return { ok: true, to: 'q9' }; }
    if (url.endsWith('/remove-question')) { items = [items[0]]; return { ok: true }; }
    if (url.endsWith('/check')) { checked = { by: 'Ayşe', at: 'now' }; return { ok: true }; }
    if (url.endsWith('/print')) return { ok: true };
    return {};
  },
}));
import { TestPrepare } from '../src/pages/TestPrepare';
import { TestReady } from '../src/pages/TestReady';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const roots: any[] = [];
afterEach(async () => { for (const r of roots.splice(0)) await act(async () => r.unmount()); document.body.innerHTML = ''; calls.length = 0; checked = null; });
const settle = async () => { for (let i = 0; i < 4; i++) await act(async () => { await new Promise((r) => setTimeout(r, 300)); }); };
async function mount(path: string) {
  const node = document.createElement('div'); document.body.append(node);
  const root = createRoot(node); roots.push(root);
  await act(async () => root.render(createElement(MemoryRouter, { initialEntries: [path] }, createElement(Routes, null,
    createElement(Route, { path: '/soru-havuzu/hazirla', element: createElement(TestPrepare) }),
    createElement(Route, { path: '/soru-havuzu/hazirla/:testId', element: createElement(TestReady) }),
    createElement(Route, { path: '/board/:id', element: createElement('div', { id: 'board' }) })))));
  await settle();
  return node;
}
const btn = (node: Element, t: string) => [...node.querySelectorAll('button')].find((b) => b.textContent?.includes(t)) as HTMLButtonElement;

const box = (node: Element, code: string) => [...node.querySelectorAll('.tp-oitem')].find((l) => l.textContent?.includes(code))!.querySelector('input') as HTMLInputElement;

it('ticks outcomes from more than one unit and makes one test of them', { timeout: 20000 }, async () => {
  const node = await mount('/soru-havuzu/hazirla');
  await act(async () => { btn(node, 'Kazanım Testi').click(); }); await settle();
  expect(node.querySelector('#tp-outcome')?.textContent).toBe('Hangi kazanımlar?');
  expect(node.querySelectorAll('.tp-oitem input[type=checkbox]')).toHaveLength(2);
  expect(box(node, 'FB.5.2.1').checked).toBe(true);                                    // the first one with questions
  expect(box(node, 'FB.5.2.2').checked).toBe(false);
  await act(async () => { box(node, 'FB.5.2.2').click(); }); await settle();
  expect(node.querySelector('.tp-picked')?.textContent).toContain('2 kazanım seçili');
  await act(async () => { (node.querySelectorAll('.tp-unit')[0] as HTMLButtonElement).click(); }); await settle();
  expect(node.querySelectorAll('.tp-oitem')).toHaveLength(1);
  await act(async () => { box(node, 'FB.5.1.1').click(); }); await settle();
  expect(node.querySelector('.tp-picked')?.textContent).toContain('3 kazanım seçili · 2 ünite');
  expect(node.querySelector('.tp-bar strong')?.textContent).toContain('3 kazanım');
  expect(calls.some(([, u]) => u.includes('outcomeCodes=FB.5.2.1%2CFB.5.2.2%2CFB.5.1.1'))).toBe(true);
  await act(async () => { btn(node, 'Testi hazırla').click(); });
  const post = calls.find(([m, u]) => m === 'POST' && u === '/api/platform/studio')!;
  expect(post[2]).toMatchObject({ title: '3 kazanım (FB.5.2.1, FB.5.2.2, FB.5.1.1) · Kazanım testi', outcomeCodes: ['FB.5.2.1', 'FB.5.2.2', 'FB.5.1.1'] });
});

it('one tick selects a whole unit; clearing asks for at least one outcome', { timeout: 20000 }, async () => {
  const node = await mount('/soru-havuzu/hazirla');
  await act(async () => { btn(node, 'Kazanım Testi').click(); }); await settle();
  const all = node.querySelector('.tp-oall input') as HTMLInputElement;
  expect(all.checked).toBe(false);
  await act(async () => { all.click(); }); await settle();
  expect(box(node, 'FB.5.2.2').checked).toBe(true);
  expect(node.querySelector('.tp-oall')?.textContent).toContain('2/2');
  await act(async () => { btn(node, 'Seçimi temizle').click(); }); await settle();
  expect(node.querySelector('.tp-bar')?.textContent).toContain('Önce en az bir kazanım seç.');
  expect(btn(node, 'Testi hazırla').disabled).toBe(true);
});
