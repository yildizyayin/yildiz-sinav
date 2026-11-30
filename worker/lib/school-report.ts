/**
 * Okulun geneli raporu (owner, 30 Nov 2026: "rapor ekranı kötü … anlayacağımız şekilde hazırla").
 * Opens ready: no "yükle / hazırla" buttons. For every grade level the school's last published exam(s) are taken, so a
 * school where 5th and 8th grades sat different exams still sees both. Filters: kademe → sınıf düzeyi → şube, and
 * scope "son sınav" (default), "son 3 sınav" or "dönem geneli".
 *
 * Who: the institution manager (own institution, active season) and the super admin (?institutionId=). Only results
 * of published exams count (result_freeze_status PUBLISHED, publish time passed). Success is compared in percent
 * because nets of different grades and exams are not comparable. Classes are compared, never ranked.
 */
import type { AuthUser, Env } from '../types';
import { all, json } from './db';

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
export const SCOPES = { last: 1, last3: 3, season: 99 } as const;
export type Scope = keyof typeof SCOPES;
const LEVEL_GRADES: Record<string, number[]> = { ILKOKUL: [1, 2, 3, 4], ORTAOKUL: [5, 6, 7, 8], LISE: [9, 10, 11, 12] };
/** A class whose success fell at least this many points since the previous exam is shown under "Dikkat". */
export const DROP_POINTS = 10;
export const WEAK_RATE = 0.5;

