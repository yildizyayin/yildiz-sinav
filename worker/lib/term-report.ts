import type { AuthUser, Env } from '../types';
import { all, json, one, uuid } from './db';
import { outcomeQuestionTarget, unifiedOutcomeEvidence } from './unified-outcome-evidence';

/**
 * Dönem karnesi (owner, 14 Dec 2026): for ortaokul and lise first; on screen and as a printable PDF; four parts —
 * kazanım gelişimi, deneme sınavı özeti, ödev ve çalışmalar, öğretmen ve rehber notu; ready at the end of the term and
 * whenever the school asks.
 *  - Nothing is evaluated again: outcomes come from the Birleşik Karne record, exams from published results, work from
 *    the homework, story, book and lab records. No ranking is shown.
 *  - Terms follow the MEB 2026-2027 calendar (1st: 14 Sep 2026 – 22 Jan 2027; 2nd: 8 Feb – 25 Jun 2027); other years
 *    fall back to September–January and February–June.
 *  - The school (manager, teachers of the class, guidance) sees it any time. The student and parent see it once the term
 *    has ended, or earlier when the manager publishes that term.
 *  - A subject teacher writes one note for their own subject; guidance and the manager write a general note.
 */
export type Term = 1 | 2;
const CALENDAR: Record<string, Record<Term, [string, string]>> = {
  '2026-2027': { 1: ['2026-09-14', '2027-01-22'], 2: ['2027-02-08', '2027-06-25'] },
};
export function termWindow(year: string, term: Term): [string, string] {
  if (CALENDAR[year]) return CALENDAR[year][term];
  const [a, b] = year.split('-');
  return term === 1 ? [`${a}-09-01`, `${b}-01-31`] : [`${b}-02-01`, `${b}-06-30`];
}
export function currentTerm(year: string, today = new Date().toISOString().slice(0, 10)): Term {
  return today > termWindow(year, 1)[1] ? 2 : 1;
}
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const r1 = (x: number) => Math.round(x * 10) / 10;

export type Access = { allowed: boolean; student: any; subjectFilter: string[] | null; restricted: boolean };

async function visibleToLearner(env: Env, institutionId: string, year: string, term: Term, today: string) {
  if (today > termWindow(year, term)[1]) return true;
  return Boolean(await one(env.DB.prepare('SELECT 1 x FROM term_report_publications WHERE institution_id=? AND academic_year=? AND term=?').bind(institutionId, year, term)));
}

