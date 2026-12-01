// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('../src/api', async () => { const real = await vi.importActual<any>('../src/api'); return { ...real, api: mocks.api }; });
import { OwnQuestionForm } from '../src/components/OwnQuestionForm';
import { QuickTestEditor } from '../src/pages/QuickTestEditor';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

/** Karma sınav 2b (owner, 1 Dec 2026): writing a fill-in question and grading an open answer. Synthetic data. */
const tick = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const mount = async (el: any) => { const node = document.createElement('div'); document.body.append(node); const root = createRoot(node); await act(async () => root.render(el)); await tick(); return { node, root }; };
const btn = (node: HTMLElement, t: string) => [...node.querySelectorAll('button')].find((b) => b.textContent?.trim() === t || b.textContent?.includes(t)) as HTMLButtonElement;
const type = (el: HTMLTextAreaElement | HTMLInputElement, v: string) => act(async () => { const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });

it('a fill-in question: blanks in the stem get answer boxes, and the key goes with the question', async () => {
  mocks.api.mockReset(); mocks.api.mockImplementation(async (_u: string, o?: any) => o?.method === 'POST' ? { questionId: 'q1' } : { subjects: [] });
  const { node, root } = await mount(createElement(OwnQuestionForm, { testId: 't1', optionCount: 4, onAdded: vi.fn() }));
  try {
    await act(async () => btn(node, 'Kendim yazayım').click()); await tick();
    await act(async () => btn(node, 'Boşluk doldurma').click());
    await type(node.querySelector('textarea')!, 'Türkiye’nin başkenti ___ şehridir, en kalabalık şehri ___.');
    const inputs = [...node.querySelectorAll('.own-blanks input')] as HTMLInputElement[];
    expect(inputs).toHaveLength(2);
    await type(inputs[0], 'Ankara'); await type(inputs[1], 'İstanbul / Istanbul');
    await act(async () => (node.querySelector('.own-rights input') as HTMLElement).click());
    await act(async () => btn(node, 'Teste ekle').click()); await tick();
    const post = mocks.api.mock.calls.find((c) => c[1]?.method === 'POST')!;
    expect(JSON.parse(post[1].body)).toMatchObject({ type: 'FILL', blanks: ['Ankara', 'İstanbul / Istanbul'], rightsDeclared: true });
  } finally { root.unmount(); node.remove(); }
});

it('the teacher sees who waits for points and grades an open answer', async () => {
  const test = { id: 't1', title: 'Karma', option_count: 4, source_kind: 'CROP', settings: {} };
  const qs = [{ id: 'm', kind: 'BANK', qtype: 'MC', correctAnswer: 'A', ready: true, stem: 'S', options: ['a', 'b', 'c', 'd'] }, { id: 'o', kind: 'BANK', qtype: 'OPEN', ready: true, points: 10, stem: 'Açıklayınız.', answerLines: 4, key: { rubric: '' } }];
  const grading = { ok: true, pendingAttempts: 1, questions: [{ id: 'o', no: 2, qtype: 'OPEN', stem: 'Açıklayınız.', max: 10, keyText: 'Işık ve su', answers: [{ attemptId: 'a1', name: 'Ada Yıldız', number: '5', status: 'PENDING', answer: 'Bitkiler besin yapar.', earned: null, grade: null }] }] };
  mocks.api.mockReset();
  mocks.api.mockImplementation(async (u: string, o?: any) => {
    if (u.endsWith('/grading')) return grading;
    if (u.includes('/results')) return { ok: true, pointsMode: true, attempts: [{ id: 'a1', taker_name: 'Ada Yıldız', taker_number: '5', submitted_at: '2026-12-01 10:00:00', pending_count: 1, earned_points: 1, total_points: 11, score: 9.09 }], stats: [] };
    if (o?.method === 'POST') return { ok: true };
    return { ok: true, test, questions: qs, sessions: [], pending: 1 };
  });
  const { node, root } = await mount(createElement(MemoryRouter, { initialEntries: ['/quick-tests/t1'] }, createElement(Routes, null, createElement(Route, { path: '/quick-tests/:id', element: createElement(QuickTestEditor) }))));
  try {
    expect(node.textContent).toContain('Açık uçlu');
    expect(node.textContent).toContain('Toplam puan: 11');
    expect(node.textContent).toContain('1 öğrenci puan bekliyor');
    await act(async () => btn(node, 'Sonuçlar').click()); await tick();
    expect(node.textContent).toContain('1/11');
    expect(node.textContent).toContain('Puan bekliyor');
    await act(async () => btn(node, 'Puanlamaya başla').click()); await tick();
    expect(node.textContent).toContain('Bitkiler besin yapar.');
    await type(node.querySelector('input[aria-label="Ada Yıldız puanı"]') as HTMLInputElement, '7');
    await act(async () => btn(node, 'Kaydet').click()); await tick();
    const post = mocks.api.mock.calls.find((c) => c[1]?.method === 'POST')!;
    expect(post[0]).toBe('/api/quick-tests/t1/attempts/a1/grades');
    expect(JSON.parse(post[1].body)).toEqual({ grades: { o: { points: 7 } } });
  } finally { root.unmount(); node.remove(); }
});
