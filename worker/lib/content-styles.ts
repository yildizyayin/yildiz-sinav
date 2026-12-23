import type { AuthUser, Env } from '../types';
import { all, json } from './db';
import { aggregateEvidence, evidenceRows, LEARNED_RULE, type Row } from './unified-outcome-evidence';

/**
 * İçerik tarzı raporu (owner, 14 Dec 2026: "bunu bir kalıp haline getirmeyelim … ilerde raporlardan şunu elde
 * edebiliriz öğrenciler izledikleri videoların en çok hangisinde gerçek kazanıma ulaşmış bulabiliriz ilerde bunu
 * değiştirebiliriz"). For the platform editor only, counts only, no names:
 *  - per style: how many students started and finished its stories and books;
 *  - "reached the outcome": in the 30 days after the student first finished a piece of that outcome, the Birleşik
 *    Karne rule held on the student's other questions (at least 8 different questions, at least 80% right). The
 *    piece's own in-video questions never count, so a style cannot grade itself;
 *  - a finish whose 30 days have not passed and has not reached it yet is "ölçülüyor", not a failure;
 *  - outcomes made in two or more styles are listed side by side: the fairest comparison is the same outcome.
 */
export const STYLE_LABELS: Record<string, string> = {
  SINIF_MACERASI: 'Sınıf macerası', CANLI_YAYIN: 'Canlı yayın', MAC_ANLATIMI: 'Maç anlatımı', SAHNE_KLIP: 'Sahne ve klip',
  DIZI: 'Dizi bölümü', DEDEKTIF: 'Dedektif', CANLI_KITAP: 'Canlı Kitap', KESIF_LAB: 'Keşif Lab',
};

const DAY = 86400000;
const MAX_PAIRS = 3000;
const time = (v: string | null | undefined) => { if (!v) return 0; const t = Date.parse(v.replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(v) || v.length <= 10 ? '' : 'Z')); return Number.isFinite(t) ? t : 0; };
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);
/** questions asked inside a story or a book: they are the piece itself, not later proof */
const ownItem = (r: Row) => r.question_key.startsWith('GC:vstory:') || r.question_key.startsWith('GC:lbook:');

export type Verdict = 'REACHED' | 'NOT_YET' | 'NO_DATA' | 'MEASURING';
/** Pure: what the student's evidence after finishing says, judged at the end of the 30-day window. */
export function verdictAfter(rows: Row[], outcomeId: string, finishedAt: number, now: number): Verdict {
  const end = finishedAt + LEARNED_RULE.days * DAY;
  const after = rows.filter((r) => r.outcome_id === outcomeId && !ownItem(r) && time(r.at) >= finishedAt && time(r.at) <= end);
  const agg = after.length ? aggregateEvidence(after, new Date(Math.min(end, now))).get(outcomeId) : null;
  if (agg?.status === 'LEARNED') return 'REACHED';
  if (end > now) return 'MEASURING';
  return after.length ? 'NOT_YET' : 'NO_DATA';
}

type Run = { style: string; kind: 'STORY' | 'BOOK'; content_id: string; outcome_id: string; code: string; title: string; grade_level: number; student_id: string; status: string; finished_at: string | null };

