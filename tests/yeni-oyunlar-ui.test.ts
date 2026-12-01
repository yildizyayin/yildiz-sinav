// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

/**
 * Yeni oyunlar (owner, 1 Dec 2026): Gezegen Kartları (hafıza), Uzay Telsizi (boşluk), Yörünge Hesabı (adım adım),
 * Kara Delik (final). Each item is checked once on the server; the key arrives only with the check. Synthetic data.
 */
const calls: [string, any][] = [];
vi.mock('../src/api', () => ({
  api: async (url: string, init: any) => {
    const body = JSON.parse(init.body); calls.push([url, body]);
    const r = body.response || {};
    if (url.endsWith('/check')) {
      if (r.pairs) return { ok: true, correct: true, partial: 1, key: { pairs: [['a', '1'], ['b', '2']] }, explanation: null };
      if (r.blanks) return { ok: true, correct: false, partial: 0.5, key: { blanks: { x: { accept: ['kendisi'] }, y: { numeric: { value: 25 } } } }, explanation: null };
      if (r.steps) return { ok: true, correct: true, partial: 1, key: { steps: { s1: { numeric: { value: 36 } }, s2: { numeric: { value: 16 } } } }, explanation: null };
      return { ok: true, correct: r.answer === 'A', partial: 0, key: { correct: 'A' }, explanation: null };
    }
    return { session: { id: 's', status: 'SUBMITTED', correct: 1, itemCount: 1, xp: 10 }, items: [] };
  },
}));
import { UniverseArcade, arcadeGame, arcadeGameV2, looksRight } from '../src/components/universe/UniverseArcade';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; calls.length = 0; });

const outcome = { id: 'o1', code: 'M.6.1.2', title: 'Doğal sayılarla işlemler' };
const data = (kind: string, items: any[]) => ({ session: { id: 's', template: { kind, title: 'Oyun' }, outcome, gradeLevel: 6, itemCount: items.length, timed: false, secondsPerItem: null }, items });
const memory = { seq: 1, kind: 'PAIRS', repeat: false, content: { mode: 'MEMORY', left: [{ id: 'a', text: 'Asal' }, { id: 'b', text: 'Çarpan' }], right: [{ id: '1', text: 'Yalnız 1’e ve kendisine bölünür' }, { id: '2', text: 'Tam bölen' }] } };
const cloze = { seq: 1, kind: 'CLOZE', repeat: false, content: { text: 'Kare, sayının [x] ile çarpımıdır; 5² = [y].' } };
const steps = { seq: 1, kind: 'STEPS', repeat: false, content: { problem: '3 × 12 − 20 = ?', steps: [{ id: 's1', prompt: '3 × 12' }, { id: 's2', prompt: 'Sonuç' }] } };
const q = { seq: 2, kind: 'QUESTION', repeat: false, content: { stem: '2 + 2?', options: [{ key: 'A', text: '4' }, { key: 'B', text: '5' }] } };
const mount = async (d: any) => { const node = document.createElement('div'); document.body.append(node); await act(async () => createRoot(node).render(createElement(MemoryRouter, null, createElement(UniverseArcade, { data: d, onDone: () => {} })))); return node; };
const btn = (n: HTMLElement, t: string) => [...n.querySelectorAll('button')].find((b) => b.textContent?.includes(t)) as HTMLButtonElement;
const type = (el: HTMLInputElement, v: string) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });

it('opens the new games only for their own kinds; the old chooser is unchanged', () => {
  expect(arcadeGame(data('MEMORY', [memory]) as any)).toBe(null);
  expect(arcadeGameV2(data('MEMORY', [memory]) as any)).toBe('cards');
  expect(arcadeGameV2(data('FILL', [cloze]) as any)).toBe('radio');
  expect(arcadeGameV2(data('MATH_STEPS', [steps]) as any)).toBe('orbit');
  expect(arcadeGameV2(data('FINAL', [q, cloze, steps]) as any)).toBe('blackhole');
  expect(arcadeGameV2(data('FINAL', [q, { seq: 3, kind: 'HOTSPOT', content: {} }]) as any)).toBe(null);
  expect(arcadeGameV2(data('CHOICE', [q]) as any)).toBe('meteor');
  expect(arcadeGameV2(data('VISUAL', [{ seq: 1, kind: 'HOTSPOT', content: {} }]) as any)).toBe(null);
});

it('marks typed answers for display like the server', () => {
  expect(looksRight({ accept: ['Kendisi'] }, ' kendisi. ')).toBe(true);
  expect(looksRight({ numeric: { value: 2.5 } }, '2,5')).toBe(true);
  expect(looksRight({ accept: ['ılık'] }, 'ilik')).toBe(false);
});

it('Gezegen Kartları: two cards of the two kinds make a pair; the whole set is checked once', async () => {
  const n = await mount(data('MEMORY', [memory]));
  const card = (t: string) => [...n.querySelectorAll('.am-card')].find((b) => b.querySelector('.am-front')!.textContent!.includes(t)) as HTMLElement;
  for (const t of ['Asal', 'Yalnız', 'Çarpan', 'Tam bölen']) await act(async () => card(t).click());
  expect(n.querySelectorAll('.am-card.paired')).toHaveLength(4);
  await act(async () => btn(n, 'Kontrol et').click());
  expect(calls.filter(([u]) => u.endsWith('/check'))).toEqual([['/api/student-standard/universe/sessions/s/items/1/check', { response: { pairs: [['a', '1'], ['b', '2']] } }]]);
  expect(n.querySelectorAll('.am-card.ok')).toHaveLength(4);
});

it('Uzay Telsizi: sends the blanks, shows the right word under a wrong one', async () => {
  const n = await mount(data('FILL', [cloze]));
  const [a, b] = [...n.querySelectorAll('.am-slot input')] as HTMLInputElement[];
  await type(a, 'kendisi'); await type(b, '20');
  await act(async () => btn(n, 'Gönder').click());
  expect(calls.find(([u]) => u.endsWith('/check'))![1]).toEqual({ response: { blanks: { x: 'kendisi', y: '20' } } });
  expect(n.querySelector('.am-slot.ok')).not.toBeNull();
  expect(n.querySelector('.am-slot.no small')?.textContent).toBe('25');
});

it('Yörünge Hesabı: steps open one after another and are checked together', async () => {
  const n = await mount(data('MATH_STEPS', [steps]));
  const inputs = () => [...n.querySelectorAll('.am-steps input')] as HTMLInputElement[];
  expect(inputs()[1].disabled).toBe(true);
  await type(inputs()[0], '36');
  expect(inputs()[1].disabled).toBe(false);
  await type(inputs()[1], '16');
  await act(async () => btn(n, 'Hesabı kontrol et').click());
  expect(calls.find(([u]) => u.endsWith('/check'))![1]).toEqual({ response: { steps: { s1: '36', s2: '16' } } });
  expect(n.querySelector('.am-orbit.done')).not.toBeNull();
});

it('Kara Delik: each item plays its own game and the escape bar counts correct answers', async () => {
  const n = await mount(data('FINAL', [{ ...q, seq: 1 }, { ...cloze, seq: 2 }]));
  expect(n.querySelector('.am-bh-bar small')?.textContent).toBe('1/2 · 0 doğru');
  await act(async () => (n.querySelector('[aria-label="A) 4"]') as HTMLElement).click());
  expect(n.querySelector('.am-bh-bar small')?.textContent).toBe('1/2 · 1 doğru');
  await act(async () => btn(n, 'Devam').click());
  expect(n.querySelector('.am-radio')).not.toBeNull();
});
