// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('../src/api', async () => { const real = await vi.importActual<any>('../src/api'); return { ...real, api: mocks.api }; });
import { MakeupSuggestions, makeupSentence } from '../src/components/MakeupSuggestions';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

/** Telafi önerisi (owner, 1 Dec 2026): who missed which outcome, and one tap gives a review task. Synthetic data. */
const g = { classId: 'c5a', className: '5/A', date: '2026-11-24', outcome: { id: 'o1', code: 'M.5.1.2', title: 'Basamak değeri' }, students: [{ id: 's1', name: 'ELİF ARSLAN' }, { id: 's2', name: 'MERT ÇELİK' }, { id: 's3', name: 'ADA YURT' }] };
it('says it plainly', () => {
  expect(makeupSentence({ ...g, students: [g.students[0]] })).toBe('5/A: Elif Arslan, 24 Kasım dersinde işlediğiniz M.5.1.2 “Basamak değeri” kazanımını kaçırdı.');
  expect(makeupSentence(g)).toContain('5/A: 3 öğrenci');
});
it('gives the review task to the students who missed it', async () => {
  let given = false;
  mocks.api.mockImplementation(async (u: string, o?: any) => { if (o?.method === 'POST') { given = true; return { ok: true }; } return { ok: true, items: given ? [] : [g] }; });
  const node = document.createElement('div'); document.body.append(node); const root = createRoot(node);
  try {
    await act(async () => root.render(createElement(MakeupSuggestions))); await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(node.textContent).toContain('Elif Arslan, Mert Çelik, Ada Yurt');
    await act(async () => ([...node.querySelectorAll('button')].find((b) => b.textContent?.includes('Telafi görevi ver')) as HTMLElement).click());
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    const post = mocks.api.mock.calls.find((c) => c[1]?.method === 'POST')!;
    expect(post[0]).toBe('/api/reporting/universe/tasks');
    expect(JSON.parse(post[1].body)).toMatchObject({ outcomeId: 'o1', studentIds: ['s1', 's2', 's3'] });
    expect(node.textContent).toContain('3 öğrenciye telafi görevi verildi');
  } finally { root.unmount(); node.remove(); }
});
