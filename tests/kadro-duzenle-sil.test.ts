import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { evaluatedExam } from './helpers/exam-flow';

/**
 * Kadro düzenle / sil (owner, 15 Dec 2026: "öğretmeni yanlış kayıt etmiş olabilirler pasif sil aktif düzenle gibi
 * olsun" — sil: "hesap kalkar, geçmiş kalır"). Synthetic data only.
 */
it('a wrongly entered teacher can be corrected, then removed; the history stays and the phone can be used again', async () => {
  const t = await evaluatedExam('direct');
  try {
    const add = await t.request('/api/staff-accounts', 'POST', { institutionId: 'school', rows: [{ displayName: 'Yanlış Ad', phone: '05321112233', email: '', role: 'Öğretmen' }], preview: false, invite: true }, 'admin');
    expect(add.response.status, add.text).toBe(201);
    const id = add.data.created[0].id;
    const ed = await t.request(`/api/staff-accounts/${id}`, 'PATCH', { displayName: 'Doğru Ad', phone: '0532 111 22 44', email: 'dogru@ornek.com', role: 'Rehber öğretmen' }, 'admin');
    expect(ed.response.status, ed.text).toBe(200);
    expect(t.db.prepare('SELECT display_name n,phone p,email e,role r FROM users WHERE id=?').get(id)).toEqual({ n: 'Doğru Ad', p: '05321112244', e: 'dogru@ornek.com', r: 'GUIDANCE_TEACHER' });
    expect((await t.request(`/api/staff-accounts/${id}`, 'PATCH', { phone: '05abc' }, 'admin')).response.status).toBe(400);
    // the teacher has some history
    t.db.exec(`INSERT INTO classes(id,institution_id,season_id,grade_level,section,name,active) VALUES('c8a','school','season',8,'A','8/A',1);
      INSERT INTO teacher_assignments(id,user_id,institution_id,season_id,class_id,subject_id,assignment_type,active) VALUES('ta9','${id}','school','season','c8a','sub_mat','SUBJECT',1);
      INSERT INTO audit_logs(id,actor_user_id,institution_id,action,entity_type,entity_id) VALUES('aud-x','${id}','school','SOMETHING','x','y');`);
    const del = await t.request(`/api/staff-accounts/${id}`, 'DELETE', undefined, 'admin');
    expect(del.response.status, del.text).toBe(200);
    const row = t.db.prepare('SELECT active,removed_at,phone,email FROM users WHERE id=?').get(id) as any;
    expect(row.active).toBe(0); expect(row.removed_at).toBeTruthy(); expect(row.phone).toBeNull(); expect(row.email).toBeNull();
    expect((t.db.prepare(`SELECT active FROM teacher_assignments WHERE id='ta9'`).get() as any).active).toBe(0);
    expect((t.db.prepare(`SELECT count(*) n FROM audit_logs WHERE id='aud-x'`).get() as any).n).toBe(1);
    const list = await t.request('/api/users?institutionId=school', 'GET', undefined, 'admin');
    expect(list.data.users.map((u: any) => u.id)).not.toContain(id);
    expect((await t.request(`/api/users/${id}/status`, 'PATCH', { active: true }, 'admin')).response.status).toBe(404);
    const again = await t.request('/api/staff-accounts', 'POST', { institutionId: 'school', rows: [{ displayName: 'Doğru Ad', phone: '05321112244', email: '', role: 'Öğretmen' }], preview: false, invite: true }, 'admin');
    expect(again.response.status, again.text).toBe(201);
    expect((await t.request(`/api/staff-accounts/${id}`, 'DELETE', undefined, 'teacher')).response.status).toBe(403);
    const ui = readFileSync(new URL('../src/pages/Users.tsx', import.meta.url), 'utf8');
    expect(ui).toContain('>Düzenle</button>'); expect(ui).toContain('>Sil</button>');
  } finally { t.db.close(); }
}, 60000);
