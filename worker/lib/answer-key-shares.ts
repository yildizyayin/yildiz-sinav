import type { AuthUser, Env } from '../types';
import { all, json, one } from './db';

/**
 * Cevap anahtarları (owner, 15 Dec 2026): the institution manager sees the answer keys of the centre's published exams
 * and, exam by exam, opens them to the guidance teachers, the teachers and/or the students (all closed at first).
 * Only the keys — no student data. A centre exam counts as approved once it is published (ACTIVE or CLOSED).
 */
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const ROLE_FLAG: Record<string, 'guidance' | 'teacher' | 'student' | null> = { GUIDANCE_TEACHER: 'guidance', TEACHER: 'teacher', STUDENT: 'student', INSTITUTION_MANAGER: null };

const APPROVED_SQL = `e.owner_type='CENTRAL' AND e.status IN ('ACTIVE','CLOSED')
  AND NOT EXISTS(SELECT 1 FROM exam_revision_state tr WHERE tr.exam_id=e.id AND tr.app_trashed_at IS NOT NULL)
  AND NOT EXISTS(SELECT 1 FROM exam_channel_publications cp WHERE cp.exam_id=e.id AND cp.channel='LICENSED' AND cp.status<>'ACTIVE')
  AND EXISTS(SELECT 1 FROM exam_questions q JOIN answer_keys k ON k.exam_question_id=q.id WHERE q.exam_id=e.id)`;

async function listKeys(env: Env, user: AuthUser, inst: string) {
  const flag = ROLE_FLAG[user.role];
  const rows = await all<any>(env.DB.prepare(`SELECT e.id,e.title,e.exam_type,e.grade_level,e.exam_date,e.academic_year,
      coalesce(s.guidance,0) guidance,coalesce(s.teacher,0) teacher,coalesce(s.student,0) student,
      (SELECT count(*) FROM exam_participants ep WHERE ep.exam_id=e.id AND ep.institution_id=?) participant_count
    FROM exams e LEFT JOIN exam_answer_key_shares s ON s.exam_id=e.id AND s.institution_id=?
    WHERE ${APPROVED_SQL}${flag ? ` AND coalesce(s.${flag},0)=1` : ''}
    ORDER BY coalesce(e.exam_date,e.created_at) DESC LIMIT 200`).bind(inst, inst));
  return json({ ok: true, canShare: user.role === 'INSTITUTION_MANAGER' || user.role === 'SUPER_ADMIN',
    exams: rows.map((r) => ({ id: r.id, title: r.title, examType: r.exam_type, gradeLevel: r.grade_level, examDate: r.exam_date, academicYear: r.academic_year, participants: Number(r.participant_count || 0),
      share: { guidance: !!r.guidance, teacher: !!r.teacher, student: !!r.student } })) });
}

async function canOpen(env: Env, user: AuthUser, inst: string, examId: string) {
  const flag = ROLE_FLAG[user.role];
  const row = await one<any>(env.DB.prepare(`SELECT e.id,e.title,coalesce(s.guidance,0) guidance,coalesce(s.teacher,0) teacher,coalesce(s.student,0) student FROM exams e LEFT JOIN exam_answer_key_shares s ON s.exam_id=e.id AND s.institution_id=? WHERE e.id=? AND ${APPROVED_SQL}`).bind(inst, examId));
  if (!row) return null;
  if (user.role === 'INSTITUTION_MANAGER' || user.role === 'SUPER_ADMIN') return row;
  return flag && row[flag] ? row : null;
}

async function keyOf(env: Env, user: AuthUser, inst: string, examId: string) {
  const exam = await canOpen(env, user, inst, examId);
  if (!exam) return fail(404, 'NOT_FOUND', 'Bu sınavın cevap anahtarı sizinle paylaşılmadı.');
  const rows = await all<any>(env.DB.prepare(`SELECT k.booklet_code b,coalesce(sb.name,q.subject_id) subject,q.question_no n,k.correct_answer a,min(coalesce(q.global_no,q.question_no)) OVER (PARTITION BY q.subject_id) o
    FROM exam_questions q JOIN answer_keys k ON k.exam_question_id=q.id LEFT JOIN subjects sb ON sb.id=q.subject_id WHERE q.exam_id=? ORDER BY k.booklet_code,o,q.question_no`).bind(examId));
  const booklets: { booklet: string; subjects: { subject: string; answers: string[] }[] }[] = [];
  for (const r of rows) {
    let b = booklets.find((x) => x.booklet === r.b); if (!b) { b = { booklet: r.b, subjects: [] }; booklets.push(b); }
    let s = b.subjects.find((x) => x.subject === r.subject); if (!s) { s = { subject: r.subject, answers: [] }; b.subjects.push(s); }
    s.answers[Number(r.n) - 1] = String(r.a || '');
  }
  for (const b of booklets) for (const s of b.subjects) s.answers = Array.from(s.answers, (x) => x || '');
  return json({ ok: true, exam: { id: exam.id, title: exam.title }, booklets });
}

async function setShare(request: Request, env: Env, user: AuthUser, inst: string, examId: string) {
  if (user.role !== 'INSTITUTION_MANAGER' && user.role !== 'SUPER_ADMIN') return fail(403, 'FORBIDDEN', 'Paylaşımı kurum yöneticisi açar.');
  if (!(await canOpen(env, user, inst, examId))) return fail(404, 'NOT_FOUND', 'Sınav bulunamadı.');
  const b = await request.json<any>().catch(() => ({}));
  const v = (x: unknown) => (x ? 1 : 0);
  await env.DB.prepare(`INSERT INTO exam_answer_key_shares(institution_id,exam_id,guidance,teacher,student,updated_by,updated_at) VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(institution_id,exam_id) DO UPDATE SET guidance=excluded.guidance,teacher=excluded.teacher,student=excluded.student,updated_by=excluded.updated_by,updated_at=CURRENT_TIMESTAMP`)
    .bind(inst, examId, v(b.guidance), v(b.teacher), v(b.student), user.id).run();
  return json({ ok: true, share: { guidance: !!b.guidance, teacher: !!b.teacher, student: !!b.student } });
}

export async function handleAnswerKeyShares(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/answer-keys')) return null;
  const { getAuthUser } = await import('./auth');
  const user = await getAuthUser(env, request);
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Oturum açmanız gerekiyor.');
  if (!(user.role in ROLE_FLAG) && user.role !== 'SUPER_ADMIN') return fail(403, 'FORBIDDEN', 'Cevap anahtarları bu hesaba açık değil.');
  if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği ANUNEX üzerinden başlatın.');
  const inst = user.role === 'SUPER_ADMIN' ? url.searchParams.get('institutionId') : user.institution_id;
  if (!inst) return fail(400, 'INSTITUTION_REQUIRED', 'Kurum seçilmelidir.');
  if (url.pathname === '/api/answer-keys' && request.method === 'GET') return listKeys(env, user, inst);
  const m = url.pathname.match(/^\/api\/answer-keys\/([A-Za-z0-9_-]{3,80})(\/share)?$/);
  if (m && !m[2] && request.method === 'GET') return keyOf(env, user, inst, m[1]);
  if (m && m[2] && request.method === 'PUT') return setShare(request, env, user, inst, m[1]);
  return fail(404, 'NOT_FOUND', 'Yol bulunamadı.');
}
