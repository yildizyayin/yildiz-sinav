import { expect, it } from 'vitest';
import { conversationAnswer, conversationKind } from '../worker/lib/nibiru-conversation';
import { knowledgePrompt, withName } from '../worker/lib/nibiru-knowledge';
import { evaluatedExam } from './helpers/exam-flow';

/** Owner, 16 Dec 2026: "nibiru hala isim olarak öğrenciye hitap edemiyor". The name stays out of the model; ANUNEX puts it in. Synthetic data only. */
it('the model writes {ad}; the answer carries the student first name, and the redaction mark never shows', () => {
  expect(withName('{ad}, harika gidiyorsun!', 'Ece')).toBe('Ece, harika gidiyorsun!');
  expect(withName('Anladım, [PSEUDONYMIZED] isminle kayıtlısın.', 'Ece')).toBe('Anladım, Ece isminle kayıtlısın.');
  expect(withName('{ad}, bugün başlayalım.', null)).toBe('bugün başlayalım.');
  expect(knowledgePrompt('STUDENT', 'NIBIRU_CORE' as any, 7)).toContain('{ad}');
  expect(knowledgePrompt('STUDENT', 'NIBIRU_CORE' as any, 7)).not.toContain('Ece');
});

it('"benim adım ne" and "beni tanıyor musun" are answered with the name, without a model', async () => {
  for (const m of ['Benim adım ne?', 'beni tanıyor musun', 'ben kimim']) expect(conversationKind(m), m).toBe('MY_NAME');
  expect(conversationAnswer('MY_NAME', { role: 'STUDENT', firstName: 'Ece' }, () => 0).answer).toContain('adın Ece');
  const t = await evaluatedExam('direct');
  try {
    const r = await t.request('/api/nibiru/chat', 'POST', { message: 'benim adım ne' }, 'stuuser');
    expect(r.response.status, r.text).toBe(200);
    expect(r.data.answer).toMatch(/adın Al[iı]/i);
  } finally { t.db.close(); }
});
