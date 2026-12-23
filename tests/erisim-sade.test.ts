import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { parseParentRows } from '../src/components/ParentBulkAccounts';

/**
 * Owner, 10 Dec 2026: "keşmekeş olmasın, basit olsun". Students and parents come in one way only (the one list on the
 * Students page); the access page no longer types user names, e-mails or passwords by hand. Sending the list again
 * with a parent added later adds only that parent. Synthetic data only.
 */
const page = readFileSync(new URL('../src/pages/AccessAccounts.tsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/components/StudentAccessPanel.tsx', import.meta.url), 'utf8');

function memoryBucket() { const files = new Map<string, Uint8Array>(); return { files, async put(k: string, b: any) { files.set(k, new Uint8Array(await new Response(b).arrayBuffer())); return {}; }, async get() { return null; } }; }

describe('öğrenci ve veli erişimi sade', () => {
  it('the access page has no hand-typed or raw-CSV account forms; the Students page has one way in', () => {
    for (const gone of ['/api/students/access-accounts/bulk', '/api/parent-access/bulk', "'/api/parent-access'", '/access-account`', 'Toplu Kayıt', 'type="password"', 'Kullanıcı adı<input']) expect(page, gone).not.toContain(gone);
    expect(page).toContain('/api/access-users/');
    expect(page).toContain('reset-password');
    expect(panel).not.toContain('<ParentBulkAccounts');
  });

  it('sending the same list again with a new parent adds only that parent', async () => {
    const t = await evaluatedExam('direct');
    (t.env as any).FILES = memoryBucket();
    t.db.exec(`UPDATE institutions SET code='ozkan' WHERE id='school';
      INSERT INTO users(id,role,display_name,password_hash,password_salt,active,institution_id) VALUES('mgr','INSTITUTION_MANAGER','M','u','u',1,'school');`);
    const cookie = (await createSession(t.env, 'mgr', new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const app = (await import('../worker/preview-policy-production-entry')).default as any;
    const as = async (path: string, method = 'GET', body?: any) => {
      const form = body instanceof FormData;
      const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { Cookie: cookie, Origin: 'https://app.anunex.com', ...(body && !form ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: form ? body : JSON.stringify(body) } : {}) }), t.env, { waitUntil() {}, passThroughOnException() {} });
      const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, text, data };
    };
    const upload = async (csv: string) => {
      const fd = new FormData(); fd.append('file', new File([csv], 'liste.csv', { type: 'text/csv' })); fd.append('sourceSystem', 'EXCEL_CSV');
      const pre = await as('/api/imports/preview', 'POST', fd); expect(pre.status, pre.text).toBe(200);
      const c = await as(`/api/imports/${pre.data.importJobId}/commit`, 'POST'); expect(c.status, c.text).toBe(200);
      const parents = parseParentRows(csv).filter((p) => p.parentName.trim());
      return { saved: c.data, parents: (await as('/api/parent-access/auto', 'POST', { rows: parents })).data };
    };
    try {
      const head = 'numara;ad_soyad;sınıf;veli_ad_soyad;veli_telefonu;yakınlık';
      const first = await upload([head, '601;ALİ TAN;6/A;ZEYNEP TAN;0532 000 00 11;Anne', '602;EGE SU;6/A;;;'].join('\n'));
      expect(first.saved.created).toBe(2);
      expect(first.parents.created).toHaveLength(1);
      const second = await upload([head, '601;ALİ TAN;6/A;ZEYNEP TAN;0532 000 00 11;Anne', '602;EGE SU;6/A;MERT SU;0533 000 00 12;Baba'].join('\n'));
      expect(second.saved.created).toBe(0);
      expect(second.parents.created.map((p: any) => p.name)).toEqual(['MERT SU']);
      expect((t.db.prepare(`SELECT count(*) n FROM student_enrollments WHERE student_number IN ('601','602')`).get() as any).n).toBe(2);
    } finally { t.db.close(); }
  }, 90000);
});
