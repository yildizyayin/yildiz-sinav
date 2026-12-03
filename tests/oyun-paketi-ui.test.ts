// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';

/** Kazanım paketi onayı (owner, 3 Dec 2026): one outcome's activities with their keys; ticked approved, the rest rejected. */
const api = vi.fn();
vi.mock('../src/api', () => ({ api: (...a: any[]) => api(...a) }));
import { BundleReview } from '../src/components/universe/BundleReview';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; });
const flush = async () => { await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };

it('shows the keys, the games it opens, and sends the ticked ones', async () => {
  const bundle = { outcome: { id: 'o1', code: 'FB.5.1.1', title: 'Güneş’in yapısı', gradeLevel: 5, subjectName: 'Fen Bilimleri' }, approvedQuestions: 0, gamesNow: [],
    gamesAfter: ['Kavram Eşleştirme · Hafıza Kartları', 'Sırala', 'Boşluk Doldurma', 'Kazanım Finali'],
    items: [
      { id: 'c1', kind: 'PAIRS', title: 'Kavramlar', rights: 'OWNED', content: { left: [{ id: 'l1', text: 'Güneş' }], right: [{ id: 'r1', text: 'Yıldız' }] }, answer: { pairs: [['l1', 'r1']] } },
      { id: 'c2', kind: 'CLOZE', title: 'Yapı', rights: 'OWNED', content: { text: 'Güneş bir [b1]dır.', blanks: [{ id: 'b1' }] }, answer: { blanks: { b1: { accept: ['yıldız'] } } } },
    ] };
  let left = [bundle];
  api.mockReset();
  api.mockImplementation(async (path: string, init?: any) => {
    if (init?.method === 'POST') { left = []; return { ok: true, outcomeCode: 'FB.5.1.1', approved: 1, rejected: 1 }; }
    return { ok: true, bundles: left };
  });
  const notice = vi.fn();
  const node = document.createElement('div'); document.body.append(node);
  await act(async () => createRoot(node).render(createElement(BundleReview, { onError: () => undefined, onNotice: notice })));
  await flush();
  expect(node.textContent).toContain('Onaylanırsa açılacak oyunlar: Kavram Eşleştirme · Hafıza Kartları, Sırala, Boşluk Doldurma, Kazanım Finali');
  await act(async () => { ([...node.querySelectorAll('button')].find((b) => b.textContent?.includes('2 etkinliği incele')) as HTMLButtonElement).click(); });
  expect(node.textContent).toContain('Güneş → Yıldız');
  expect(node.querySelector('mark')?.textContent).toBe('yıldız');
  await act(async () => { (node.querySelectorAll('input[type="checkbox"]')[1] as HTMLInputElement).click(); });
  const go = [...node.querySelectorAll('button')].find((b) => b.textContent?.includes('1 etkinliği onayla, 1 etkinliği reddet')) as HTMLButtonElement;
  await act(async () => { go.click(); }); await flush();
  const sent = api.mock.calls.find((c) => c[1]?.method === 'POST')!;
  expect(sent[0]).toBe('/api/reporting/universe/bundles/o1/decide');
  expect(JSON.parse(sent[1].body)).toEqual({ approve: ['c1'] });
  expect(notice).toHaveBeenCalledWith('FB.5.1.1: 1 etkinlik onaylandı, 1 etkinlik reddedildi.');
  expect(node.textContent).toContain('Onay bekleyen kazanım paketi yok.');
});