export async function termReport(env: Env, user: AuthUser, access: Access, studentId: string, url: URL): Promise<Response> {
  if (!access.allowed || !access.student) return fail(403, 'FORBIDDEN', 'Bu öğrencinin karnesine erişiminiz yok.');
  const st = access.student;
  const season = await one<any>(env.DB.prepare('SELECT academic_year FROM institution_seasons WHERE id=?').bind(st.season_id));
  const year = String(url.searchParams.get('academicYear') || season?.academic_year || '');
  if (!/^\d{4}-\d{4}$/.test(year)) return fail(400, 'INVALID_YEAR', 'Eğitim yılı geçersiz.');
  const today = new Date().toISOString().slice(0, 10);
  const term = (Number(url.searchParams.get('term')) === 2 ? 2 : Number(url.searchParams.get('term')) === 1 ? 1 : currentTerm(year, today)) as Term;
  const [from, to] = termWindow(year, term);
  const learner = user.role === 'STUDENT' || user.role === 'PARENT';
  if (learner && !(await visibleToLearner(env, st.institution_id, year, term, today)))
    return json({ ok: true, ready: false, academicYear: year, term, window: { from, to }, message: `Karnen ${to.split('-').reverse().join('.')} tarihinde dönem bitince hazır olacak.` });

  // 1) kazanım gelişimi — the Birleşik Karne record (published exams only for the student and parent)
  const target = await outcomeQuestionTarget(env, st.institution_id);
  const outcomes = await unifiedOutcomeEvidence(env, studentId, { learnerView: learner, subjectIds: access.subjectFilter, target });
  const bySubject = new Map<string, { subject: string; learned: number; developing: number; questions: number; correct: number; gaps: { code: string | null; title: string }[]; strong: { code: string | null; title: string }[] }>();
  for (const o of outcomes) {
    if (o.status === 'NO_DATA' && !o.uniqueQuestions) continue;
    const k = o.subjectName || 'Diğer';
    const s = bySubject.get(k) || { subject: k, learned: 0, developing: 0, questions: 0, correct: 0, gaps: [], strong: [] };
    if (o.status === 'LEARNED') { s.learned++; s.strong.push({ code: o.code, title: o.title }); } else { s.developing++; s.gaps.push({ code: o.code, title: o.title }); }
    s.questions += o.uniqueQuestions; s.correct += o.correct; bySubject.set(k, s);
  }
  const subjects = [...bySubject.values()].sort((a, b) => a.subject.localeCompare(b.subject, 'tr'))
    .map((s) => ({ ...s, gaps: s.gaps.slice(0, 5), strong: s.strong.slice(0, 5), moreGaps: Math.max(0, s.gaps.length - 5) }));

  // 2) deneme sınavları — only published results, inside the term; no ranks
  const examParams: any[] = [studentId, from, `${to} 23:59:59`];
  let subjectSql = '';
  if (access.subjectFilter?.length) { subjectSql = ` AND EXISTS (SELECT 1 FROM subject_results sr WHERE sr.participant_id=ep.id AND sr.subject_id IN (${access.subjectFilter.map(() => '?').join(',')}))`; examParams.push(...access.subjectFilter); }
  const exams = await all<any>(env.DB.prepare(`SELECT e.id,e.title,coalesce(e.exam_date,er.created_at) exam_date,e.exam_type,er.correct_count,er.wrong_count,er.blank_count,er.net,er.score
    FROM exam_participants ep JOIN exams e ON e.id=ep.exam_id JOIN exam_results er ON er.participant_id=ep.id
    JOIN exam_delivery_profiles p ON p.exam_id=e.id AND p.result_freeze_status='PUBLISHED' AND p.published_at IS NOT NULL AND (p.result_publish_at IS NULL OR datetime(p.result_publish_at)<=CURRENT_TIMESTAMP)
    WHERE ep.student_id=? AND date(coalesce(e.exam_date,er.created_at)) BETWEEN date(?) AND date(?) ${subjectSql}
    ORDER BY coalesce(e.exam_date,er.created_at) LIMIT 60`).bind(...examParams));
  const shownExams = exams.map((e) => access.restricted ? { id: e.id, title: e.title, exam_date: e.exam_date, exam_type: e.exam_type } : { ...e, net: e.net == null ? null : r1(Number(e.net)), score: e.score == null ? null : r1(Number(e.score)) });
  const nets = access.restricted ? [] : exams.filter((e) => e.net != null).map((e) => Number(e.net));
  const examSummary = { count: exams.length, firstNet: nets.length ? r1(nets[0]) : null, lastNet: nets.length ? r1(nets[nets.length - 1]) : null, averageNet: nets.length ? r1(nets.reduce((a, b) => a + b, 0) / nets.length) : null };

  // 3) ödev ve çalışmalar — inside the term
  const w = (sql: string, ...p: any[]) => one<any>(env.DB.prepare(sql).bind(...p)).then((r) => r || {}).catch(() => ({}));
  const hw = await w(`SELECT count(*) given, sum(CASE WHEN r.status='COMPLETED' OR r.completed_at IS NOT NULL THEN 1 ELSE 0 END) done FROM assignment_recipients r JOIN assignments a ON a.id=r.assignment_id
    WHERE r.student_id=? AND date(a.created_at) BETWEEN date(?) AND date(?) AND a.status IN ('ASSIGNED','CLOSED') AND r.status<>'EXCUSED'`, studentId, from, to);
  const stories = await w(`SELECT count(DISTINCT story_id) n FROM video_story_runs WHERE student_id=? AND status='FINISHED' AND date(finished_at) BETWEEN date(?) AND date(?)`, studentId, from, to);
  const books = await w(`SELECT sum(CASE WHEN b.book_json LIKE '%"lab":%' THEN 0 ELSE 1 END) books, sum(CASE WHEN b.book_json LIKE '%"lab":%' THEN 1 ELSE 0 END) labs FROM (SELECT DISTINCT book_id FROM live_book_runs WHERE student_id=? AND status='FINISHED' AND date(finished_at) BETWEEN date(?) AND date(?)) r JOIN live_books b ON b.id=r.book_id`, studentId, from, to);
  const work = { homeworkGiven: Number(hw.given || 0), homeworkDone: Number(hw.done || 0), stories: Number(stories.n || 0), books: Number(books.books || 0), labs: Number(books.labs || 0) };

  // 4) öğretmen ve rehber notları
  const notes = await all<any>(env.DB.prepare(`SELECT n.id,n.author_role,n.body,n.updated_at,n.author_id,u.display_name author,s.name subject FROM term_report_notes n JOIN users u ON u.id=n.author_id LEFT JOIN subjects s ON s.id=n.subject_id
    WHERE n.student_id=? AND n.academic_year=? AND n.term=? ORDER BY CASE n.author_role WHEN 'GUIDANCE_TEACHER' THEN 0 WHEN 'INSTITUTION_MANAGER' THEN 1 ELSE 2 END,s.name`).bind(studentId, year, term));
  const canNote = ['TEACHER', 'GUIDANCE_TEACHER', 'INSTITUTION_MANAGER'].includes(user.role);
  const published = Boolean(await one(env.DB.prepare('SELECT 1 x FROM term_report_publications WHERE institution_id=? AND academic_year=? AND term=?').bind(st.institution_id, year, term)));

  return json({ ok: true, ready: true, academicYear: year, term, window: { from, to }, termEnded: today > to, published,
    student: { id: st.id, name: `${st.first_name} ${st.last_name}`, number: st.student_number || null, className: st.class_name || null, gradeLevel: st.grade_level ?? null, institution: st.institution_name || null },
    restrictedToSubjects: access.restricted, rules: { target },
    outcomes: { learned: subjects.reduce((a, s) => a + s.learned, 0), developing: subjects.reduce((a, s) => a + s.developing, 0), subjects },
    exams: { ...examSummary, list: shownExams }, work,
    notes: notes.map((n) => ({ id: n.id, role: n.author_role, author: n.author, subject: n.subject || null, body: n.body, updatedAt: n.updated_at, mine: n.author_id === user.id })),
    canNote, canPublish: user.role === 'INSTITUTION_MANAGER' && !published && today <= to });
}

