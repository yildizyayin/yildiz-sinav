import { afterEach, describe, expect, it, vi } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { runNibiruProactive } from '../worker/lib/nibiru-companion';
import { dueText } from '../worker/lib/homework-notices';

/**
 * Ödev bildirimleri (owner, 1 Dec 2026): a homework given, its last day tomorrow and a teacher's Evren task reach the
 * student and the parent once, through Nibiru (free); "Ödevler" can be switched off; teachers hear of answers waiting
 * for points. Synthetic data only.
 */
afterEach(() => { vi.unstubAllGlobals(); });
async function setup() {
  const t = await evaluatedExam('direct');
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 201 })));
  const texts = (uid: string) => (t.db.prepare(`SELECT text FROM nibiru_messages WHERE user_id=? ORDER BY rowid`).all(uid) as any[]).map((r) => r.text).join(' | ');
  const tomorrow = new Date(Date.now() + 3 * 3600_000 + 86400_000).toISOString().slice(0, 10);
  return { t, texts, tomorrow };
}

describe('Ödev bildirimleri', () => {
  it('a homework given and its last day tomorrow reach the student and the parent once', async () => {
    const { t, texts, tomorrow } = await setup();
    t.db.exec(`INSERT INTO assignments(id,institution_id,created_by,assignment_type,title,status,due_at) VALUES('as1','school','teacher','TEACHER','Kesirler föyü','ASSIGNED','${tomorrow}');
      INSERT INTO assignment_recipients(assignment_id,student_id,status) VALUES('as1','s1','ASSIGNED');`);
    await runNibiruProactive(t.env);
    expect(texts('stuuser')).toContain('Yeni ödevin var: **Kesirler föyü**');
    expect(texts('stuuser')).toContain('son günü yarın');
    expect(texts('parent')).toContain('yeni bir ödev verildi: **Kesirler föyü**');
    expect(texts('parent')).toContain('ödev henüz bitmedi');
    const before = texts('parent');
    await runNibiruProactive(t.env);
    expect(texts('parent')).toBe(before);
  });

  it('a finished homework gets no reminder; "Ödevler" can be switched off', async () => {
    const { t, texts, tomorrow } = await setup();
    t.db.exec(`INSERT INTO assignments(id,institution_id,created_by,assignment_type,title,status,due_at) VALUES('as1','school','teacher','TEACHER','Kesirler föyü','ASSIGNED','${tomorrow}');
      INSERT INTO assignment_recipients(assignment_id,student_id,status) VALUES('as1','s1','COMPLETED');
      INSERT INTO nibiru_notify_prefs(user_id,category,enabled) VALUES('parent','HOMEWORK',0);`);
    await runNibiruProactive(t.env);
    expect(texts('stuuser')).not.toContain('Kesirler');
    expect(texts('parent')).toBe('');
    const r = await t.request('/api/nibiru/notify-prefs', 'GET', undefined, 'parent');
    expect(r.data.prefs).toMatchObject({ HOMEWORK: false, RESULT: true });
  });

  it('teachers are told once a day that answers wait for points, without names', async () => {
    const { t } = await setup();
    t.db.exec(`INSERT INTO quick_tests(id,institution_id,created_by,title) VALUES('qt1','school','teacher','Karma yazılı');
      INSERT INTO quick_test_attempts(id,test_id,channel,taker_name,taker_number,question_order_json,submitted_at,pending_count) VALUES('qa1','qt1','ONLINE','Ada Yıldız','5','[]',CURRENT_TIMESTAMP,1),('qa2','qt1','ONLINE','Can Er','6','[]',CURRENT_TIMESTAMP,0);`);
    await runNibiruProactive(t.env);
    await runNibiruProactive(t.env);
    const rows = t.db.prepare(`SELECT title,body FROM notifications WHERE recipient_user_id='teacher' AND type='QUICK_TEST_GRADING'`).all() as any[];
    expect(rows).toEqual([{ title: 'Puanlanacak cevaplar var', body: '“Karma yazılı” testinde 1 öğrencinin cevabı puanınızı bekliyor.' }]);
  });

  it('writes the last day in Turkish', () => {
    expect(dueText('2026-12-04')).toBe('4 Aralık Cuma');
    expect(dueText(null)).toBe('');
  });
});
