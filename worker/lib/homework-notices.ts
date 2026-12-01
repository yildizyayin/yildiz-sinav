/**
 * Ödev bildirimleri (owner, 1 Dec 2026 — priority "bildirimler": ödev ve sınav sonuçları otomatik; SMS/e-posta şirket
 * kurulunca). Free channels only: Nibiru's first message and the phone notice without text. Exam results already
 * arrive this way. Added here, each once per person:
 *  - a homework given (student and parents): title and last day;
 *  - last day tomorrow and not finished (student, parents);
 *  - an Öğrenme Evreni task from a teacher (student);
 *  - for teachers: online quick-test answers waiting for points (bell, once a day per test).
 * Messages name the homework, never a score.
 */
import type { Env } from '../types';
import { all, uuid } from './db';

type First = (env: Env, userId: string, studentId: string | null, kind: string, refId: string, text: string, payload: any) => Promise<boolean>;
const clock = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
export const dueText = (due: string | null) => {
  if (!due) return '';
  const d = new Date(`${String(due).slice(0, 10)}T12:00:00+03:00`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'long' });
};
const users = async (env: Env, studentId: string) => ({
  students: (await all<{ id: string }>(env.DB.prepare(`SELECT id FROM users WHERE student_id=? AND role='STUDENT' AND active=1`).bind(studentId))).map((r) => r.id),
  parents: (await all<{ id: string }>(env.DB.prepare(`SELECT l.parent_user_id id FROM parent_student_links l JOIN users u ON u.id=l.parent_user_id AND u.active=1 WHERE l.student_id=? AND l.active=1`).bind(studentId))).map((r) => r.id),
});

export async function homeworkEvents(env: Env, people: Set<string>, firstMessage: First, limit = 200) {
  const add = (ok: boolean, uid: string) => { if (ok) people.add(uid); };
  // a homework given in the last two days
  const given = await all<any>(env.DB.prepare(`SELECT a.id,a.title,a.due_at,r.student_id,s.first_name FROM assignments a JOIN assignment_recipients r ON r.assignment_id=a.id JOIN student_entities s ON s.id=r.student_id
    WHERE a.status='ASSIGNED' AND a.assignment_type='TEACHER' AND a.created_at>=datetime(?,'-2 days') AND r.status IN ('ASSIGNED','STARTED') LIMIT ?`).bind(clock(), limit * 10));
  for (const r of given) {
    const due = dueText(r.due_at); const u = await users(env, r.student_id);
    for (const uid of u.students) add(await firstMessage(env, uid, r.student_id, 'HOMEWORK', r.id, `Yeni ödevin var: **${r.title}**${due ? `. Son gün ${due}` : ''}. Hazır olduğunda birlikte başlayabiliriz.`, { actions: [{ type: 'PLAN', label: 'Ödevi aç', to: '/assignments' }] }), uid);
    for (const uid of u.parents) add(await firstMessage(env, uid, r.student_id, 'HOMEWORK', r.id, `${r.first_name} için yeni bir ödev verildi: **${r.title}**${due ? `. Son gün ${due}` : ''}.`, {}), uid);
  }
  // last day tomorrow, not finished
  const soon = await all<any>(env.DB.prepare(`SELECT a.id,a.title,a.due_at,r.student_id,s.first_name FROM assignments a JOIN assignment_recipients r ON r.assignment_id=a.id JOIN student_entities s ON s.id=r.student_id
    WHERE a.status='ASSIGNED' AND a.assignment_type='TEACHER' AND r.status IN ('ASSIGNED','STARTED') AND substr(a.due_at,1,10)=date(?,'+3 hours','+1 day') LIMIT ?`).bind(clock(), limit * 10));
  for (const r of soon) {
    const u = await users(env, r.student_id);
    for (const uid of u.students) add(await firstMessage(env, uid, r.student_id, 'HOMEWORK_DUE', r.id, `**${r.title}** ödevinin son günü yarın. Bitirmek için biraz zaman ayıralım mı?`, { actions: [{ type: 'PLAN', label: 'Ödevi aç', to: '/assignments' }] }), uid);
    for (const uid of u.parents) add(await firstMessage(env, uid, r.student_id, 'HOMEWORK_DUE', r.id, `Hatırlatma: ${r.first_name}’in **${r.title}** ödevinin son günü yarın; ödev henüz bitmedi.`, {}), uid);
  }
  // an Öğrenme Evreni task from a teacher
  const tasks = await all<any>(env.DB.prepare(`SELECT t.id,o.code,o.title,tr.student_id FROM lu_tasks t JOIN lu_task_recipients tr ON tr.task_id=t.id JOIN outcomes o ON o.id=t.outcome_id
    WHERE t.status='ACTIVE' AND t.created_at>=datetime(?,'-2 days') LIMIT ?`).bind(clock(), limit * 10)).catch(() => [] as any[]);
  for (const r of tasks) for (const uid of (await users(env, r.student_id)).students)
    add(await firstMessage(env, uid, r.student_id, 'EVREN_TASK', r.id, `Öğretmenin sana Öğrenme Evreni’nde bir görev verdi: **${r.title}**. Bir oyunla tamamlayabilirsin.`, { actions: [{ type: 'PLAN', label: 'Evren’e git', to: '/evren' }] }), uid);
}

/** Teachers: online answers waiting for points — the bell, once a day per test, without any student's name. */
export async function gradingReminders(env: Env) {
  const rows = await all<any>(env.DB.prepare(`SELECT t.id,t.title,t.created_by,t.institution_id,count(*) n FROM quick_test_attempts a JOIN quick_tests t ON t.id=a.test_id
    WHERE a.submitted_at IS NOT NULL AND a.pending_count>0 AND t.status='ACTIVE'
      AND NOT EXISTS(SELECT 1 FROM notifications x WHERE x.recipient_user_id=t.created_by AND x.type='QUICK_TEST_GRADING' AND x.entity_id=t.id AND x.created_at>=datetime(?,'-1 day'))
    GROUP BY t.id LIMIT 100`).bind(clock())).catch(() => [] as any[]);
  for (const r of rows) await env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,?,?,?,?,?,?)`)
    .bind(uuid('ntf'), r.created_by, r.institution_id, 'QUICK_TEST_GRADING', 'Puanlanacak cevaplar var', `“${r.title}” testinde ${r.n} öğrencinin cevabı puanınızı bekliyor.`, `/quick-tests/${r.id}`, 'quick_test', r.id).run();
  return rows.length;
}
