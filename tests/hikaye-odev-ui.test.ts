// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

/** Hikâyeli çalışma ödevi ve "Öğretmenimden iste" (owner, 2 Dec 2026): the teacher's form and requests; the student's ask. */
const api = vi.fn();
vi.mock('../src/api', () => ({ api: (...a: any[]) => api(...a) }));
import { AssignStory, StoryRequests } from '../src/components/nibiru/StoryAssignments';
import { NibiruPlanCard } from '../src/components/nibiru/NibiruPlanCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; });
const flush = async () => { await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
async function mount(el: any) {
  const node = document.createElement('div'); document.body.append(node);
  await act(async () => createRoot(node).render(createElement(MemoryRouter, {}, el)));
  await flush(); await flush();
  return node;
}
const button = (node: HTMLElement, text: string) => [...node.querySelectorAll('button')].find((b) => b.textContent?.includes(text)) as HTMLButtonElement;

it('pre-selects the students who struggle and gives the study to them', async () => {
  api.mockReset();
  api.mockImplementation(async (path: string, init?: any) => {
    if (path.startsWith('/api/nibiru/assignments/options')) return { ok: true, classes: [{ id: 'c8a', name: '8/A', outcome: { code: 'FB.8.9.1', title: 'Mevsimler' }, students: [
      { id: 's1', name: 'Ali Yılmaz', struggling: true }, { id: 's2', name: 'Ayşe Kaya', struggling: false }, { id: 's3', name: 'Can Er', struggling: true, passed: false }] }] };
    if (path === '/api/nibiru/assignments' && init?.method === 'POST') return { ok: true, students: JSON.parse(init.body).studentIds.length };
    return { ok: true };
  });
  const node = await mount(createElement(AssignStory, { story: { id: 'vs1', title: 'Mevsimlerin Sırrı' }, onDone: () => undefined, onClose: () => undefined }));
  const checked = [...node.querySelectorAll('input[type="checkbox"]')].map((c: any) => c.checked);
  expect(checked).toEqual([true, false, true]);
  expect(node.textContent).toContain('Zorlananları seç (2)');
  await act(async () => { button(node, '2 öğrenciye ver').click(); }); await flush();
  const sent = api.mock.calls.find((c) => c[0] === '/api/nibiru/assignments' && c[1]?.method === 'POST')!;
  expect(JSON.parse(sent[1].body)).toMatchObject({ storyId: 'vs1', classId: 'c8a', studentIds: ['s1', 's3'] });
  expect(node.textContent).toContain('2 öğrenciye verildi');
});

it('lists the students’ requests and approves them all with one tap', async () => {
  api.mockReset();
  let left = [{ id: 'r1', student: 'Ali Yılmaz', className: '8/A', outcome: { code: 'FB.8.9.3' }, story: 'DNA Dedektifleri' }, { id: 'r2', student: 'Ayşe Kaya', className: '8/A', outcome: { code: 'FB.8.9.3' }, story: 'DNA Dedektifleri' }];
  api.mockImplementation(async (path: string, init?: any) => {
    if (init?.method === 'POST') { left = left.filter((r) => !path.includes(r.id)); return { ok: true }; }
    return { ok: true, requests: left };
  });
  const node = await mount(createElement(StoryRequests, { onChange: () => undefined }));
  expect(node.textContent).toContain('Öğrenci istekleri (2)');
  await act(async () => { button(node, 'Hepsini onayla').click(); }); await flush(); await flush();
  expect(api.mock.calls.filter((c) => c[1]?.method === 'POST').map((c) => c[0])).toEqual(['/api/nibiru/requests/r1/approve', '/api/nibiru/requests/r2/approve']);
  expect(node.textContent).toBe('');
});

it('the student asks the teacher from Nibiru planım', async () => {
  api.mockReset();
  api.mockImplementation(async (path: string, init?: any) => {
    if (path === '/api/nibiru/requests' && init?.method === 'POST') return { ok: true };
    if (path === '/api/nibiru/requests') return { ok: true, stories: [{ storyId: 'vs3', title: 'DNA Dedektifleri', outcome: { code: 'FB.8.9.3' }, pending: false }] };
    return { ok: true, active: [], waiting: [], done: [] };
  });
  const node = await mount(createElement(NibiruPlanCard));
  expect(node.textContent).toContain('Öğretmenimden iste');
  await act(async () => { button(node, 'İste').click(); }); await flush();
  expect(api.mock.calls.some((c) => c[0] === '/api/nibiru/requests' && JSON.parse(c[1]?.body || '{}').storyId === 'vs3')).toBe(true);
  expect(node.textContent).toContain('İsteğin öğretmenine gitti');
});
