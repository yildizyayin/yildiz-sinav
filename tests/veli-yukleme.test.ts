import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { parseParentRows, PARENT_TEMPLATE } from '../src/components/ParentBulkAccounts';
import { accessCardsHtml } from '../src/lib/printAccessCard';

/** Veli yükleme (owner, 30 Nov 2026): the school's parent list → linked parent accounts with printable cards. Synthetic data. */
async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO institutions(id,name,code,status) VALUES('other','Other','OTHER','ACTIVE');
    INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school'),('othermgr','INSTITUTION_MANAGER','O','u','u',1,'other');
    INSERT INTO student_entities(id,first_name,last_name,normalized_name,status) VALUES('s2','EFE','KAYA','efe kaya','ACTIVE');
    INSERT INTO student_enrollments(id,student_id,institution_id,season_id,student_number,grade_level,section,status) VALUES('enr2','s2','school','season','102',8,'A','ACTIVE');`);
  const cookies: Record<string, string> = {};
  for (const id of ['mgr', 'othermgr', 'teacher']) cookies[id] = (await createSession(t.env, id, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const as = async (who: string, body: any) => { const r = await app.fetch(new Request('https://app.anunex.com/api/parent-access/auto', { method: 'POST', headers: { Cookie: cookies[who], Origin: 'https://app.anunex.com', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), t.env, { waitUntil() {} }); const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text }; };
  return { ...t, as };
}
const ROWS = [
  { studentNumber: '101', parentName: 'Ayşe  Kaya', phone: '0555 111 22 33', relationship: 'Anne' },
  { studentNumber: '102', parentName: 'AYŞE KAYA', phone: '05551112233', relationship: 'Anne' },
  { studentNumber: '999', parentName: 'Bilinmeyen Veli', phone: '' },
  { studentNumber: '101', parentName: 'Veli', phone: '' },
];

describe('Veli yükleme', () => {
  it('previews, gives siblings one parent account, skips who is already linked, then creates and never twice', async () => {
    const t = await world();
    const p = await t.as('mgr', { rows: ROWS, preview: true });
    expect(p.status, p.text).toBe(200);
    expect(p.data.toCreate).toBe(1);
    const ayse = p.data.plan.find((x: any) => x.action === 'CREATE');
    expect(ayse).toMatchObject({ name: 'Ayşe Kaya', relationship: 'Anne', username: 'synthetic-v101' });
    expect(ayse.students.map((s: any) => s.number).sort()).toEqual(['101', '102']);
    expect(p.data.plan.find((x: any) => x.name === 'Veli')).toMatchObject({ action: 'SKIP' });
    expect(p.data.problems).toEqual([{ row: 3, message: '999 numaralı öğrenci bulunamadı.' }]);
    expect((t.db.prepare(`SELECT count(*) n FROM users WHERE role='PARENT'`).get() as any).n).toBe(1);

    const c = await t.as('mgr', { rows: ROWS });
    expect(c.status, c.text).toBe(201);
    expect(c.data.created).toHaveLength(1);
    expect(c.data.created[0]).toMatchObject({ name: 'Ayşe Kaya', username: 'synthetic-v101' });
    const u = t.db.prepare(`SELECT id,must_change_password m,phone FROM users WHERE username='synthetic-v101'`).get() as any;
    expect(u.m).toBe(1);
    expect((t.db.prepare(`SELECT student_id FROM parent_student_links WHERE parent_user_id=? ORDER BY student_id`).all(u.id) as any[]).map((r) => r.student_id)).toEqual(['s1', 's2']);

    const again = await t.as('mgr', { rows: ROWS });
    expect(again.status).toBe(200);
    expect(again.data.created).toEqual([]);
  });

  it('only the own institution’s manager, and only that school’s students', async () => {
    const t = await world();
    expect((await t.as('teacher', { rows: ROWS, preview: true })).status).toBe(403);
    const o = await t.as('othermgr', { rows: ROWS, preview: true });
    expect(o.data.toCreate).toBe(0);
    expect(o.data.problems.length).toBe(4);
  });

  it('reads the school’s file in any common header spelling and prints the cards', () => {
    expect(parseParentRows(PARENT_TEMPLATE.join('\n'))).toHaveLength(3);
    expect(parseParentRows('Öğrenci Numarası,Veli Adı Soyadı,GSM\n214,Ayşe Arslan,0555')).toEqual([{ studentNumber: '214', parentName: 'Ayşe Arslan', phone: '0555', relationship: '' }]);
    expect(parseParentRows('ad;soyad\nx;y')).toEqual([]);
    const html = accessCardsHtml([{ institution: 'Okul', name: 'Ayşe Kaya', role: 'PARENT', username: 'okul-v101', password: 'Gecici-1', note: 'Anne · Ali, Efe' }]);
    expect(html).toContain('Ayşe Kaya (veli)'); expect(html).toContain('Anne · Ali, Efe'); expect(html).toContain('okul-v101');
  });
});
