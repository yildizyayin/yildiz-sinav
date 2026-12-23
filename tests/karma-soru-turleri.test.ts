import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';
import { createSession } from '../worker/lib/auth';
import { cleanAnswer, keyReady, markQuestion, normalizeFill, pointsMode, scorePoints, type ScoreQ } from '../worker/lib/quick-test-kinds';
import { readOtherKind } from '../worker/lib/quick-test-pool';

/**
 * Karma sınav 2b (owner, 1 Dec 2026): open-ended, fill-in and matching questions. Fill-in and matching are scored by
 * the system and the teacher may change the points; open-ended is graded by the teacher. Synthetic data only.
 */
const Q = (x: Partial<ScoreQ>): ScoreQ => ({ id: 'q', qtype: 'MC', correct_answer: null, points: null, answer_json: null, options_json: null, stem_text: null, ...x });

describe('Soru türleri — kurallar', () => {
  it('fill-in answers ignore case, spaces and end punctuation; Turkish İ/ı are kept apart', () => {
    expect(normalizeFill('  Ankara. ')).toBe('ankara');
    expect(normalizeFill('İSTANBUL')).toBe('istanbul');
    expect(normalizeFill('ılık')).not.toBe(normalizeFill('ilik'));
  });
  it('fill-in and matching give partial points; open waits for the teacher; a grade wins', () => {
    const fill = Q({ qtype: 'FILL', points: 4, stem_text: 'Başkent ___, en kalabalık şehir ___.', answer_json: JSON.stringify([['Ankara'], ['İstanbul', 'Istanbul']]) });
    expect(keyReady(fill)).toBe(true);
    expect(markQuestion(fill, JSON.stringify(['ankara', 'izmir']))).toMatchObject({ earned: 2, max: 4, status: 'PARTIAL' });
    expect(markQuestion(fill, JSON.stringify(['ANKARA', 'istanbul']))).toMatchObject({ earned: 4, status: 'CORRECT' });
    const match = Q({ qtype: 'MATCH', points: 3, options_json: JSON.stringify({ left: ['a', 'b', 'c'], right: ['C', 'A', 'B'] }), answer_json: JSON.stringify([1, 2, 0]) });
    expect(markQuestion(match, JSON.stringify([1, 0, 0]))).toMatchObject({ earned: 2, status: 'PARTIAL' });
    const open = Q({ qtype: 'OPEN', points: 10 });
    expect(markQuestion(open, 'Fotosentez ışıkla olur.')).toMatchObject({ status: 'PENDING' });
    expect(markQuestion(open, undefined)).toMatchObject({ status: 'BLANK', earned: 0 });
    expect(markQuestion(open, 'x', { points: 7 })).toMatchObject({ earned: 7, status: 'PARTIAL' });
    expect(markQuestion(fill, JSON.stringify(['x', 'y']), { points: 3 })).toMatchObject({ earned: 3 });
    expect(markQuestion(open, 'x', { points: 50 })).toMatchObject({ earned: 10 });
  });
  it('a plain multiple-choice test keeps nets; any other kind or points switches to points', () => {
    expect(pointsMode([Q({}), Q({})])).toBe(false);
    expect(pointsMode([Q({}), Q({ qtype: 'OPEN' })])).toBe(true);
    expect(pointsMode([Q({ points: 5 })])).toBe(true);
    const qs = new Map([['m', Q({ id: 'm', correct_answer: 'A', points: 5 })], ['o', Q({ id: 'o', qtype: 'OPEN', points: 5 })], ['x', Q({ id: 'x', correct_answer: 'X' })]]);
    expect(scorePoints(['m', 'o', 'x'], qs, { m: 'A', o: 'cevap' }, {})).toMatchObject({ correct: 1, pending: 1, earned: 5, total: 10, score: 50 });
    expect(scorePoints(['m', 'o', 'x'], qs, { m: 'A', o: 'cevap' }, { o: { points: 4 } })).toMatchObject({ pending: 0, earned: 9, score: 90 });
  });
  it('student answers are cleaned by kind', () => {
    const fill = Q({ qtype: 'FILL', stem_text: '___ ve ___' });
    expect(cleanAnswer(fill, JSON.stringify(['a', 'b', 'c']), ['A'])).toBe(JSON.stringify(['a', 'b']));
    expect(cleanAnswer(fill, 'not json', ['A'])).toBeNull();
    const match = Q({ qtype: 'MATCH', options_json: JSON.stringify({ left: ['1', '2'], right: ['x', 'y'] }) });
    expect(cleanAnswer(match, [1, 9], ['A'])).toBe(JSON.stringify([1, null]));
    expect(cleanAnswer(Q({ qtype: 'OPEN' }), '  metin  ', ['A'])).toBe('metin');
    expect(cleanAnswer(Q({}), 'b', ['A', 'B'])).toBe('B');
  });
  it('teacher input is checked; matching is shuffled with a correct key', () => {
    expect(readOtherKind({ type: 'FILL', stem: 'Boşluk yok burada' })).toHaveProperty('error');
    expect(readOtherKind({ type: 'FILL', stem: 'Başkent ___ şehridir.', blanks: [''] })).toHaveProperty('error');
    expect(readOtherKind({ type: 'MATCH', stem: 'Eşleştiriniz.', pairs: [{ left: 'a', right: '' }, { left: 'b', right: 'B' }] })).toHaveProperty('error');
    const m: any = readOtherKind({ type: 'MATCH', stem: 'Eşleştiriniz.', pairs: [{ left: 'Su', right: 'H2O' }, { left: 'Tuz', right: 'NaCl' }, { left: 'Şeker', right: 'C12H22O11' }] });
    const key = JSON.parse(m.key);
    expect(m.options.left.map((l: string, i: number) => [l, m.options.right[key[i]]])).toEqual([['Su', 'H2O'], ['Tuz', 'NaCl'], ['Şeker', 'C12H22O11']]);
    expect(m.options.right).not.toEqual(['H2O', 'NaCl', 'C12H22O11']);
  });
});

