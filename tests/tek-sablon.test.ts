import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { parentCards, parseParentRows } from '../src/components/ParentBulkAccounts';
import { STUDENT_PARENT_TEMPLATE, STUDENT_TEMPLATE } from '../src/components/StudentBulkImport';

/**
 * Owner, 10 Dec 2026: one Excel list for students and their parents (no TC, no student phone or e-mail). One upload saves
 * the students; then the students' and parents' accounts open together and one set of cards is printed. A parent with a
 * phone signs in with it. Synthetic data only.
 */
function memoryBucket() { const files = new Map<string, Uint8Array>(); return { files, async put(k: string, b: any) { files.set(k, new Uint8Array(await new Response(b).arrayBuffer())); return {}; }, async get() { return null; } }; }

async function world() {
  const t = await evaluatedExam('direct');
  (t.env as any).FILES = memoryBucket();
  t.db.exec(`UPDATE institutions SET code='ozkan' WHERE id='school';
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school');`);
  const cookie = (await createSession(t.env, 'mgr', new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const as = async (path: string, method = 'GET', body?: any, who: string | null = 'mgr') => {
    const form = body instanceof FormData;
    const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { ...(who ? { Cookie: cookie } : {}), Origin: 'https://app.anunex.com', ...(body && !form ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: form ? body : JSON.stringify(body) } : {}) }), t.env, { waitUntil() {}, passThroughOnException() {} });
    const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, text, data };
  };
  return { ...t, as };
}

const LIST = ['numara;ad_soyad;sınıf;veli_ad_soyad;veli_telefonu;yakınlık',
  '501;ELİF YILDIZ;5/A;AYŞE YILDIZ;0532 000 00 01;Anne',
  '702;CAN YILDIZ;7/B;Ayşe Yıldız;+90 532 000 00 01;Anne',
  '503;DENİZ ARAS;5/A;;;'].join('\n');

describe('tek şablon: öğrenci + veli', () => {
  it('the template carries the parent columns; the parent reader takes the parent columns, not the student name', () => {
    expect(STUDENT_TEMPLATE[0]).toBe('numara;ad_soyad;sınıf');
    expect(STUDENT_PARENT_TEMPLATE[0]).toBe('numara;ad_soyad;sınıf;veli_ad_soyad;veli_telefonu;yakınlık');
    const rows = parseParentRows(LIST);
    expect(rows[0]).toEqual({ studentNumber: '501', parentName: 'AYŞE YILDIZ', phone: '0532 000 00 01', relationship: 'Anne' });
    expect(rows[2]).toMatchObject({ studentNumber: '503', parentName: '' });
    // the parent-only list still reads as before
    expect(parseParentRows('numara;veli_ad_soyad;telefon;yakinlik\n214;AYŞE ARSLAN;0555;Anne')[0]).toEqual({ studentNumber: '214', parentName: 'AYŞE ARSLAN', phone: '0555', relationship: 'Anne' });
    const card = parentCards('Okul', [{ name: 'A', username: 'ozkan-v501', password: 'P', relationship: 'Anne', phone: '05320000001', students: ['E', 'C'] }])[0];
    expect(card.username).toBe('0532 000 00 01');
    expect(card.note).toContain('ozkan-v501');
    expect(parentCards('Okul', [{ name: 'B', username: 'ozkan-v9', password: 'P', relationship: 'Baba', phone: null, students: ['X'] }])[0].username).toBe('ozkan-v9');
  });

  it('one list → students saved → student and parent accounts → the parent signs in with the phone', async () => {
    const t = await world();
    try {
      const fd = new FormData();
      fd.append('file', new File([LIST], 'liste.csv', { type: 'text/csv' }));
      fd.append('sourceSystem', 'EXCEL_CSV');
      const pre = await t.as('/api/imports/preview', 'POST', fd);
      expect(pre.status, pre.text).toBe(200);
      expect(pre.data.summary).toMatchObject({ total: 3, review: 0 });
      const saved = await t.as(`/api/imports/${pre.data.importJobId}/commit`, 'POST');
      expect(saved.status, saved.text).toBe(200);
      expect(saved.data.created).toBe(3);
      const names = (t.db.prepare(`SELECT first_name||' '||last_name n FROM student_entities s JOIN student_enrollments e ON e.student_id=s.id WHERE e.student_number IN ('501','702','503') ORDER BY e.student_number`).all() as any[]).map((r) => r.n);
      expect(names).toEqual(['ELİF YILDIZ', 'DENİZ ARAS', 'CAN YILDIZ']);

      const waiting = ((await t.as('/api/access-accounts')).data.students || []).filter((s: any) => !s.student_user_id && ['501', '702', '503'].includes(s.student_number)).map((s: any) => s.id);
      expect(waiting).toHaveLength(3);
      const st = await t.as('/api/students/access-accounts/auto', 'POST', { studentIds: waiting });
      expect(st.status, st.text).toBe(201);
      expect(st.data.created.map((c: any) => c.username).sort()).toEqual(['ozkan-501', 'ozkan-503', 'ozkan-702']);

      const parents = parseParentRows(LIST).filter((p) => p.parentName.trim());
      const pa = await t.as('/api/parent-access/auto', 'POST', { rows: parents });
      expect(pa.status, pa.text).toBe(201);
      expect(pa.data.created).toHaveLength(1);
      expect(pa.data.created[0]).toMatchObject({ name: 'AYŞE YILDIZ', phone: '05320000001', username: 'ozkan-v501' });
      expect(pa.data.created[0].students.sort()).toEqual(['CAN YILDIZ', 'ELİF YILDIZ']);
      expect((t.db.prepare(`SELECT phone FROM users WHERE username='ozkan-v501'`).get() as any).phone).toBe('05320000001');

      const login = await t.as('/api/auth/login', 'POST', { identifier: '0532 000 00 01', password: pa.data.created[0].password }, null);
      expect(login.status, login.text).toBe(200);
    } finally { t.db.close(); }
  }, 90000);
});
