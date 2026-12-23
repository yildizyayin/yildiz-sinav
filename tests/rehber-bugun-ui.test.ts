// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('../src/api', async () => { const real = await vi.importActual<any>('../src/api'); return { ...real, api: mocks.api }; });
vi.mock('../src/auth', () => ({ useAuth: () => ({ user: { id: 'gt', role: 'GUIDANCE_TEACHER', display_name: 'Selin Ak' } }) }));
import { CounselorToday } from '../src/pages/guidance/CounselorToday';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

/** Rehber Bugün (owner, 1 Dec 2026): teacher reports apart from student/parent messages; the reply goes to the teacher. Synthetic. */
it('shows the day, teacher reports with their request, messages and who needs attention', async () => {
  mocks.api.mockImplementation(async (u: string, o?: any) => {
    if (o?.method === 'POST') return { ok: true };
    if (u.includes('/students')) return { ok: true, students: [] };
    return { ok: true, date: '2026-12-01', studentCount: 120, warningCount: 2,
      meetings: [{ id: 'm1', kind: 'INDIVIDUAL', topic: 'STUDY', title: null, scheduled_at: '2026-12-01T10:30', students: ['ELİF ARSLAN'] }], followUps: [],
      messages: [{ id: 'r1', sender_role: 'TEACHER', sender: 'Ahmet Yıldız', student_id: 's2', student: 'MERT ÇELİK', class_name: '7/B', category: 'WORRY', referral_topic: 'BEHAVIOR', priority: 'HIGH', request_kind: 'MEET_PARENT', body: 'Derste çok sessiz.', status: 'NEW', urgent: 0, created_at: '2026-12-01 08:00:00' },
        { id: 'x1', sender_role: 'PARENT', sender: 'Veli', student_id: 's3', student: 'ADA YURT', class_name: '6/A', category: 'STUDY', body: 'Ödev konusunda görüşmek istiyorum.', status: 'NEW', urgent: 0, created_at: '2026-12-01 07:00:00' }],
      warnings: [], attention: { attendance: [{ studentId: 's4', name: 'EFE KAYA', className: '8/A', reason: 'Son 30 günde 6 gün devamsız.', level: 'HIGH' }], drops: [] } };
  });
  const node = document.createElement('div'); document.body.append(node); const root = createRoot(node);
  try {
    await act(async () => root.render(createElement(MemoryRouter, null, createElement(CounselorToday)))); await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(node.querySelector('h1')?.textContent).toContain('Selin');
    expect(node.textContent).toContain('1 görüşmeniz var, 1 öğretmen bildirimi bekliyor, 1 mesaj var');
    const ref = node.querySelector('#ct-ref')!.parentElement!;
    expect(ref.textContent).toContain('Mert Çelik');
    expect(ref.textContent).toContain('Veliyle görüşülsün');
    expect(ref.textContent).not.toContain('Ada Yurt');
    expect(node.querySelector('#ct-msg')!.parentElement!.textContent).toContain('Ada Yurt');
    expect(node.textContent).toContain('Son 30 günde 6 gün devamsız.');
    await act(async () => { const i = ref.querySelector('.ct-reply input') as HTMLInputElement; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(i, 'Velisini arayacağım.'); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await act(async () => ([...ref.querySelectorAll('.ct-reply button')].find((b) => b.textContent === 'Gönder') as HTMLElement).click());
    const post = mocks.api.mock.calls.find((c) => c[1]?.method === 'POST')!;
    expect(post[0]).toBe('/api/guidance-center/referrals/r1/reply');
    expect(JSON.parse(post[1].body)).toEqual({ feedback: 'Velisini arayacağım.', met: false });
  } finally { root.unmount(); node.remove(); }
});