async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO institution_feature_overrides(institution_id,feature_key,enabled) VALUES('school','STUDIO',1);`);
  const app = (await import('../worker/preview-policy-production-entry')).default as any;
  const cookies: Record<string, string> = {};
  const call = async (who: string | null, path: string, method = 'GET', body?: any) => {
    if (who && !cookies[who]) cookies[who] = (await createSession(t.env, who, new Request('https://app.anunex.com'), false)).headers.get('Set-Cookie')!.split(';')[0];
    const r = await app.fetch(new Request(`https://app.anunex.com${path}`, { method, headers: { ...(who ? { Cookie: cookies[who] } : {}), Origin: 'https://app.anunex.com', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), t.env, { waitUntil() {} });
    const text = await r.text(); let data: any = null; try { data = JSON.parse(text); } catch { /* */ } return { status: r.status, data, text, headers: r.headers };
  };
  return { t, call };
}

describe('Soru türleri — sınav akışı', () => {
  it('a mixed test is written, printed, taken online, scored, graded by the teacher and the student sees the result', async () => {
    const { t, call } = await world();
    const id = (await call('teacher', '/api/quick-tests', 'POST', { title: 'Karma yazılı', gradeLevel: 8, subjectLabel: 'Fen', optionCount: 4, rightsDeclared: true })).data.id;
    const add = (b: any) => call('teacher', `/api/quick-tests/${id}/own-questions`, 'POST', { rightsDeclared: true, ...b });
    expect((await add({ stem: 'Hangisi gazdır?', options: ['Su', 'Buz', 'Buhar', 'Taş'], correctAnswer: 'C' })).status).toBe(201);
    expect((await add({ type: 'OPEN', stem: 'Fotosentezi açıklayınız.', points: 10, answerLines: 5, rubric: 'Işık, su, karbondioksit, besin üretimi' })).status).toBe(201);
    expect((await add({ type: 'FILL', stem: 'Suyun formülü ___, tuzun formülü ___.', points: 4, blanks: ['H2O', 'NaCl / sodyum klorür'] })).status).toBe(201);
    const m = await add({ type: 'MATCH', stem: 'Eşleştiriniz.', points: 3, pairs: [{ left: 'Kalp', right: 'Dolaşım' }, { left: 'Akciğer', right: 'Solunum' }, { left: 'Mide', right: 'Sindirim' }] });
    expect(m.status, m.text).toBe(201);

    const detail = await call('teacher', `/api/quick-tests/${id}`);
    const qs = detail.data.questions;
    expect(qs.map((q: any) => [q.qtype, q.ready, q.points])).toEqual([['MC', true, null], ['OPEN', true, 10], ['FILL', true, 4], ['MATCH', true, 3]]);
    expect(qs[2].keyText).toContain('NaCl / sodyum klorür');

    const check = await call('teacher', `/api/quick-tests/${id}/check`);
    expect(check.data.check.blockers).toEqual([]);
    expect(check.data.check.warnings.map((w: any) => w.code)).toContain('OPTICAL_MC_ONLY');
    const pdf = await call('teacher', `/api/quick-tests/${id}/pdf`);
    expect(pdf.status).toBe(200);
    expect((await call('teacher', `/api/quick-tests/${id}/answer-key`)).status).toBe(200);

    const ses = await call('teacher', `/api/quick-tests/${id}/sessions`, 'POST', { durationMinutes: 30, shuffle: false });
    expect(ses.status, ses.text).toBe(201);
    const code = ses.data.session.code;
    expect((await call(null, `/api/public/quick-tests/${code}`)).data.exam.questionCount).toBe(4);
    const start = await call(null, `/api/public/quick-tests/${code}/start`, 'POST', { name: 'Ada Yıldız', number: '501' });
    expect(start.status, start.text).toBe(201);
    const ex = start.data.questions;
    expect(ex.map((q: any) => q.qtype)).toEqual(['MC', 'OPEN', 'FILL', 'MATCH']);
    expect(ex[2].blanks).toBe(2);
    expect(ex[3].left).toEqual(['Kalp', 'Akciğer', 'Mide']);
    expect(JSON.stringify(ex)).not.toContain('NaCl / sodyum');
    expect(ex[3]).not.toHaveProperty('key');
    const right: string[] = ex[3].right;
    const answers = { [ex[0].id]: 'C', [ex[1].id]: 'Bitkiler ışıkla besin üretir.', [ex[2].id]: JSON.stringify(['h2o', 'Sodyum klorür']), [ex[3].id]: JSON.stringify([right.indexOf('Dolaşım'), right.indexOf('Sindirim'), right.indexOf('Sindirim')]) };
    const sub = await call(null, `/api/public/quick-tests/attempts/${start.data.attemptId}/submit?t=${start.data.token}`, 'POST', { answers });
    expect(sub.status, sub.text).toBe(200);
    // 1 (MC) + 4 (fill) + 2 (two pairs of three) of 18; open waits.
    expect(sub.data.result).toMatchObject({ correct: 2, pending: 1, earned: 7, total: 18 });

    const g = await call('teacher', `/api/quick-tests/${id}/grading`);
    expect(g.status, g.text).toBe(200);
    expect(g.data.pendingAttempts).toBe(1);
    const open = g.data.questions.find((q: any) => q.qtype === 'OPEN');
    expect(open.answers[0]).toMatchObject({ name: 'Ada Yıldız', answer: 'Bitkiler ışıkla besin üretir.', status: 'PENDING' });
    expect((await call('teacher', `/api/quick-tests/${id}/attempts/${open.answers[0].attemptId}/grades`, 'POST', { grades: { [open.id]: { points: 11 } } })).status).toBe(400);
    expect((await call('teacher', `/api/quick-tests/${id}/attempts/${open.answers[0].attemptId}/grades`, 'POST', { grades: { [ex[0].id]: { points: 1 } } })).status).toBe(400);
    const match = g.data.questions.find((q: any) => q.qtype === 'MATCH');
    const graded = await call('teacher', `/api/quick-tests/${id}/attempts/${open.answers[0].attemptId}/grades`, 'POST', { grades: { [open.id]: { points: 8, note: 'Karbondioksiti unutma.' }, [match.id]: { points: 2 } } });
    expect(graded.status, graded.text).toBe(200);
    expect(graded.data.result).toMatchObject({ pending: 0, earned: 15, total: 18 });
    const res = await call(null, `/api/public/quick-tests/attempts/${start.data.attemptId}/result?t=${start.data.token}`);
    expect(res.data.result).toMatchObject({ earned: 15, total: 18, pending: 0 });
    expect(t.db.prepare(`SELECT count(*) c FROM audit_logs WHERE action='QUICK_TEST_GRADED'`).get()).toEqual({ c: 1 });
  });

  it('a paper sheet reads only multiple choice; the other kinds wait for the teacher\'s points', async () => {
    const { call } = await world();
    const id = (await call('teacher', '/api/quick-tests', 'POST', { title: 'Kâğıt karma', gradeLevel: 8, subjectLabel: 'Fen', optionCount: 4, rightsDeclared: true })).data.id;
    await call('teacher', `/api/quick-tests/${id}/own-questions`, 'POST', { rightsDeclared: true, stem: 'Hangisi gazdır?', options: ['Su', 'Buz', 'Buhar', 'Taş'], correctAnswer: 'C' });
    await call('teacher', `/api/quick-tests/${id}/own-questions`, 'POST', { rightsDeclared: true, type: 'FILL', stem: 'Suyun formülü ___.', points: 2, blanks: ['H2O'] });
    const p = await call('teacher', `/api/quick-tests/${id}/paper`, 'POST', { name: 'Can Er', number: '7', answers: 'CA' });
    expect(p.status, p.text).toBe(201);
    expect(p.data.result).toMatchObject({ correct: 1, pending: 1, earned: 1, total: 3 });
    const g = await call('teacher', `/api/quick-tests/${id}/grading`);
    const fill = g.data.questions[0];
    expect(fill.answers[0]).toMatchObject({ paper: true, answer: null, status: 'PENDING' });
    const done = await call('teacher', `/api/quick-tests/${id}/attempts/${p.data.id}/grades`, 'POST', { grades: { [fill.id]: { points: 2 } } });
    expect(done.data.result).toMatchObject({ pending: 0, earned: 3, score: 100 });
  });

  it('own questions of other kinds come back from "Benim sorularım" with their key', async () => {
    const { call } = await world();
    const a = (await call('teacher', '/api/quick-tests', 'POST', { title: 'Deneme A', gradeLevel: 8, subjectLabel: 'Fen', optionCount: 4, rightsDeclared: true })).data.id;
    const f = await call('teacher', `/api/quick-tests/${a}/own-questions`, 'POST', { rightsDeclared: true, type: 'FILL', stem: 'Suyun formülü ___.', points: 2, blanks: ['H2O'] });
    const mine = await call('teacher', '/api/quick-tests/my-questions');
    expect(mine.data.questions[0]).toMatchObject({ id: f.data.questionId, qtype: 'FILL' });
    const b = (await call('teacher', '/api/quick-tests', 'POST', { title: 'Deneme B', gradeLevel: 8, subjectLabel: 'Fen', optionCount: 4, rightsDeclared: true })).data.id;
    expect((await call('teacher', `/api/quick-tests/${b}/bank-questions`, 'POST', { questionIds: [f.data.questionId] })).data).toMatchObject({ added: 1 });
    const d = await call('teacher', `/api/quick-tests/${b}`);
    expect(d.data.questions[0]).toMatchObject({ qtype: 'FILL', ready: true });
    expect((await call('teacher', `/api/quick-tests/${b}/questions/${d.data.questions[0].id}`, 'PATCH', { correctAnswer: 'A' })).status).toBe(400);
    expect((await call('teacher', `/api/quick-tests/${b}/questions/${d.data.questions[0].id}`, 'PATCH', { points: 6 })).status).toBe(200);
    expect((await call('teacher', `/api/quick-tests/${b}`)).data.questions[0].points).toBe(6);
  });
});
