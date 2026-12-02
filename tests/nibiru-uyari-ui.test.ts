// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

/** Nibiru uyarısı (owner, 2 Dec 2026): the line of studies for the student; "başlamadı" and empty outcomes for the teacher. */
const api = vi.fn();
vi.mock('../src/api', () => ({ api: (...a: any[]) => api(...a) }));
vi.mock('../src/auth', () => ({ useAuth: () => ({ user: { role: 'TEACHER' } }) }));
import { NibiruPlanCard } from '../src/components/nibiru/NibiruPlanCard';
import { NibiruOutcomeLoop } from '../src/pages/NibiruOutcomeLoop';
import { OutcomeSupportQueue } from '../src/pages/OutcomeSupportQueue';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; });
const flush = async () => { await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
async function mount(el: any, path = '/') {
  const node = document.createElement('div'); document.body.append(node);
  await act(async () => createRoot(node).render(createElement(MemoryRouter, { initialEntries: [path] }, el)));
  await flush();
  return node;
}
const o = (code: string) => ({ code, title: `${code} başlığı`, subjectName: 'Fen Bilimleri' });

it('shows three in line and counts the rest', async () => {
  api.mockReset(); api.mockResolvedValue({ ok: true, active: [{ id: 'l1', status: 'ACTIVE', flow: 'FEN', step: 'STORY', outcome: o('FB.5.1.1'), story: null }],
    waiting: [{ id: 'l2', outcome: o('FB.5.1.2') }, { id: 'l3', outcome: o('FB.5.1.3') }, { id: 'l4', outcome: o('FB.5.2.1') }], waitingMore: 2, done: [] });
  const node = await mount(createElement(NibiruPlanCard));
  expect(node.textContent).toContain('Sırada');
  expect(node.querySelectorAll('ol li')).toHaveLength(3);
  expect(node.textContent).toContain('ve 2 çalışma daha');
});

it('a study in line points to the running one', async () => {
  api.mockReset(); api.mockResolvedValue({ ok: true, flow: 'FEN', step: 'WAITING', outcome: o('FB.5.1.3'), running: { id: 'l1', code: 'FB.5.1.1', title: 'x' }, loop: { id: 'l3', teacherNotified: 0, misconceptions: [] }, miniTest: null, game: null, storyMissing: true, gameMissing: true });
  const node = await mount(createElement(Routes, {}, createElement(Route, { path: '/kazanim-calismasi/:id', element: createElement(NibiruOutcomeLoop) })), '/kazanim-calismasi/l3');
  expect(node.textContent).toContain('Bu çalışma sırada');
  expect(node.textContent).toContain('FB.5.1.1');
  expect(node.querySelector('a[href="/kazanim-calismasi/l1"]')).not.toBeNull();
});

it('the teacher sees "başlamadı" with what opened it, and outcomes waiting for content', async () => {
  api.mockReset();
  api.mockImplementation(async (path: string) => {
    if (path.includes('status=NOT_STARTED')) return { ok: true, loops: [{ id: 'l9', first_name: 'ELİF', last_name: 'ARSLAN', class_name: '5/A', subject_name: 'Fen Bilimleri', outcome_code: 'FB.5.1.1', outcome_title: 'Güneş', activated_at: '2026-11-20 10:00:00', reminded_at: '2026-11-22 10:00:00', trigger: { bySource: { EXAM: { questions: 2, correct: 0 }, FOY: { questions: 4, correct: 1 } } } }] };
    if (path.includes('status=GAPS')) return { ok: true, gaps: [{ class_id: 'c', outcome_id: 'o', class_name: '5/A', subject_name: 'Fen Bilimleri', outcome_code: 'FB.5.2.1', outcome_title: 'Kuvvet', students: 7 }] };
    return { ok: true, loops: [] };
  });
  const node = await mount(createElement(OutcomeSupportQueue));
  const tab = (label: string) => [...node.querySelectorAll('button[role="tab"]')].find((b) => b.textContent === label) as HTMLButtonElement;
  await act(async () => { tab('Başlamadı').click(); }); await flush();
  expect(node.textContent).toContain('Elif Arslan');
  expect(node.textContent).toContain('Nibiru açtı: Deneme 0/2 · Föy 1/4');
  expect(node.textContent).toContain('hatırlatıldı');
  expect(node.textContent).not.toContain('Çalıştım, kapat');
  await act(async () => { tab('İçerik bekleyen').click(); }); await flush();
  expect(node.textContent).toContain('FB.5.2.1');
  expect(node.textContent).toContain('7 öğrenci');
});
