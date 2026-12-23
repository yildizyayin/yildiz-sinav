import { afterEach, describe, expect, it, vi } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { sentNotice } from '../src/pages/Announcements';

/**
 * Toplu mesajda bildirim (owner, 30 Nov 2026: "öncelik bildirim gönderme olacak toplu mesajda"): an announcement wakes
 * the phones of recipients who turned notifications on; at night it waits for the morning unless it is "Acil"; the
 * phone then shows the school's name and the announcement title. Synthetic data only.
 */
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

async function setup(istanbulHour: number) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(Date.UTC(2026, 11, 1, istanbulHour - 3, 0, 0)));
  const pushes: string[] = [];
  const realFetch = globalThis.fetch;
  vi.stubGlobal('fetch', vi.fn(async (u: any, init?: any) => { if (String(u).startsWith('https://fcm.googleapis.com/')) { pushes.push(String(u)); return new Response('', { status: 201 }); } return realFetch(u, init); }));
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','Müdür','unused','unused',1,'school');
    INSERT INTO nibiru_push_subscriptions(id,user_id,endpoint) VALUES('nps1','parent','https://fcm.googleapis.com/fcm/send/synthetic-parent');`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'parent']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const as = async (who: string, path: string, method = 'GET', body?: any) => { const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} }); const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text }; };
  const send = async (extra: any = {}) => { const c = await as('mgr', '/api/announcements', 'POST', { title: 'Veli toplantısı', body: 'Cuma 17:00', audienceType: 'ALL', channels: ['PANEL'], ...extra }); expect(c.status, c.text).toBe(201); const s = await as('mgr', `/api/announcements/${c.data.id}/send`, 'POST', {}); expect(s.status, s.text).toBe(200); return s.data; };
  return { ...t, as, send, pushes };
}

describe('Duyuru bildirimi', () => {
  it('wakes the phone of a recipient who turned notifications on, and the phone shows the school and the title', async () => {
    const t = await setup(14);
    const r = await t.send();
    expect(r).toMatchObject({ phones: 1, pushed: 1, queued: 0 });
    expect(t.pushes).toEqual(['https://fcm.googleapis.com/fcm/send/synthetic-parent']);
    const p = await t.as('parent', '/api/notifications/push-preview');
    expect(p.status, p.text).toBe(200);
    expect(p.data.notification).toMatchObject({ title: 'Synthetic School', body: 'Veli toplantısı', url: '/notifications' });
    expect(sentNotice(r)).toBe('Duyuru gönderildi: ' + r.recipients + ' kişi. 1 kişinin telefonuna bildirim gitti.');
  });

  it('waits for the morning at night, but an urgent announcement goes at once', async () => {
    const t = await setup(23);
    const night = await t.send();
    expect(night).toMatchObject({ phones: 1, pushed: 0, queued: 1 });
    expect(t.pushes).toEqual([]);
    expect((t.db.prepare(`SELECT count(*) n FROM nibiru_push_queue WHERE user_id='parent'`).get() as any).n).toBe(1);
    expect(sentNotice(night)).toContain('sabah 08.00’de gidecek');
    const urgent = await t.send({ announcementType: 'URGENT', title: 'Okul tatil' });
    expect(urgent).toMatchObject({ phones: 1, pushed: 1 });
    expect(t.pushes.length).toBe(1);
  });

  it('says plainly when nobody has phone notifications on', () => {
    expect(sentNotice({ recipients: 12, phones: 0 })).toBe('Duyuru gönderildi: 12 kişi. Telefon bildirimini açmış alıcı yok; duyuru panellerinde görünür.');
  });
});