const r1 = (v: number | null) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10) / 10);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export async function handleSchoolReport(env: Env, user: AuthUser, url: URL): Promise<Response> {
  if (user.role !== 'SUPER_ADMIN' && user.role !== 'INSTITUTION_MANAGER') return fail(403, 'FORBIDDEN', 'Okul raporunu kurum yöneticisi görür.');
  const inst = user.role === 'SUPER_ADMIN' ? url.searchParams.get('institutionId') || user.institution_id : user.institution_id;
  if (!inst) return fail(400, 'INSTITUTION_REQUIRED', 'Kurum seçilmelidir.');
  const scope: Scope = (['last', 'last3', 'season'] as const).find((s) => s === url.searchParams.get('scope')) || 'last';
  const n = SCOPES[scope];
  const level = String(url.searchParams.get('level') || '').toUpperCase();
  const grade = Number(url.searchParams.get('grade')) || null;
  const classId = url.searchParams.get('classId') || null;
  const grades = grade ? [grade] : LEVEL_GRADES[level] || null;

  const classes = await all<any>(env.DB.prepare(`SELECT c.id,c.name,c.grade_level FROM classes c JOIN institution_seasons se ON se.id=c.season_id AND se.status='ACTIVE'
    WHERE c.institution_id=? AND c.active=1 ORDER BY c.grade_level,c.section,c.name LIMIT 300`).bind(inst));

  const where: string[] = []; const args: any[] = [inst];
  if (grades) { where.push(`coalesce(c.grade_level,e.grade_level) IN (${grades.map(() => '?').join(',')})`); args.push(...grades); }
  if (classId) { where.push('e.class_id=?'); args.push(classId); }
  const ST = `SELECT e.student_id,e.class_id,e.season_id,coalesce(c.name,e.grade_level||'/'||coalesce(e.section,'')) class_name,coalesce(c.grade_level,e.grade_level) grade_level,s.first_name,s.last_name FROM student_enrollments e
    JOIN student_entities s ON s.id=e.student_id AND s.status='ACTIVE' JOIN institution_seasons se ON se.id=e.season_id AND se.status='ACTIVE'
    LEFT JOIN classes c ON c.id=e.class_id WHERE e.institution_id=? AND e.status='ACTIVE'${where.length ? ' AND ' + where.join(' AND ') : ''}`;
  const PUBLISHED = `EXISTS(SELECT 1 FROM exam_delivery_profiles p WHERE p.exam_id=ep.exam_id AND p.result_freeze_status='PUBLISHED' AND p.published_at IS NOT NULL AND (p.result_publish_at IS NULL OR datetime(p.result_publish_at)<=CURRENT_TIMESTAMP))`;
  // every (exam, grade) the school's students sat, newest first within each grade
  const RANKED = `ranked AS (SELECT exam_id,g,d,title,ROW_NUMBER() OVER (PARTITION BY g ORDER BY d DESC,exam_id) rk FROM (
      SELECT ep.exam_id,st.grade_level g,coalesce(x.exam_date,substr(x.created_at,1,10)) d,x.title FROM exam_participants ep JOIN st ON st.student_id=ep.student_id
      JOIN exams x ON x.id=ep.exam_id JOIN exam_results r ON r.participant_id=ep.id
      WHERE ep.institution_id=? AND (ep.season_id IS NULL OR ep.season_id=st.season_id) AND ${PUBLISHED} GROUP BY ep.exam_id,st.grade_level))`;
  const keep = scope === 'season' ? 99 : Math.max(2 * n, 5);
  const base = [...args, inst];

  const [students, ranked, rows] = await Promise.all([
    all<any>(env.DB.prepare(`WITH st AS (${ST}) SELECT * FROM st`).bind(...args)),
    all<any>(env.DB.prepare(`WITH st AS (${ST}), ${RANKED} SELECT * FROM ranked WHERE rk<=? ORDER BY g,rk`).bind(...base, keep)),
    all<any>(env.DB.prepare(`WITH st AS (${ST}), ${RANKED}
      SELECT ep.exam_id,st.student_id,st.class_id,st.grade_level,r.success_percent,k.rk FROM exam_participants ep JOIN st ON st.student_id=ep.student_id
      JOIN exam_results r ON r.participant_id=ep.id JOIN ranked k ON k.exam_id=ep.exam_id AND k.g=st.grade_level
      WHERE ep.institution_id=? AND k.rk<=?`).bind(...base, inst, keep)),
  ]);
  const inScope = (rk: number) => rk <= n;
  const [subjectRows, outcomeRows] = await Promise.all([
    all<any>(env.DB.prepare(`WITH st AS (${ST}), ${RANKED}
      SELECT st.class_id,sb.name subject,avg(sr.success_percent) success FROM subject_results sr JOIN exam_participants ep ON ep.id=sr.participant_id
      JOIN st ON st.student_id=ep.student_id JOIN ranked k ON k.exam_id=ep.exam_id AND k.g=st.grade_level JOIN subjects sb ON sb.id=sr.subject_id
      WHERE ep.institution_id=? AND k.rk<=? AND sr.success_percent IS NOT NULL GROUP BY st.class_id,sb.name`).bind(...base, inst, n)),
    all<any>(env.DB.prepare(`WITH st AS (${ST}), ${RANKED}
      SELECT o.id,o.code,o.title,sb.name subject,avg(r.success_rate) rate,count(DISTINCT r.student_id) students,
        count(DISTINCT CASE WHEN r.success_rate<? AND r.mastery_status!='INSUFFICIENT_EVIDENCE' THEN r.student_id END) needing
      FROM outcome_results r JOIN st ON st.student_id=r.student_id JOIN ranked k ON k.exam_id=r.exam_id AND k.g=st.grade_level
      JOIN outcomes o ON o.id=r.outcome_id LEFT JOIN subjects sb ON sb.id=o.subject_id
      WHERE k.rk<=? GROUP BY o.id HAVING needing>0 ORDER BY rate ASC,needing DESC LIMIT 10`).bind(WEAK_RATE, ...base, n)),
  ]);

  const succ = (xs: any[]) => avg(xs.map((x) => Number(x.success_percent)).filter((v) => Number.isFinite(v)));
  const current = rows.filter((x) => inScope(Number(x.rk)));
  const previous = scope === 'season' ? [] : rows.filter((x) => Number(x.rk) > n && Number(x.rk) <= 2 * n);
  const gradesWithExam = new Set(ranked.filter((k) => Number(k.rk) === 1).map((k) => Number(k.g)));
  const latestByGrade = new Map(ranked.filter((k) => Number(k.rk) === 1).map((k) => [Number(k.g), k.exam_id]));
  const tookLatest = new Set(rows.filter((x) => Number(x.rk) === 1).map((x) => x.student_id));
  const expected = students.filter((s) => gradesWithExam.has(Number(s.grade_level)));
  const absent = expected.filter((s) => !tookLatest.has(s.student_id));

  const subjectNames = [...new Set(subjectRows.map((s) => String(s.subject)))].sort((a, b) => a.localeCompare(b, 'tr'));
  const bySubject = subjectNames.map((name) => ({ name, success: r1(avg(subjectRows.filter((s) => s.subject === name).map((s) => Number(s.success))) ) }))
    .filter((s) => s.success != null).sort((a, b) => (b.success! - a.success!));

  const classOut = classes.filter((c) => (!grades || grades.includes(Number(c.grade_level))) && (!classId || c.id === classId)).map((c) => {
    const mine = current.filter((x) => x.class_id === c.id);
    const now = succ(rows.filter((x) => x.class_id === c.id && Number(x.rk) === 1));
    const before = succ(rows.filter((x) => x.class_id === c.id && Number(x.rk) === 2));
    return { id: c.id, name: c.name, gradeLevel: Number(c.grade_level) || null, participants: new Set(mine.map((x) => x.student_id)).size, success: r1(succ(mine)),
      change: now != null && before != null ? r1(now - before) : null,
      subjects: Object.fromEntries(subjectRows.filter((s) => s.class_id === c.id).map((s) => [s.subject, r1(Number(s.success))])) };
  }).filter((c) => c.participants > 0 || students.some((s) => s.class_id === c.id));

  const trend = [...new Set(ranked.map((k) => Number(k.g)))].sort((a, b) => a - b).map((g) => ({
    gradeLevel: g,
    points: ranked.filter((k) => Number(k.g) === g && Number(k.rk) <= 5).sort((a, b) => Number(b.rk) - Number(a.rk))
      .map((k) => ({ examId: k.exam_id, title: k.title, date: k.d, success: r1(succ(rows.filter((x) => x.exam_id === k.exam_id && Number(x.grade_level) === g))) })),
  }));

  return json({
    ok: true, scope,
    filters: { classes: classes.map((c) => ({ id: c.id, name: c.name, gradeLevel: Number(c.grade_level) || null })) },
    exams: ranked.filter((k) => inScope(Number(k.rk))).map((k) => ({ id: k.exam_id, title: k.title, date: k.d, gradeLevel: Number(k.g) })),
    summary: {
      students: students.length, expected: expected.length, participants: expected.length - absent.length,
      success: r1(succ(current)), previousSuccess: r1(succ(previous)),
      strongest: bySubject[0] || null, weakest: bySubject.length > 1 ? bySubject[bySubject.length - 1] : null,
    },
    subjects: bySubject, subjectNames, classes: classOut,
    outcomes: outcomeRows.map((o) => ({ id: o.id, code: o.code, title: o.title, subject: o.subject || null, success: r1(Number(o.rate) * 100), students: Number(o.students), needing: Number(o.needing) })),
    trend,
    attention: {
      absent: { count: absent.length, students: absent.slice(0, 30).map((s) => ({ id: s.student_id, name: `${s.first_name || ''} ${s.last_name || ''}`.trim(), className: s.class_name, examId: latestByGrade.get(Number(s.grade_level)) || null })) },
      dropped: classOut.filter((c) => c.change != null && c.change <= -DROP_POINTS).map((c) => ({ id: c.id, name: c.name, change: c.change })),
    },
  });
}
