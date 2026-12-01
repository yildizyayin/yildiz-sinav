// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('../src/api', async () => { const real = await vi.importActual<any>('../src/api'); return { ...real, api: mocks.api }; });
import { TeacherReferral } from '../src/pages/guidance/TeacherReferral';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

/** Rehbere Bildir, öğretmen (owner, 1 Dec 2026): pick, tap, write, send; then follow the stage. Synthetic data. */
const tick = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const type = (el: HTMLTextAreaElement | HTMLInputElement, v: string) => act(async () => { const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });
const btn = (n: HTMLElement, t: string) => [...n.querySelectorAll('button')].find((b) => b.textContent?.trim() === t || b.textContent?.includes(t)) as HTMLButtonElement;

it('a teacher reports a student in five short steps and sees the stage of earlier reports', async () => {
  mocks.api.mockImplementation(async (_u: string, o?: any) => o?.method === 'POST' ? { ok: true, id: 'r2', urgent: false, counselors: 1 } : {
    ok: true, students: [{ id: 's1', name: 'ELİF ARSLAN', class_name: '7/B', number: '214' }, { id: 's2', name: 'MERT ÇELİK', class_name: '7/B', number: '215' }],
    referrals: [{ id: 'r1', student: 'MERT ÇELİK', className: '7/B', topic: 'ACADEMIC', priority: 'NORMAL', request: 'ADVICE', observation: 'Ödevlerini yapmıyor.', stage: 'MET', feedback: 'Görüştüm, takipteyim.', createdAt: '2026-11-28 10:00:00' }] });
  const node = document.createElement('div'); document.body.append(node); const root = createRoot(node);
  try {
    await act(async () => root.render(createElement(MemoryRouter, null, createElement(TeacherReferral)))); await tick();
    expect(node.textContent).toContain('Görüştüm, takipteyim.');
    expect(node.querySelector('.tr-stages li[aria-current="step"]')?.textContent).toContain('Görüşüldü');
    expect(btn(node, 'Rehbere gönder').disabled).toBe(true);
    await type(node.querySelector('.tr-find input') as HTMLInputElement, 'elif');
    await act(async () => (node.querySelector('.tr-results button') as HTMLElement).click());
    expect(node.textContent).toContain('Elif Arslan');
    await act(async () => btn(node, 'Davranış').click());
    await act(async () => btn(node, 'Önemli').click());
    await type(node.querySelector('.tr-form textarea') as HTMLTextAreaElement, 'Son iki haftadır derste çok sessiz, teneffüse çıkmıyor.');
    await act(async () => btn(node, 'Öğrenciyle görüşülsün').click());
    await act(async () => btn(node, 'Rehbere gönder').click()); await tick();
    const post = mocks.api.mock.calls.find((c) => c[1]?.method === 'POST')!;
    expect(post[0]).toBe('/api/guidance-center/referrals');
    expect(JSON.parse(post[1].body)).toEqual({ studentId: 's1', topic: 'BEHAVIOR', priority: 'HIGH', request: 'MEET_STUDENT', observation: 'Son iki haftadır derste çok sessiz, teneffüse çıkmıyor.' });
    expect(node.textContent).toContain('rehber öğretmene iletildi');
  } finally { root.unmount(); node.remove(); }
});
