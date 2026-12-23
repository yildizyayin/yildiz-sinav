/**
 * Branş köşesi (owner, 1 Dec 2026: branş rengi ve motifi + "ikisini de birleştir" — the second layer, tools that fit
 * the teacher's branch). From the teacher's own classes in their main subject: the outcomes most students still find
 * hard in recent exams, each with one-tap follow-ups (an Öğrenme Evreni task for exactly those students, a quick
 * test, the outcome's video), plus one tool that suits the branch. Nothing new is stored.
 */
import type { AuthUser, Env } from '../types';
import { all, json } from './db';
import { branchOf } from './lesson-flow';

export const BRANCH_TOOL: Record<string, { title: string; text: string; to: string; label: string }> = {
  mat: { title: 'İşlem ısınması', text: 'Derse 5 soruluk kısa bir testle başlamak, işlem hatalarını kavram hatalarından ayırmayı kolaylaştırır.', to: '/quick-tests', label: 'Hızlı test hazırla' },
  fen: { title: 'Gözlem ve deney', text: 'Föy takviminde bu haftanın deney ve gözlem föylerini sınıflarınıza planlayın.', to: '/worksheet-calendar', label: 'Föy takvimi' },
  tur: { title: 'Okuma', text: 'Canlı Kitaplar’dan seçtiğiniz bir metni okuma ödevi olarak verin; kısa sorularla anlamayı izleyin.', to: '/canli-kitaplar', label: 'Canlı Kitaplar' },
  sos: { title: 'Zaman ve mekân', text: 'Kronoloji ve harita içeren kazanımlarda kısa kazanım videoları dersi destekler.', to: '/kazanim-videolari', label: 'Kazanım videoları' },
  dil: { title: 'Kelime tekrarı', text: 'Yeni kelimeleri birkaç gün arayla tekrar ettirmek kalıcılığı artırır; Öğrenme Evreni görevi bunu kendiliğinden yapar.', to: '/evren-gorevleri', label: 'Evren görevleri' },
};

export async function branchCorner(env: Env, user: AuthUser) {
  const main = await all<any>(env.DB.prepare(`SELECT s.id,s.name,count(*) n FROM teacher_assignments ta JOIN subjects s ON s.id=ta.subject_id JOIN classes c ON c.id=ta.class_id
    JOIN institution_seasons se ON se.id=c.season_id AND se.status='ACTIVE' WHERE ta.user_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT' GROUP BY s.id ORDER BY n DESC,s.name LIMIT 1`).bind(user.id));
  const subject = main[0] || null;
  if (!subject) return { subject: null, branch: null, tool: null, outcomes: [] };
  const rows = await all<any>(env.DB.prepare(`WITH my AS (SELECT DISTINCT e.student_id FROM teacher_assignments ta JOIN student_enrollments e ON e.class_id=ta.class_id AND e.status='ACTIVE'
        WHERE ta.user_id=? AND ta.active=1 AND ta.subject_id=?),
      latest AS (SELECT r.student_id,r.outcome_id,r.success_rate,ROW_NUMBER() OVER (PARTITION BY r.student_id,r.outcome_id ORDER BY coalesce(x.exam_date,x.created_at) DESC) n
        FROM outcome_results r JOIN exams x ON x.id=r.exam_id JOIN my ON my.student_id=r.student_id JOIN outcomes o ON o.id=r.outcome_id AND o.subject_id=?
        WHERE coalesce(x.exam_date,x.created_at)>=date('now','-90 days') AND r.mastery_status!='INSUFFICIENT_EVIDENCE')
    SELECT l.outcome_id,o.code,o.title,round(avg(l.success_rate)*100) avg_rate,count(*) measured,
      sum(CASE WHEN l.success_rate<0.5 THEN 1 ELSE 0 END) weak,group_concat(CASE WHEN l.success_rate<0.5 THEN l.student_id END) weak_ids
    FROM latest l JOIN outcomes o ON o.id=l.outcome_id WHERE l.n=1 GROUP BY l.outcome_id HAVING weak>0 ORDER BY weak*1.0/measured DESC,weak DESC LIMIT 4`).bind(user.id, subject.id, subject.id));
  const branch = branchOf(subject.name);
  return { subject: { id: subject.id, name: subject.name }, branch, tool: branch ? BRANCH_TOOL[branch] : null,
    outcomes: rows.map((r) => ({ id: r.outcome_id, code: r.code, title: r.title, average: Number(r.avg_rate), measured: Number(r.measured), weak: Number(r.weak), studentIds: String(r.weak_ids || '').split(',').filter(Boolean).slice(0, 60) })) };
}

export async function handleBranchCorner(env: Env, user: AuthUser, request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== '/api/school/lesson/branch-corner' || request.method !== 'GET') return null;
  if (user.role !== 'TEACHER') return json({ ok: false, error: { code: 'FORBIDDEN', message: 'Branş köşesi öğretmen içindir.' } }, 403);
  return json({ ok: true, ...(await branchCorner(env, user)) });
}
