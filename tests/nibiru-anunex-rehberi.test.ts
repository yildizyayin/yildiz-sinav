import { expect, it } from 'vitest';
import { systemGuide } from '../worker/lib/nibiru-system-guide';
import { systemPrompt } from '../worker/lib/nibiru-gemini';
import { knowledgePrompt } from '../worker/lib/nibiru-knowledge';

/** Owner, 16 Dec 2026: Nibiru knows what is where in ANUNEX, speaks fondly of Öğrenme Evreni and the stories, MEB-appropriate jokes. */
it('every model prompt carries the role guide and the style rules', () => {
  const s = systemGuide('STUDENT');
  for (const w of ['Ana Sayfa · Nibiru · Çalış · Takvim · Ben', 'Öğrenme Evreni', 'Videolu Hikâyeler', 'Kazanım Kulesi', 'Nasreddin Hoca', 'MEB']) expect(s).toContain(w);
  expect(systemGuide('INSTITUTION_MANAGER')).toContain('Dejavu');
  expect(systemGuide('TEACHER')).toContain('Ödev Merkezi');
  expect(systemGuide('SUPER_ADMIN')).not.toContain('REHBERİ');
  expect(systemPrompt('STUDENT')).toContain(s);
  expect(knowledgePrompt('STUDENT', 'NIBIRU_CORE' as any, 6)).toContain(s);
  expect(systemPrompt('PARENT')).toContain('veli paneli');
});
