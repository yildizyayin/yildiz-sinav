import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * Nibiru sohbeti (owner, 30 Nov 2026): "açınca en baştan aşağı iniyor, kaldığı yerden devam etsin; gerekirse
 * konuşmaları silsin, yanlış bir kelime kullandı WhatsApp gibi silsin". Synthetic data only.
 */
describe('Nibiru conversation: open at the last message, delete one message or all', () => {
  it('deletes one own message, never another person’s, and clears the whole conversation with Nibiru’s memory', async () => {
    const t = await evaluatedExam('direct');
    const a = await t.request('/api/nibiru/chat', 'POST', { message: 'merhaba nibiru' }, 'stuuser');
    expect(a.response.status, a.text).toBe(200);
    expect(typeof a.data.userMessageId).toBe('string');
    await t.request('/api/nibiru/chat', 'POST', { message: 'bugün ne çalışayım' }, 'stuuser');
    t.db.prepare(`INSERT INTO nibiru_chat_turns(id,user_id,channel_key,speaker,text) VALUES('nct-x','stuuser','k','USER','merhaba nibiru')`).run();

    const before = (await t.request('/api/nibiru/history', 'GET', undefined, 'stuuser')).data.messages;
    expect(before.length).toBe(4);

    // someone else cannot delete it
    const other = await t.request(`/api/nibiru/history/${a.data.userMessageId}`, 'DELETE', undefined, 'teacher');
    expect(other.response.status).toBe(404);

    const one = await t.request(`/api/nibiru/history/${a.data.userMessageId}`, 'DELETE', undefined, 'stuuser');
    expect(one.response.status, one.text).toBe(200);
    const after = (await t.request('/api/nibiru/history', 'GET', undefined, 'stuuser')).data.messages;
    expect(after.length).toBe(3);
    expect(after.some((m: any) => m.text === 'merhaba nibiru')).toBe(false);
    expect((t.db.prepare(`SELECT count(*) n FROM nibiru_chat_turns WHERE user_id='stuuser' AND text='merhaba nibiru'`).get() as any).n).toBe(0);

    const all = await t.request('/api/nibiru/history', 'DELETE', undefined, 'stuuser');
    expect(all.response.status, all.text).toBe(200);
    expect((await t.request('/api/nibiru/history', 'GET', undefined, 'stuuser')).data.messages).toEqual([]);
    expect((t.db.prepare(`SELECT count(*) n FROM nibiru_chat_turns WHERE user_id='stuuser'`).get() as any).n).toBe(0);
  });

  it('opens a loaded conversation at the last message at once and offers delete and clear in the screen', () => {
    const src = readFileSync('src/pages/Nibiru.tsx', 'utf8');
    expect(src).toContain("behavior:'instant'");
    expect(src).toContain('jumpRef.current=true');
    expect(src).toContain('Mesajı sil');
    expect(src).toContain('Sohbeti temizle');
    expect(src).toContain('Tüm sohbet silinsin mi?');
  });
});
