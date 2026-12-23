/**
 * Karma sınav 2b (owner, 1 Dec 2026): "her türlü soru olmalı". Besides multiple choice (and true/false, stored as
 * two-option multiple choice) a teacher's test can hold:
 *  - OPEN  açık uçlu: the student writes; the teacher grades (points + short note);
 *  - FILL  boşluk doldurma: blanks are written "___" in the stem; each blank has accepted answers ("Ankara / ankara");
 *  - MATCH eşleştirme: left items are matched to right items.
 * Owner decision: FILL and MATCH are scored by the system and the teacher may change the points; OPEN is graded by
 * the teacher. A test with only multiple choice and no points keeps the old net scoring exactly.
 */
export type QType = 'MC' | 'OPEN' | 'FILL' | 'MATCH';
export const QTYPES: QType[] = ['MC', 'OPEN', 'FILL', 'MATCH'];
export const MAX_OPEN_ANSWER = 4000;
export const MAX_FILL_ANSWER = 200;
export const MAX_BLANKS = 10;
export const MAX_PAIRS = 8;
const BLANK = /_{3,}/g;

export type ScoreQ = { id: string; qtype: QType; correct_answer: string | null; points: number | null; answer_json: string | null; options_json?: string | null; stem_text?: string | null };
export type Grade = { points: number; note?: string; by?: string; at?: string };

export const qtypeOf = (v: unknown): QType => (QTYPES.includes(v as QType) ? (v as QType) : 'MC');
export const blanksIn = (stem: string | null | undefined) => (String(stem || '').match(BLANK) || []).length;
export const stemParts = (stem: string | null | undefined) => String(stem || '').split(BLANK);

