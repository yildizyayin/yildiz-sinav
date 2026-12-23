import { afterEach, describe, expect, it, vi } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { claimsAction, guideFor, honestFallback, honestHistory, howToAnswer, HONESTY_RULE } from '../worker/lib/nibiru-honesty';
import { systemPrompt } from '../worker/lib/nibiru-gemini';
import { knowledgePrompt } from '../worker/lib/nibiru-knowledge';

/**
 * Nibiru dürüstlük kilidi (owner, 30 Nov 2026): a manager asked how to register students; Nibiru said "kaydettim" and
 * "CSV'yi gönderdim" although it can do neither. Synthetic data only.
 */
afterEach(() => vi.unstubAllGlobals());

describe('Nibiru never claims an action it cannot do', () => {
  it('recognises claims of saving, sending or uploading, and leaves ordinary teaching alone', () => {
    for (const t of ['Tamam, öğrencileri kaydettim.', 'CSV dosyasını gönderdim, e-postanızı kontrol edin.', '25 öğrenci sisteme başarıyla eklendi.', 'Listeyi yükledim.', 'Sınavı 5/A şubesine atadım.', 'Excel şablonunu hazırladım, ekte bulabilirsiniz.'])
      expect(claimsAction(t), t).toBe(true);
    for (const t of ['Kesirlerde payda eşitlenir. Sana 3 soru hazırladım: A) ...', 'Öğrencileri Öğrenciler sayfasından eklersiniz.', 'Son denemede 42,5 net yapmışsın.'])
      expect(claimsAction(t), t).toBe(false);
  });

  it('gives a manager the real steps and a button to the right screen, and says it cannot do it itself', () => {
    const h = howToAnswer('kurum olarak sisteme nasıl öğrenci kaydedebilirim', 'INSTITUTION_MANAGER')!;
    expect(h.answer).toContain('Toplu öğrenci kaydı');
    expect(h.actions).toEqual([{ type: 'GUIDE', label: 'Öğrenciler sayfasını aç', to: '/students' }]);
    const doIt = howToAnswer('öğrencileri sen kayıt eder misin', 'INSTITUTION_MANAGER')!;
    expect(doIt.answer).toMatch(/^Bunu ben yapamıyorum/);
    expect(howToAnswer('csv gönder', 'INSTITUTION_MANAGER')!.answer).toMatch(/dosya alıp gönderemez/);
    expect(guideFor('öğretmenleri excel ile nasıl eklerim')?.id).toBe('USERS');
    expect(guideFor('sınavı sınıflara nasıl atarım')?.id).toBe('EXAMS');
    expect(guideFor('öğrenci raporu nereden alırım')?.id).toBe('REPORTS');
    expect(howToAnswer('öğrenci nasıl kaydederim', 'TEACHER')!.answer).toContain('kurum yöneticiniz');
    // students and parents keep their normal conversation
    expect(howToAnswer('sınava nasıl hazırlanırım', 'STUDENT')).toBeNull();
    expect(howToAnswer('kesirleri anlatır mısın', 'INSTITUTION_MANAGER')).toBeNull();
  });

  it('puts the rule in both model prompts and drops old claim turns from the model history', () => {
    expect(systemPrompt('INSTITUTION_MANAGER')).toContain(HONESTY_RULE);
    expect(knowledgePrompt('TEACHER', 'NIBIRU_CORE' as any, null)).toContain(HONESTY_RULE);
    const rows = [{ speaker: 'USER', text: 'kaydeder misin' }, { speaker: 'NIBIRU', text: 'Kaydettim!' }, { speaker: 'NIBIRU', text: 'Öğrenciler sayfasını açın.' }];
    expect(honestHistory(rows).map((r) => r.text)).toEqual(['kaydeder misin', 'Öğrenciler sayfasını açın.']);
    expect(honestFallback('bir şey yap', 'STUDENT').answer).toMatch(/^Bunu ben yapamıyorum/);
  });

  it('answers a staff how-to without the model, and replaces a model answer that claims an action', async () => {
    const t = await evaluatedExam('direct');
    Object.assign(t.env, { GEMINI_API_KEY: 'synthetic' });
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (u: any) => {
      calls.push(String(u));
      if (String(u).includes('generativelanguage')) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ answer: 'Tamam, 25 öğrenciyi sisteme ekledim ve CSV dosyasını gönderdim.', suggestions: [], actions: [] }) }] } }] }));
      return new Response('{}', { status: 404 });
    }));

    const how = await t.request('/api/nibiru/chat', 'POST', { message: 'öğrencileri sisteme sen kayıt eder misin' }, 'admin');
    expect(how.response.status, how.text).toBe(200);
    expect(how.data.answer).toMatch(/^Bunu ben yapamıyorum/);
    expect(how.data.actions).toEqual([{ type: 'GUIDE', label: 'Öğrenciler sayfasını aç', to: '/students' }]);
    expect(calls.some((u) => u.includes('generativelanguage'))).toBe(false);

    const r = await t.request('/api/nibiru/chat', 'POST', { message: 'sınıfım bu hafta nasıl gidiyor' }, 'teacher');
    expect(r.response.status, r.text).toBe(200);
    expect(claimsAction(r.data.answer)).toBe(false);
    const kept = t.db.prepare(`SELECT text FROM nibiru_chat_turns WHERE speaker='NIBIRU'`).all() as any[];
    expect(kept.some((k) => claimsAction(k.text))).toBe(false);
  });
});