/** A note: a subject teacher for one of their subjects in the student's class; guidance or the manager in general. */
export async function saveTermNote(env: Env, user: AuthUser, access: Access, studentId: string, body: any, scope: { subjectClassAssignments: { classId: string; subjectId: string }[] } | null): Promise<Response> {
  if (!access.allowed || !access.student || !['TEACHER', 'GUIDANCE_TEACHER', 'INSTITUTION_MANAGER'].includes(user.role)) return fail(403, 'FORBIDDEN', 'Bu öğrenciye not yazamazsınız.');
  const st = access.student;
  const season = await one<any>(env.DB.prepare('SELECT academic_year FROM institution_seasons WHERE id=?').bind(st.season_id));
  const year = String(body.academicYear || season?.academic_year || '');
  const term = (Number(body.term) === 2 ? 2 : 1) as Term;
  if (!/^\d{4}-\d{4}$/.test(year)) return fail(400, 'INVALID_YEAR', 'Eğitim yılı geçersiz.');
  const text = String(body.body || '').replace(/\s+\n/g, '\n').trim();
  if (text.length > 600) return fail(400, 'NOTE_TOO_LONG', 'Not en çok 600 karakter olabilir.');
  let subjectId: string | null = null;
  if (user.role === 'TEACHER') {
    const mine = (scope?.subjectClassAssignments || []).filter((a) => a.classId === st.class_id).map((a) => a.subjectId);
    subjectId = String(body.subjectId || mine[0] || '');
    if (!subjectId || !mine.includes(subjectId)) return fail(403, 'NOT_YOUR_SUBJECT', 'Yalnız bu sınıfta girdiğiniz ders için not yazabilirsiniz.');
  }
  if (!text) {
    await env.DB.prepare('DELETE FROM term_report_notes WHERE student_id=? AND academic_year=? AND term=? AND author_id=?').bind(studentId, year, term, user.id).run();
    return json({ ok: true, deleted: true });
  }
  await env.DB.prepare(`INSERT INTO term_report_notes (id,student_id,institution_id,academic_year,term,author_id,author_role,subject_id,body) VALUES (?,?,?,?,?,?,?,?,?)
    ON CONFLICT(student_id,academic_year,term,author_id) DO UPDATE SET body=excluded.body,subject_id=excluded.subject_id,updated_at=CURRENT_TIMESTAMP`)
    .bind(uuid('trn'), studentId, st.institution_id, year, term, user.id, user.role, subjectId, text).run();
  return json({ ok: true });
}

/** The manager may open a term's karne to students and parents before the term ends. */
export async function publishTerm(env: Env, user: AuthUser, body: any): Promise<Response> {
  if (user.role !== 'INSTITUTION_MANAGER' || !user.institution_id) return fail(403, 'FORBIDDEN', 'Karneyi kurum yöneticisi yayınlar.');
  const year = String(body.academicYear || ''), term = Number(body.term) === 2 ? 2 : 1;
  if (!/^\d{4}-\d{4}$/.test(year)) return fail(400, 'INVALID_YEAR', 'Eğitim yılı geçersiz.');
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO term_report_publications (institution_id,academic_year,term,published_by) VALUES (?,?,?,?)').bind(user.institution_id, year, term, user.id),
    env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'TERM_REPORT_PUBLISHED','term_report',?,?)`).bind(uuid('aud'), user.id, user.institution_id, `${year}/${term}`, JSON.stringify({ year, term })),
  ]);
  return json({ ok: true });
}