/** "  İstanbul. " and "istanbul" are the same answer; Turkish dotted/dotless i is respected. */
export function normalizeFill(v: unknown) {
  return String(v ?? '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').replace(/^[\s"'“”‘’]+|[\s"'“”‘’.,;:!?]+$/g, '').trim();
}

/** FILL key: one list of accepted answers per blank. MATCH key: for each left item, the index of its right item. */
export function parseKey(q: Pick<ScoreQ, 'qtype' | 'answer_json'>): any {
  try { const v = JSON.parse(q.answer_json || 'null'); return v; } catch { return null; }
}
export function matchSides(options_json: string | null | undefined): { left: string[]; right: string[] } {
  try { const v = JSON.parse(options_json || '{}'); return { left: Array.isArray(v?.left) ? v.left.map(String) : [], right: Array.isArray(v?.right) ? v.right.map(String) : [] }; } catch { return { left: [], right: [] }; }
}

/** Whether the question's key is complete enough to give the test. */
export function keyReady(q: ScoreQ) {
  if (q.qtype === 'MC') return Boolean(q.correct_answer);
  if (q.qtype === 'OPEN') return true;
  const k = parseKey(q);
  if (q.qtype === 'FILL') return Array.isArray(k) && k.length > 0 && k.length === blanksIn(q.stem_text) && k.every((a: any) => Array.isArray(a) && a.some((x: any) => normalizeFill(x)));
  const { left, right } = matchSides(q.options_json);
  return Array.isArray(k) && left.length >= 2 && k.length === left.length && k.every((i: any) => Number.isInteger(i) && i >= 0 && i < right.length);
}

/** The student's answer as stored: a letter, a text, or a JSON list (FILL texts / MATCH indexes). Anything else is dropped. */
export function cleanAnswer(q: ScoreQ, raw: unknown, letters: string[]): string | null {
  if (q.qtype === 'MC') { const c = String(raw ?? '').toUpperCase(); return letters.includes(c) ? c : null; }
  if (q.qtype === 'OPEN') { const s = String(raw ?? '').replace(/\r\n/g, '\n').trim().slice(0, MAX_OPEN_ANSWER); return s || null; }
  let list: any; try { list = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!Array.isArray(list)) return null;
  if (q.qtype === 'FILL') {
    const n = blanksIn(q.stem_text); const out = Array.from({ length: n }, (_, i) => String(list[i] ?? '').trim().slice(0, MAX_FILL_ANSWER));
    return out.some(Boolean) ? JSON.stringify(out) : null;
  }
  const { left, right } = matchSides(q.options_json);
  const out = left.map((_, i) => { const v = list[i]; return Number.isInteger(v) && v >= 0 && v < right.length ? v : null; });
  return out.some((v) => v !== null) ? JSON.stringify(out) : null;
}

export const maxPoints = (q: Pick<ScoreQ, 'points'>) => (q.points && q.points > 0 ? Number(q.points) : 1);
const round2 = (n: number) => Math.round(n * 100) / 100;

export type Marked = { earned: number; max: number; status: 'CORRECT' | 'WRONG' | 'PARTIAL' | 'BLANK' | 'PENDING' | 'CANCELLED'; auto: boolean };
/** One question: what the system gives, before or after the teacher's grade. */
export function markQuestion(q: ScoreQ, answer: string | undefined, grade?: Grade | null): Marked {
  const max = maxPoints(q);
  if (q.qtype === 'MC' && q.correct_answer === 'X') return { earned: 0, max: 0, status: 'CANCELLED', auto: true };
  const by = (earned: number, auto: boolean): Marked => ({ earned: round2(earned), max, auto, status: earned >= max - 1e-9 ? 'CORRECT' : earned <= 0 ? 'WRONG' : 'PARTIAL' });
  if (!answer) return grade ? by(Math.min(max, Math.max(0, grade.points)), false) : { earned: 0, max, status: 'BLANK', auto: true };
  if (grade) return by(Math.min(max, Math.max(0, grade.points)), false);
  if (q.qtype === 'MC') return by(answer === q.correct_answer ? max : 0, true);
  if (q.qtype === 'OPEN') return { earned: 0, max, status: 'PENDING', auto: false };
  let list: any[] = []; try { list = JSON.parse(answer); } catch { list = []; }
  const key = parseKey(q);
  if (q.qtype === 'FILL') {
    const n = Array.isArray(key) ? key.length : 0; if (!n) return { earned: 0, max, status: 'PENDING', auto: false };
    const ok = key.filter((acc: any[], i: number) => acc.map(normalizeFill).filter(Boolean).includes(normalizeFill(list[i]))).length;
    return by((max * ok) / n, true);
  }
  const n = Array.isArray(key) ? key.length : 0; if (!n) return { earned: 0, max, status: 'PENDING', auto: false };
  const ok = key.filter((r: number, i: number) => list[i] === r).length;
  return by((max * ok) / n, true);
}

/** Tests with another kind of question or any points are scored by points; plain multiple-choice tests keep nets. */
export const pointsMode = (qs: Pick<ScoreQ, 'qtype' | 'points'>[]) => qs.some((q) => q.qtype !== 'MC' || q.points != null);

export function scorePoints(order: string[], qs: Map<string, ScoreQ>, answers: Record<string, string>, grades: Record<string, Grade>) {
  let correct = 0, wrong = 0, blank = 0, pending = 0, earned = 0, total = 0;
  for (const id of order) {
    const q = qs.get(id); if (!q) continue;
    const m = markQuestion(q, answers[id], grades[id]);
    if (m.status === 'CANCELLED') continue;
    total += m.max; earned += m.earned;
    if (m.status === 'PENDING') pending++; else if (m.status === 'BLANK') blank++; else if (m.status === 'CORRECT') correct++; else wrong++;
  }
  return { correct, wrong, blank, pending, earned: round2(earned), total: round2(total), net: round2(earned), score: total ? round2((earned / total) * 100) : 0 };
}

/** Readable key for the answer-key sheet and the teacher. */
export function keyText(q: ScoreQ) {
  const k = parseKey(q);
  if (q.qtype === 'MC') return String(q.correct_answer || '');
  if (q.qtype === 'OPEN') return k?.rubric ? String(k.rubric) : 'Açık uçlu · öğretmen puanlar';
  if (q.qtype === 'FILL') return Array.isArray(k) ? k.map((a: string[], i: number) => `${i + 1}) ${a.join(' / ')}`).join('   ') : '';
  const { left } = matchSides(q.options_json);
  return Array.isArray(k) ? left.map((_, i) => `${i + 1}-${'abcdefgh'[k[i]] ?? '?'}`).join('  ') : '';
}
export const QTYPE_LABEL: Record<QType, string> = { MC: 'Çoktan seçmeli', OPEN: 'Açık uçlu', FILL: 'Boşluk doldurma', MATCH: 'Eşleştirme' };
