import { expect, it } from 'vitest';
import { noEndearments, professionAddress, systemPrompt } from '../worker/lib/nibiru-gemini';
import { knowledgePrompt } from '../worker/lib/nibiru-knowledge';
import { evaluatedExam } from './helpers/exam-flow';

/** Owner, 16 Dec 2026: "canım diye hitap olmasın, direkt ismi ile; arada bir de geleceğin (seçtiği meslek ile)". Synthetic data only. */
it('a pet name used as an address becomes the student name; the same word inside a sentence stays', () => {
  expect(noEndearments('Canım, bugün iki soru çözelim.', 'Ece')).toBe('Ece, bugün iki soru çözelim.');
  expect(noEndearments('Harika gidiyorsun canım!', 'Ece')).toBe('Harika gidiyorsun Ece!');
  expect(noEndearments('Tamam tatlım.', null)).toBe('Tamam.');
  expect(noEndearments('Canım sıkılıyor dediğini anlıyorum.', 'Ece')).toBe('Canım sıkılıyor dediğini anlıyorum.');
  expect(systemPrompt('STUDENT')).toContain('ASLA hitap etme');
  expect(systemPrompt('STUDENT')).toContain('meslekHitabi');
  expect(knowledgePrompt('STUDENT', 'NIBIRU_CORE' as any, 7)).toContain('ASLA hitap etme');
});

it('"Geleceğin …" comes now and then, from the first dream profession, and never when motivation is off', async () => {
  const t = await evaluatedExam('direct');
  try {
    t.db.exec(`INSERT INTO student_profession_targets(id,student_id,profession_code,priority,status,created_by) VALUES('spt1','s1','DOCTOR',1,'ACTIVE','stuuser')`);
    const asked = await Promise.all([0, 2, 4, 6, 8, 14].map((n) => professionAddress(t.env, 's1', n)));
    expect(asked).toEqual([null, null, null, 'Geleceğin doktoru', null, 'Geleceğin doktoru']);
    t.db.exec(`INSERT INTO student_experience_preferences(student_id,theme_key,motivation_enabled) VALUES('s1','ANUNEX_STANDARD',0)`);
    expect(await professionAddress(t.env, 's1', 6)).toBe(null);
    expect(await professionAddress(t.env, null, 6)).toBe(null);
  } finally { t.db.close(); }
});