export async function styleReport(env: Env, options: { grade?: number | null; now?: Date } = {}) {
  const now = (options.now || new Date()).getTime();
  const g = options.grade ? `AND c.grade_level=${Number(options.grade)}` : '';
  // the outcome a finished piece counted for (its evidence session) — else the outcome it was made for
  const runs = await all<Run>(env.DB.prepare(`
    SELECT c.style, 'STORY' kind, c.id content_id, coalesce(s.outcome_id,c.outcome_id) outcome_id, o.code, o.title, c.grade_level, r.student_id, r.status, r.finished_at
    FROM video_story_runs r JOIN video_stories c ON c.id=r.story_id LEFT JOIN lu_sessions s ON s.id=r.lu_session_id
    JOIN outcomes o ON o.id=coalesce(s.outcome_id,c.outcome_id) WHERE r.student_id IS NOT NULL ${g}
    UNION ALL
    SELECT c.style, 'BOOK', c.id, coalesce(s.outcome_id,c.outcome_id), o.code, o.title, c.grade_level, r.student_id, r.status, r.finished_at
    FROM live_book_runs r JOIN live_books c ON c.id=r.book_id LEFT JOIN lu_sessions s ON s.id=r.lu_session_id
    JOIN outcomes o ON o.id=coalesce(s.outcome_id,c.outcome_id) WHERE r.student_id IS NOT NULL ${g}`));
  const pieces = await all<{ style: string; n: number }>(env.DB.prepare(`
    SELECT style, count(*) n FROM (SELECT style FROM video_stories c WHERE status='APPROVED' ${g} UNION ALL SELECT style FROM live_books c WHERE status='APPROVED' ${g}) GROUP BY style`));

  type Acc = { pieces: number; started: Set<string>; finished: Set<string>; verdicts: Record<Verdict, number> };
  const blank = (): Acc => ({ pieces: 0, started: new Set(), finished: new Set(), verdicts: { REACHED: 0, NOT_YET: 0, NO_DATA: 0, MEASURING: 0 } });
  const byStyle = new Map<string, Acc>();
  const acc = (s: string) => { let a = byStyle.get(s); if (!a) { a = blank(); byStyle.set(s, a); } return a; };
  for (const p of pieces) acc(p.style).pieces = Number(p.n);

  // one judgement per student, outcome and style: the student's first finish of that outcome in that style
  const firsts = new Map<string, Run & { t: number }>();
  for (const r of runs) {
    const a = acc(r.style); a.started.add(r.student_id);
    if (r.status !== 'FINISHED' || !r.finished_at) continue;
    a.finished.add(r.student_id);
    const key = `${r.style}|${r.student_id}|${r.outcome_id}`, t = time(r.finished_at);
    const prev = firsts.get(key); if (!prev || t < prev.t) firsts.set(key, { ...r, t });
  }
  const judged = [...firsts.values()].sort((a, b) => b.t - a.t).slice(0, MAX_PAIRS);
  const rowsOf = new Map<string, Row[]>();
  const perOutcome = new Map<string, { code: string; title: string; grade: number; styles: Map<string, Record<Verdict, number>> }>();
  for (const f of judged) {
    let rows = rowsOf.get(f.student_id);
    if (!rows) { rows = await evidenceRows(env, f.student_id, false); rowsOf.set(f.student_id, rows); }
    const v = verdictAfter(rows, f.outcome_id, f.t, now);
    acc(f.style).verdicts[v]++;
    let o = perOutcome.get(f.outcome_id); if (!o) { o = { code: f.code, title: f.title, grade: f.grade_level, styles: new Map() }; perOutcome.set(f.outcome_id, o); }
    let sv = o.styles.get(f.style); if (!sv) { sv = { REACHED: 0, NOT_YET: 0, NO_DATA: 0, MEASURING: 0 }; o.styles.set(f.style, sv); }
    sv[v]++;
  }
  const shape = (style: string, v: Record<Verdict, number>) => {
    const decided = v.REACHED + v.NOT_YET;
    return { style, label: STYLE_LABELS[style] || style, reached: v.REACHED, notYet: v.NOT_YET, noData: v.NO_DATA, measuring: v.MEASURING, reachedRate: pct(v.REACHED, decided) };
  };
  const styles = [...byStyle.entries()].map(([style, a]) => ({
    ...shape(style, a.verdicts), pieces: a.pieces, startedStudents: a.started.size, finishedStudents: a.finished.size, finishRate: pct(a.finished.size, a.started.size),
  })).sort((a, b) => (b.reachedRate ?? -1) - (a.reachedRate ?? -1) || b.finishedStudents - a.finishedStudents || a.label.localeCompare(b.label, 'tr'));
  const sameOutcome = [...perOutcome.values()].filter((o) => o.styles.size >= 2)
    .map((o) => ({ code: o.code, title: o.title, gradeLevel: o.grade, styles: [...o.styles.entries()].map(([s, v]) => shape(s, v)) }))
    .sort((a, b) => a.gradeLevel - b.gradeLevel || a.code.localeCompare(b.code, 'tr', { numeric: true }));
  return { rule: { days: LEARNED_RULE.days, minQuestions: LEARNED_RULE.minQuestions, minRate: LEARNED_RULE.minRate }, judged: judged.length, capped: firsts.size > MAX_PAIRS, styles, sameOutcome };
}

export async function handleStyleReport(request: Request, env: Env, user: AuthUser): Promise<Response> {
  if (user.role !== 'SUPER_ADMIN') return json({ ok: false, error: { code: 'FORBIDDEN', message: 'Tarz raporu platform editörü içindir.' } }, 403);
  const grade = Number(new URL(request.url).searchParams.get('grade') || 0);
  return json({ ok: true, report: await styleReport(env, { grade: Number.isInteger(grade) && grade >= 1 && grade <= 12 ? grade : null }) });
}
