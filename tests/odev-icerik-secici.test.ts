import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GIVE_TABS } from '../src/pages/AssignmentsCenter';

/**
 * Ödev Merkezi (owner, 15 Dec 2026: "öğretmen panelinde ödev ve testlerde öğrenme evreni, video hikâye, mini oyun,
 * soru havuzundan seç tarzı bir şeyler yok"). Every kind of homework is given from one place; each tab is the existing
 * screen for that kind (question-pool test → Ödev ver, story study, Evren game task, free homework).
 */
it('offers question-pool test, video story, mini game and free homework, each behind its feature', () => {
  expect(GIVE_TABS.map((t) => t.id)).toEqual(['test', 'hikaye', 'oyun', 'serbest']);
  expect(GIVE_TABS.find((t) => t.id === 'test')!.feature).toBe('STUDIO');
  expect(GIVE_TABS.find((t) => t.id === 'hikaye')!.feature).toBe('LEARNING_UNIVERSE');
  expect(GIVE_TABS.find((t) => t.id === 'oyun')!.feature).toBe('LEARNING_UNIVERSE');
  expect(GIVE_TABS.find((t) => t.id === 'serbest')!.feature).toBeNull();
  const ui = readFileSync(new URL('../src/pages/AssignmentsCenter.tsx', import.meta.url), 'utf8');
  expect(ui).toContain("{tab==='test'&&<TestLibrary/>}"); expect(ui).toContain("{tab==='hikaye'&&<VideoStories/>}"); expect(ui).toContain("{tab==='oyun'&&<UniverseTasksStaff/>}");
  expect(ui).toContain('to="/soru-havuzu/hazirla"');
});
