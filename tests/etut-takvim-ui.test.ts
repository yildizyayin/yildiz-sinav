// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('../src/api', async () => { const real = await vi.importActual<any>('../src/api'); return { ...real, api: mocks.api }; });
import { EtutAttendance } from '../src/pages/EtutAttendance';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

/** Etütlerim (owner, 1 Dec 2026): everyone counts as present; untick who did not come and save. Synthetic data. */
it('saves the etüt attendance with the unticked student absent', async () => {
  mocks.api.mockImplementation(async (_u: string, o?: any) => o?.method === 'POST' ? { ok: true, present: 1, absent: 1 } : { ok: true, today: '2026-12-01', groups: [{ id: 'g1', title: 'Üslü ifadeler etüdü', kind: 'ETUT', schedule: 'Salı 15.30 · 40 dk', today: true, day: '2026-12-01', next: '2026-12-01', pastDays: ['2026-12-01', '2026-11-24'],
    students: [{ id: 's1', name: 'ELİF ARSLAN', className: '8/A', present: null }, { id: 's2', name: 'MERT ÇELİK', className: '8/B', present: null }] }] });
  const node = document.createElement('div'); document.body.append(node); const root = createRoot(node);
  try {
    await act(async () => root.render(createElement(EtutAttendance))); await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(node.textContent).toContain('2 geldi · 0 gelmedi');
    await act(async () => (node.querySelectorAll('.etut-list input')[1] as HTMLElement).click());
    expect(node.textContent).toContain('1 geldi · 1 gelmedi');
    await act(async () => ([...node.querySelectorAll('button')].find((b) => b.textContent === 'Yoklamayı kaydet') as HTMLElement).click());
    const post = mocks.api.mock.calls.find((c) => c[1]?.method === 'POST')!;
    expect(post[0]).toBe('/api/v2/etut/g1/attendance');
    expect(JSON.parse(post[1].body)).toEqual({ date: '2026-12-01', present: ['s1'] });
  } finally { root.unmount(); node.remove(); }
});
