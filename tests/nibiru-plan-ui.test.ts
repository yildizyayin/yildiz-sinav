// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

/** Nibiru planım in Öğrenme Evreni (owner, 2 Dec 2026): the running study with its next step; nothing when empty. */
const api = vi.fn();
vi.mock('../src/api', () => ({ api: (...a: any[]) => api(...a) }));
import { NibiruPlanCard } from '../src/components/nibiru/NibiruPlanCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; });

async function render(plan: any) {
  api.mockReset(); api.mockResolvedValue(plan);
  const node = document.createElement('div'); document.body.append(node);
  await act(async () => createRoot(node).render(createElement(MemoryRouter, {}, createElement(NibiruPlanCard))));
  await act(async () => { await Promise.resolve(); });
  return node;
}

it('shows the running study and its next step, and the finished ones folded', async () => {
  const node = await render({ ok: true,
    active: [{ id: 'l1', status: 'ACTIVE', flow: 'FEN', step: 'STORY', outcome: { code: 'FB.5.1.1', title: 'Güneş’in yapısı', subjectName: 'Fen Bilimleri' }, story: { id: 'vs1', title: 'Güneş’in Sırrı', poster: null } }],
    done: [{ id: 'l0', status: 'PASSED', flow: 'FEN', step: 'PASSED', outcome: { code: 'FB.5.1.2', title: 'Ay' }, badge: true }] });
  expect(node.textContent).toContain('Nibiru planım');
  const go = node.querySelector('a[href="/kazanim-calismasi/l1"]');
  expect(go?.textContent).toContain('Hikâyeyi izle');
  expect(node.textContent).toContain('Güneş’in Sırrı');
  expect(node.textContent).toContain('Biten çalışmalar (1)');
  expect(node.textContent).toContain('Tamamlandı · rozet');
});

it('shows nothing when there is no study, or when the plan cannot be read', async () => {
  expect((await render({ ok: true, active: [], done: [] })).textContent).toBe('');
  api.mockReset(); api.mockRejectedValue(new Error('x'));
  const node = document.createElement('div'); document.body.append(node);
  await act(async () => createRoot(node).render(createElement(MemoryRouter, {}, createElement(NibiruPlanCard))));
  expect(node.textContent).toBe('');
});
