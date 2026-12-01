// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ api: vi.fn(), post: vi.fn() }));
vi.mock('../src/api', async () => { const real = await vi.importActual<any>('../src/api'); return { ...real, api: mocks.api, post: mocks.post }; });
vi.mock('../src/auth', () => ({ useAuth: () => ({ user: { id: 'm', role: 'INSTITUTION_MANAGER', institution_id: 'i1' } }) }));
import { TeacherStaffing, substituteSpan, teacherSummary } from '../src/pages/TeacherStaffing';
import { awaySentence } from '../src/components/WhileAway';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

/** Öğretmen atamaları ekranı (owner, 1 Dec 2026): pick a teacher, tick classes, save once. Synthetic data. */
const R = (id: string, classId: string, subjectId: string | null, x: any = {}) => ({ id, userId: 't1', classId, subjectId, type: subjectId ? 'SUBJECT' : 'GUIDANCE', kind: 'REGULAR', lessonsUsed: 0, pending: false, ...x });
const data = { ok: true, today: '2026-12-01', season: { id: 'se', academic_year: '2026-2027' }, seasons: [{ id: 'se' }],
  classes: [{ id: 'c5a', name: '5/A', gradeLevel: 5, section: 'A' }, { id: 'c5b', name: '5/B', gradeLevel: 5, section: 'B' }, { id: 'c7c', name: '7/C', gradeLevel: 7, section: 'C' }],
  subjects: [{ id: 'm', name: 'Matematik' }, { id: 'f', name: 'Fizik' }],
  teachers: [{ id: 't1', name: 'Ahmet Yıldız', role: 'TEACHER', active: true, assignments: [R('a1', 'c5a', 'm')] }, { id: 't2', name: 'Ayşe Demir', role: 'TEACHER', active: true, assignments: [] }],
  openSlots: [], substitutes: [], history: [] };

it('summaries and spans read plainly', () => {
  const cn = (id: string) => ({ c5a: '5/A', c7c: '7/C' } as any)[id]; const sn = (id: string | null) => id ? 'Matematik' : 'Rehberlik';
  expect(teacherSummary([R('a', 'c7c', 'm'), R('b', 'c5a', 'm'), R('c', 'c5a', null)] as any, cn, sn)).toBe('Matematik: 5/A, 7/C · Rehberlik: 5/A');
  expect(teacherSummary([], cn, sn)).toBe('Henüz ders atanmadı');
  expect(substituteSpan({ lessonLimit: 5, lessonsUsed: 2, pending: false })).toBe('2/5 ders girildi');
  expect(substituteSpan({ startsOn: '2026-12-01', endsOn: '2026-12-01', lessonsUsed: 0, pending: false })).toMatch(/^yalnız 1 Ara/);
  expect(awaySentence({ substitute: 'Ayşe Demir', className: '5/A', subjectName: 'Matematik', lessons: 2, ongoing: false, outcomes: [{ code: 'M', title: 'Sıralar' }] }))
    .toBe('5/A Matematik dersinize Ayşe Demir 2 ders girdi ve "Sıralar" işledi.');
});

it('ticking a class and saving sends only the changed subject', async () => {
  mocks.api.mockResolvedValue(data); mocks.post.mockResolvedValue({ ok: true, added: 1, closed: 0 });
  const el = document.createElement('div'); document.body.appendChild(el);
  await act(async () => { createRoot(el).render(createElement(TeacherStaffing)); });
  await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  const btn = (name: string) => [...el.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent || '').trim().startsWith(name))!;
  await act(async () => { btn('Ahmet Yıldız').click(); });
  expect(el.textContent).toContain('Matematik dersine gireceği şubeler: 1');
  await act(async () => { btn('7/C').click(); });
  expect(el.textContent).toContain('Matematik: +1');
  await act(async () => { btn('Kaydet').click(); });
  expect(mocks.post).toHaveBeenCalledWith('/api/staffing/teacher/t1/plan', expect.objectContaining({ items: [{ subjectId: 'm', classIds: ['c5a', 'c7c'] }] }));
});
