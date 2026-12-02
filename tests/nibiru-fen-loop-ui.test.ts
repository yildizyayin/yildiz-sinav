// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"disableIframePageLoading":true}}
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

/** Nibiru fen döngüsü (owner, 2 Dec 2026): Hikâye → Mini oyun → Mini test on the study page; no YouTube. */
const api = vi.fn();
vi.mock('../src/api', () => ({ api: (...a: any[]) => api(...a) }));
import { NibiruOutcomeLoop } from '../src/pages/NibiruOutcomeLoop';
import { StudyOutcomeButton } from '../src/components/StudyOutcomeButton';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; });
const base = { ok: true, flow: 'FEN', outcome: { code: 'FB.5.1.1', title: 'Güneş’in yapısı', subjectName: 'Fen Bilimleri' }, video: null, videoMissing: true, miniTest: null, game: null,
  loop: { id: 'l1', teacherNotified: 0, gameTriesLeft: 2, gameBestPercent: null, misconceptions: [] }, story: null, storyMissing: true, gameMissing: false };
async function render(state: any) {
  api.mockReset(); api.mockResolvedValue(state);
  const node = document.createElement('div'); document.body.append(node); const root = createRoot(node);
  await act(async () => root.render(createElement(MemoryRouter, { initialEntries: ['/kazanim-calismasi/l1'] },
    createElement(Routes, {}, createElement(Route, { path: '/kazanim-calismasi/:id', element: createElement(NibiruOutcomeLoop) })))));
  await act(async () => { await Promise.resolve(); });
  return { node, done: async () => { await act(async () => root.unmount()); node.remove(); } };
}
const steps = (node: HTMLElement) => [...node.querySelectorAll('.nl-step')].map((x) => x.textContent);

it('starts with the story, in the fen order, without any video', async () => {
  const v = await render({ ...base, step: 'STORY', storyMissing: false, story: { id: 'vs1', title: 'Güneş’in Sırları', minutes: 4, skippable: true } });
  expect(steps(v.node)).toEqual(['Hikâye', 'Mini oyun', 'Mini test', 'Sonuç']);
  expect(v.node.querySelector('[aria-current="step"]')?.textContent).toContain('Hikâye');
  expect(v.node.textContent).toContain('Güneş’in Sırları');
  expect(v.node.textContent).toContain('Hikâyeyi başlat');
  expect(v.node.textContent).toContain('oyuna geç');
  expect(v.node.querySelector('iframe')).toBeNull();
  expect(v.node.textContent).not.toContain('YouTube');
  await v.done();
});

it('after a lost game offers one more round or the test', async () => {
  const v = await render({ ...base, step: 'GAME', storyMissing: false, game: { status: 'FAILED', scorePercent: 40, correct: 2, questionCount: 5 }, loop: { ...base.loop, gameTriesLeft: 1 } });
  expect(v.node.textContent).toContain('Mini oyunda %40 yaptın');
  expect(v.node.textContent).toContain('Bir tur daha');
  expect(v.node.textContent).toContain('Mini teste geç');
  expect(v.node.textContent).toContain('1 hakkın kaldı');
  await v.done();
});

it('says plainly when the story or the game is missing, and when the test sent it to the teacher', async () => {
  let v = await render({ ...base, step: 'MINI_TEST', gameMissing: true });
  expect(v.node.textContent).toContain('hikâyesi hazırlanıyor');
  expect(v.node.textContent).toContain('henüz mini oyun yok');
  expect(v.node.textContent).not.toContain('YouTube');
  expect([...v.node.querySelectorAll('.nl-step.skip')].map((x) => x.textContent)).toEqual(['Hikâyeatlandı', 'Mini oyunatlandı']);
  await v.done();
  v = await render({ ...base, step: 'TEACHER_REVIEW', loop: { ...base.loop, teacherReason: 'TEST_NOT_ENOUGH', teacherNotified: 2 }, miniTest: { status: 'FAILED', correct: 2, questionCount: 5 } });
  expect(v.node.textContent).toContain('Mini testte 2/5 doğru');
  expect(v.node.textContent).toContain('Ders ve rehber öğretmenine haber verildi');
  await v.done();
});

it('points to the running fen study when another one is open', async () => {
  api.mockReset();
  api.mockRejectedValue(Object.assign(new Error('Önce başladığın fen çalışmasını bitir; sonra sıradaki kazanıma geçeriz.'), { code: 'FEN_LOOP_BUSY', details: { loopId: 'l9', code: 'FB.5.1.2' } }));
  const node = document.createElement('div'); document.body.append(node);
  await act(async () => createRoot(node).render(createElement(MemoryRouter, {}, createElement(StudyOutcomeButton, { examQuestionId: 'eq1' }))));
  await act(async () => { node.querySelector('button')!.click(); });
  await act(async () => { await Promise.resolve(); });
  expect(node.textContent).toContain('Önce başladığın fen çalışmasını bitir');
  const link = node.querySelector('a');
  expect(link?.getAttribute('href')).toBe('/kazanim-calismasi/l9');
  expect(link?.textContent).toContain('FB.5.1.2');
});
