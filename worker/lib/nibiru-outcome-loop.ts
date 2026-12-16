import type { AuthUser, Env } from '../types';
import { all, audit, one, uuid } from './db';
import { completeCoachFollowup, eligibleCoachMiniTestQuestions, evaluateMiniTest } from './coach-mastery-cycle';
import { startOutcomeMiniTest } from './mini-test-catalog';
import { hydrateQuestionMedia } from './question-content';
import { SERVABLE_VIDEO_SQL } from './video-links';
import { outcomeClip } from './outcome-videos';
import { publishedForLearnersSql } from './exam-schedule';
import { gameAvailability } from './learning-universe/map';
import { startUniverseSession, studentContext } from './learning-universe/sessions';
import { featureEnabledFor } from './platform-feature-policy';
import { LEARNED_RULE, outcomeQuestionTarget, unifiedOutcomeEvidence } from './unified-outcome-evidence';
import { forGradeSql, storyOutcomeFor } from './video-story-outcomes';

/**
 * Nibiru kazanım iyileştirme döngüsü (owner, 9 Nov 2026): "öğrenci deneme sınavı yaptıktan sonra yanlışlarından ya da
 * eksik kazanımlarından video (YouTube) yönlendirme; mini test yetersiz kalırsa mini oyun; mini oyun yetersiz kalırsa
 * öğretmene bildirim".
 *
 *  1. the outcome comes from the deneme question's own outcome link, or from the student's verified outcome list;
 *  2. video: only an approved, published video for that outcome. Automatically found YouTube videos stay candidates
 *     for a teacher to approve (A067), so with none the step says so and the loop goes on to the mini test;
 *  3. mini test: the existing coach mini test (5 different approved questions, pass at 80%);
 *  4. failed → the outcome mini game. With approved activity content for the outcome (and Öğrenme Evreni switched on)
 *     it is an Öğrenme Evreni game (a final when two kinds exist, else a non-question activity), graded by the engine;
 *     otherwise a timed round of 5 other approved questions of the same outcome, graded here;
 *  5. passed (test or game) → the loop is done; the badge is given only when the unified karne already counts the
 *     outcome as learned (enough different questions), otherwise it says how many more are needed;
 *  6. game failed, or no questions/curriculum match to measure with → one notification to the class's subject and
 *     guidance teachers (institution managers when the class has none). Never repeated for the same student and
 *     outcome within NOTIFY_QUIET_DAYS.
 * Nothing is made up: no video, no questions, no outcome match → the screen says so and a teacher is told.
 */
export const GAME_PASS = 0.8;
export const GAME_QUESTIONS = 5;
export const NOTIFY_QUIET_DAYS = 14;

/**
 * Nibiru fen döngüsü (owner, 2 Dec 2026: "youtube kazanım videoları fen grubunda şimdilik olmayacak onun yerine bizim bu
 * hikayeli videolar olacak sonra mini oyun sonra mini 5 soruluk test"; the same day: "5 ve 8 arası ilk etapta", a lost
 * game still goes on to the test, a failed test goes straight to the teacher, no parent notice, one active fen loop):
 *  1. Videolu Hikâye — the approved story that serves the outcome this year (it teaches; it is not a measurement).
 *     A story finished in the last STORY_SKIP_DAYS with STORY_SKIP_RATE first tries may be skipped;
 *  2. Öğrenme Evreni mini oyunu — practice; at most FEN_GAME_TRIES tries, then on to the test whatever the score;
 *  3. 5 soruluk mini test (the coach mini test, 4/5 to pass) — the only step that measures; passed → done (badge rule
 *     unchanged), failed → straight to the class's subject and guidance teachers, with the story's misconceptions.
 * No YouTube, no school link, no automatic video. A missing story or game is said and skipped; nothing is made up.
 */
export const FEN_GAME_TRIES = 2;
export const STORY_SKIP_DAYS = 30;
export const STORY_SKIP_RATE = 0.8;

export { isFenFlow } from './fen-flow';
import { isFenFlow } from './fen-flow';
import { withProgramYear } from './program-year';

/** The story decisions the student first answered with a misconception (explorations after the first pick do not count). */
export function storyMisconceptions(graph: any, path: unknown): Array<{ decision: string; prompt: string; text: string }> {
  const scenes = Object.values((graph && graph.scenes) || {}) as any[];
  const firsts = new Map<string, string>();
  for (const p of Array.isArray(path) ? path : []) if (p && !p.explore && p.decision && !firsts.has(String(p.decision))) firsts.set(String(p.decision), String(p.option));
  const out: Array<{ decision: string; prompt: string; text: string }> = [];
  for (const s of scenes) {
    const d = s?.decision; if (!d || !firsts.has(d.id)) continue;
    const o = (d.options || []).find((x: any) => x.id === firsts.get(d.id));
    if (o?.fit === 'MISCONCEPTION') out.push({ decision: d.id, prompt: String(d.prompt || ''), text: String(o.text || '') });
  }
  return out;
}

/** First-try rate of a viewing's answered questions; null when nothing was asked. */
export function storyFirstTryRate(answers: unknown): number | null {
  const list = Object.values((answers && typeof answers === 'object' ? answers : {}) as Record<string, any>);
  if (!list.length) return null;
  return list.filter((a) => a && a.first === true).length / list.length;
}

/** Where a fen loop stands. gameAvailable: an Evren game can still be played (an open round counts). */
export function fenStep(l: { status: string; storyReady: boolean; storyDone: boolean; gameDone: boolean; gameAvailable: boolean }) {
  if (l.status === 'PASSED' || l.status === 'TEACHER_REVIEW' || l.status === 'CLOSED') return l.status as 'PASSED' | 'TEACHER_REVIEW' | 'CLOSED';
  if (l.storyReady && !l.storyDone) return 'STORY' as const;
  if (!l.gameDone && l.gameAvailable) return 'GAME' as const;
  return 'MINI_TEST' as const;
}

type Loop = Record<string, any>;
const parse = <T,>(v: string | null, f: T): T => { try { return v ? JSON.parse(v) : f; } catch { return f; } };
const norm = (v: unknown) => String(v ?? '').trim().toLocaleUpperCase('tr-TR');

export async function enrollment(env: Env, user: AuthUser) {
  if (user.role !== 'STUDENT' || !user.student_id || !user.institution_id) return null;
  return withProgramYear(env, await one<any>(env.DB.prepare(`SELECT e.id,e.institution_id,e.season_id,e.grade_level,e.class_id,s.academic_year FROM student_enrollments e
    JOIN institution_seasons s ON s.id=e.season_id AND s.institution_id=e.institution_id
    WHERE e.student_id=? AND e.institution_id=? AND e.status='ACTIVE' ORDER BY e.created_at DESC,e.id DESC LIMIT 1`).bind(user.student_id, user.institution_id)));
}

export async function verifiedOutcome(env: Env, outcomeId: string, enr: any) {
  return one<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,o.subject_id,o.grade_level,s.name subject_name,s.code subject_code FROM outcomes o
    JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id LEFT JOIN subjects s ON s.id=o.subject_id
    WHERE o.id=? AND o.active=1 AND cv.verified=1 AND cv.academic_year=? AND cv.grade_level=? AND o.grade_level=?`).bind(outcomeId, enr.academic_year, enr.grade_level, enr.grade_level));
}

/** The video for the outcome: a published topic video link, an approved learning video, the school's link, an automatic segment. */
async function approvedVideo(env: Env, outcomeId: string, examQuestionId: string | null, institutionId: string | null = null) {
  const link = await one<any>(env.DB.prepare(`SELECT vl.id,vl.url,vl.title FROM video_links vl
    WHERE vl.link_type='TOPIC' AND (vl.outcome_id=? OR (? IS NOT NULL AND vl.exam_question_id=?)) AND ${SERVABLE_VIDEO_SQL}
    ORDER BY CASE WHEN vl.outcome_id=? THEN 0 ELSE 1 END,vl.id LIMIT 1`).bind(outcomeId, examQuestionId, examQuestionId, outcomeId));
  if (link) return { kind: 'VIDEO_LINK', id: link.id as string };
  const lv = await one<any>(env.DB.prepare(`SELECT id FROM learning_videos WHERE node_id=? AND approved=1 AND active=1
    ORDER BY CASE WHEN duration_seconds BETWEEN 180 AND 300 THEN 0 WHEN duration_seconds BETWEEN 60 AND 600 THEN 1 ELSE 2 END,created_at DESC,id LIMIT 1`).bind(`ln_${outcomeId}`));
  if (lv) return { kind: 'LEARNING_VIDEO', id: lv.id as string };
  // owner 12 Nov 2026: then the school's own link, then an automatically found YouTube segment of the outcome
  const clip = await outcomeClip(env, outcomeId, institutionId);
  return clip ? { kind: clip.kind as string, id: clip.id } : null;
}

/** The approved Videolu Hikâye that serves this outcome for the student's year and grade (the shelf's own rule). */
export async function storyForOutcome(env: Env, user: AuthUser, outcomeId: string, enr: { academic_year: string; grade_level: number }) {
  if (!(await featureEnabledFor(env, user, 'LEARNING_UNIVERSE'))) return null;
  const rows = await all<any>(env.DB.prepare(`SELECT v.id,v.outcome_id,v.grade_level,v.title,v.graph_json FROM video_stories v WHERE v.status='APPROVED' AND ${forGradeSql} ORDER BY v.approved_at,v.id`)
    .bind(enr.academic_year, enr.grade_level, enr.academic_year, enr.grade_level, enr.grade_level));
  for (const r of rows) if ((await storyOutcomeFor(env, r, enr.academic_year, Number(enr.grade_level))) === outcomeId) return r as { id: string; title: string; graph_json: string };
  return null;
}

async function videoDetail(env: Env, loop: Loop) {
  if (!loop.video_ref) return null;
  if (loop.video_kind === 'TEACHER_VIDEO') {
    const v = await one<any>(env.DB.prepare(`SELECT url,title,start_seconds,end_seconds FROM outcome_teacher_videos WHERE id=? AND active=1`).bind(loop.video_ref));
    return v ? { url: v.url, title: v.title, durationSeconds: v.end_seconds ? v.end_seconds - Number(v.start_seconds || 0) : null, start: Number(v.start_seconds || 0), end: v.end_seconds ?? null, source: 'TEACHER' } : null;
  }
  if (loop.video_kind === 'AUTO_YOUTUBE') {
    const v = await one<any>(env.DB.prepare(`SELECT id,youtube_video_id,title,start_seconds,end_seconds,duration_seconds FROM outcome_auto_videos WHERE id=? AND status='ACTIVE'`).bind(loop.video_ref));
    return v ? { url: `https://www.youtube.com/watch?v=${v.youtube_video_id}`, title: v.title, durationSeconds: v.end_seconds != null ? v.end_seconds - Number(v.start_seconds || 0) : v.duration_seconds ?? null, start: Number(v.start_seconds || 0), end: v.end_seconds ?? null, source: 'AUTO', autoId: v.id } : null;
  }
  if (loop.video_kind === 'VIDEO_LINK') {
    const v = await one<any>(env.DB.prepare(`SELECT vl.url,vl.title FROM video_links vl WHERE vl.id=? AND ${SERVABLE_VIDEO_SQL}`).bind(loop.video_ref));
    return v ? { url: v.url, title: v.title || 'Konu anlatımı', durationSeconds: null } : null;
  }
  const v = await one<any>(env.DB.prepare(`SELECT url,title,duration_seconds FROM learning_videos WHERE id=? AND approved=1 AND active=1`).bind(loop.video_ref));
  return v ? { url: v.url, title: v.title, durationSeconds: v.duration_seconds ?? null } : null;
}

async function ownLoop(env: Env, user: AuthUser, loopId: string) {
  if (user.role !== 'STUDENT' || !user.student_id) return null;
  return one<Loop>(env.DB.prepare(`SELECT * FROM nibiru_outcome_loops WHERE id=? AND student_id=? AND institution_id=?`).bind(loopId, user.student_id, user.institution_id));
}

export async function startOutcomeLoop(env: Env, user: AuthUser, body: { outcomeId?: unknown; examQuestionId?: unknown }) {
  const enr = await enrollment(env, user);
  if (!enr) return { ok: false, reason: 'STUDENT_ONLY' } as const;
  let outcomeId = typeof body.outcomeId === 'string' ? body.outcomeId : '';
  const examQuestionId = typeof body.examQuestionId === 'string' && body.examQuestionId ? body.examQuestionId : null;
  if (examQuestionId) {
    // only a question the student got wrong or left blank in a deneme whose results were published to them
    const links = await all<any>(env.DB.prepare(`SELECT qo.outcome_id FROM student_answers sa JOIN exam_participants ep ON ep.id=sa.participant_id
      JOIN question_outcomes qo ON qo.exam_question_id=sa.exam_question_id
      WHERE ep.student_id=? AND sa.exam_question_id=? AND sa.status IN ('WRONG','BLANK') AND ${publishedForLearnersSql('ep.exam_id')}`).bind(user.student_id, examQuestionId));
    if (!links.length) return { ok: false, reason: 'QUESTION_NOT_FOUND' } as const;
    if (!outcomeId) outcomeId = links[0].outcome_id;
    else if (!links.some((l) => l.outcome_id === outcomeId)) return { ok: false, reason: 'QUESTION_NOT_FOUND' } as const;
  }
  if (!outcomeId) return { ok: false, reason: 'OUTCOME_REQUIRED' } as const;
  const outcome = await verifiedOutcome(env, outcomeId, enr);
  if (!outcome) return { ok: false, reason: 'OUTCOME_NOT_VERIFIED' } as const;
  const running = await one<Loop>(env.DB.prepare(`SELECT id FROM nibiru_outcome_loops WHERE student_id=? AND outcome_id=? AND status='ACTIVE'`).bind(user.student_id, outcomeId));
  if (running) return { ok: true, reused: true, loopId: running.id as string } as const;
  const fen = isFenFlow(outcome);
  const busyFen = () => one<any>(env.DB.prepare(`SELECT l.id,o.code,o.title FROM nibiru_outcome_loops l JOIN outcomes o ON o.id=l.outcome_id
    WHERE l.student_id=? AND l.flow='FEN' AND l.status='ACTIVE' AND l.waiting=0 AND l.outcome_id<>? ORDER BY l.created_at LIMIT 1`).bind(user.student_id, outcomeId));
  if (fen) {
    // one fen loop at a time (owner, 2 Dec 2026): the student finishes it before the next outcome opens
    const busy = await busyFen();
    if (busy) return { ok: false, reason: 'FEN_LOOP_BUSY', details: { loopId: busy.id as string, code: busy.code as string, title: busy.title as string } } as const;
  }
  // fen: no YouTube, no school link, no automatic video — the story is the teaching step
  const video = fen ? null : await approvedVideo(env, outcomeId, examQuestionId, enr.institution_id);
  const story = fen ? await storyForOutcome(env, user, outcomeId, enr) : null;
  const id = uuid('nol');
  await env.DB.prepare(`INSERT OR IGNORE INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,source_ref,video_kind,video_ref,flow,story_id,activated_at,started_at)
    SELECT ?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP WHERE ?=0 OR NOT EXISTS(SELECT 1 FROM nibiru_outcome_loops WHERE student_id=? AND flow='FEN' AND status='ACTIVE' AND waiting=0)`)
    .bind(id, user.student_id, enr.institution_id, enr.season_id, outcomeId, examQuestionId ? 'EXAM_QUESTION' : 'WEAK_OUTCOME', examQuestionId, video?.kind ?? null, video?.id ?? null, fen ? 'FEN' : 'CLASSIC', story?.id ?? null, fen ? 1 : 0, user.student_id).run();
  const created = await one<Loop>(env.DB.prepare(`SELECT id FROM nibiru_outcome_loops WHERE student_id=? AND outcome_id=? AND status='ACTIVE'`).bind(user.student_id, outcomeId));
  if (!created) {
    const busy = fen ? await busyFen() : null;   // another fen loop opened at the same moment
    if (busy) return { ok: false, reason: 'FEN_LOOP_BUSY', details: { loopId: busy.id as string, code: busy.code as string, title: busy.title as string } } as const;
    return { ok: false, reason: 'LOOP_NOT_CREATED' } as const;
  }
  if (created.id === id) await audit(env.DB, user.id, enr.institution_id, 'NIBIRU_LOOP_STARTED', 'nibiru_outcome_loop', id, { outcomeId, source: examQuestionId ? 'EXAM_QUESTION' : 'WEAK_OUTCOME', video: !!video, flow: fen ? 'FEN' : 'CLASSIC', story: story?.id ?? null });
  return { ok: true, reused: created.id !== id, loopId: created.id as string } as const;
}

/** Recipients allowed to see the student: the class's subject teacher for the outcome's subject and its guidance teacher. */
async function recipients(env: Env, loop: Loop, subjectId: string | null) {
  const enr = await one<any>(env.DB.prepare(`SELECT class_id FROM student_enrollments WHERE student_id=? AND institution_id=? AND season_id=? AND status='ACTIVE' LIMIT 1`).bind(loop.student_id, loop.institution_id, loop.season_id));
  let rows: any[] = [];
  if (enr?.class_id) rows = await all<any>(env.DB.prepare(`SELECT DISTINCT u.id FROM teacher_assignments ta JOIN users u ON u.id=ta.user_id
    WHERE ta.institution_id=? AND ta.season_id=? AND ta.class_id=? AND ta.active=1 AND u.active=1 AND u.institution_id=ta.institution_id
      AND ((ta.assignment_type='SUBJECT' AND ta.subject_id=?) OR ta.assignment_type='GUIDANCE')`).bind(loop.institution_id, loop.season_id, enr.class_id, subjectId));
  if (!rows.length) rows = await all<any>(env.DB.prepare(`SELECT id FROM users WHERE institution_id=? AND role='INSTITUTION_MANAGER' AND active=1`).bind(loop.institution_id));
  return rows.map((r) => r.id as string);
}

const REASON_TEXT: Record<string, string> = {
  GAME_NOT_ENOUGH: 'video, mini test ve mini oyundan sonra kazanım henüz oluşmadı',
  NOT_ENOUGH_QUESTIONS: 'mini test için yeterli onaylı soru yok; ölçme yapılamadı',
  NO_GAME_QUESTIONS: 'mini test geçilemedi ve mini oyun için yeterli onaylı soru yok',
  TEST_NOT_ENOUGH: 'hikâye ve mini oyundan sonra mini test geçilemedi',
  REPEAT_STRUGGLE: 'son 14 günde bu kazanımın çalışmasını geçmişti, yeni sonuçlarda yine zorlanıyor',
};

/** The line of waiting fen studies: a teacher's homework first (by due date), then Nibiru's, in curriculum order. */
export function queueOrder(a: { origin?: string | null; due_at?: string | null; code?: string | null }, b: { origin?: string | null; due_at?: string | null; code?: string | null }) {
  const p = (x: any) => (x.origin === 'ASSIGNMENT' ? 0 : 1);
  if (p(a) !== p(b)) return p(a) - p(b);
  if (p(a) === 0 && (a.due_at || '') !== (b.due_at || '')) return String(a.due_at || '9999').localeCompare(String(b.due_at || '9999'));
  return String(a.code || '').localeCompare(String(b.code || ''), 'tr', { numeric: true });
}

/** One fen study runs at a time: when none runs, the first waiting one becomes the running one. Returns its id. */
export async function promoteNextFen(env: Env, studentId: string) {
  const running = await one<any>(env.DB.prepare(`SELECT id FROM nibiru_outcome_loops WHERE student_id=? AND flow='FEN' AND status='ACTIVE' AND waiting=0 LIMIT 1`).bind(studentId));
  if (running) return running.id as string;
  const line = (await all<any>(env.DB.prepare(`SELECT l.id,l.origin,o.code,l.due_at FROM nibiru_outcome_loops l JOIN outcomes o ON o.id=l.outcome_id
    WHERE l.student_id=? AND l.flow='FEN' AND l.status='ACTIVE' AND l.waiting=1`).bind(studentId))).sort(queueOrder);
  if (!line.length) return null;
  await env.DB.prepare(`UPDATE nibiru_outcome_loops SET waiting=0,activated_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND waiting=1
    AND NOT EXISTS(SELECT 1 FROM nibiru_outcome_loops x WHERE x.student_id=? AND x.flow='FEN' AND x.status='ACTIVE' AND x.waiting=0)`).bind(line[0].id, studentId).run();
  return line[0].id as string;
}

/** A teacher's homework goes ahead (owner, 2 Dec 2026): a running study of Nibiru's (or the student's own) waits, where it was. */
export async function rebalanceFen(env: Env, studentId: string) {
  const line = (await all<any>(env.DB.prepare(`SELECT l.id,l.origin,l.waiting,o.code,l.due_at FROM nibiru_outcome_loops l JOIN outcomes o ON o.id=l.outcome_id
    WHERE l.student_id=? AND l.flow='FEN' AND l.status='ACTIVE'`).bind(studentId))).sort(queueOrder);
  const running = line.find((l) => !Number(l.waiting));
  const first = line[0];
  if (running && first && first.id !== running.id && first.origin === 'ASSIGNMENT' && running.origin !== 'ASSIGNMENT') {
    await env.DB.batch([
      env.DB.prepare(`UPDATE nibiru_outcome_loops SET waiting=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='ACTIVE'`).bind(running.id),
      env.DB.prepare(`UPDATE nibiru_outcome_loops SET waiting=0,activated_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='ACTIVE'`).bind(first.id),
    ]);
    return first.id as string;
  }
  return promoteNextFen(env, studentId);
}

/** What the fen steps showed, for the teacher: the story's misconceptions, the best game score, the test. */
async function fenNote(env: Env, loopId: string) {
  const l = await one<any>(env.DB.prepare(`SELECT l.misconceptions_json,l.game_best_percent,l.game_attempts,l.story_done_at,mt.correct_count,mt.question_count,mt.status mt_status
    FROM nibiru_outcome_loops l LEFT JOIN coach_mini_tests mt ON mt.id=l.mini_test_id WHERE l.id=?`).bind(loopId));
  if (!l) return '';
  const parts: string[] = [];
  const mis = parse<any[]>(l.misconceptions_json, []);
  if (mis.length) parts.push(`Hikâyede seçtiği yanılgı: ${mis.map((m) => `“${m.text}”`).join(', ')}`);
  else if (l.story_done_at) parts.push('Hikâyede yanılgı seçmedi');
  if (l.game_best_percent != null) parts.push(`Mini oyun %${Math.round(Number(l.game_best_percent))}`);
  if (l.mt_status === 'PASSED' || l.mt_status === 'FAILED') parts.push(`Mini test ${l.correct_count}/${l.question_count}`);
  return parts.join(' · ');
}

/** Moves the loop to teacher review and tells the teachers once. Returns how many were told (0 when quiet). */
export async function toTeacher(env: Env, loop: Loop, reason: string, detail: Record<string, unknown> = {}) {
  await env.DB.prepare(`UPDATE nibiru_outcome_loops SET status='TEACHER_REVIEW',teacher_reason=?,waiting=0,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='ACTIVE'`).bind(reason, loop.id).run();
  if (loop.flow === 'FEN') await promoteNextFen(env, loop.student_id);
  // a teacher's homework: its results go to that teacher's follow-up list and the due-date summary, not to a notice
  if (loop.origin === 'ASSIGNMENT') return 0;
  const recent = await one<any>(env.DB.prepare(`SELECT id FROM nibiru_outcome_loops WHERE student_id=? AND outcome_id=? AND id<>? AND notified_at IS NOT NULL AND datetime(notified_at)>=datetime('now',?)`).bind(loop.student_id, loop.outcome_id, loop.id, `-${NOTIFY_QUIET_DAYS} days`));
  if (recent) return 0;
  // claim the notification; a second request finds it claimed and sends nothing
  const claim = await env.DB.prepare(`UPDATE nibiru_outcome_loops SET notified_at=CURRENT_TIMESTAMP WHERE id=? AND notified_at IS NULL`).bind(loop.id).run();
  if (!Number(claim.meta?.changes || 0)) return 0;
  const info = await one<any>(env.DB.prepare(`SELECT st.first_name,st.last_name,o.code,o.title,o.subject_id,s.name subject_name FROM student_entities st
    JOIN outcomes o ON o.id=? LEFT JOIN subjects s ON s.id=o.subject_id WHERE st.id=?`).bind(loop.outcome_id, loop.student_id));
  const to = await recipients(env, loop, info?.subject_id ?? null);
  const name = [info?.first_name, info?.last_name].filter(Boolean).join(' ').toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, (c: string) => c.toLocaleUpperCase('tr-TR'));
  const note = loop.flow === 'FEN' ? await fenNote(env, loop.id) : '';
  const body = `${name} · ${info?.subject_name || 'Ders'} · ${[info?.code, info?.title].filter(Boolean).join(' ')}: ${REASON_TEXT[reason] || 'öğretmen desteği gerekiyor'}.${note ? ` ${note}.` : ''}`;
  const statements = to.map((uid) => env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id)
    SELECT ?,?,?,'NIBIRU_OUTCOME_SUPPORT',?,?,?,'nibiru_outcome_loop',? WHERE NOT EXISTS(SELECT 1 FROM notifications WHERE recipient_user_id=? AND entity_type='nibiru_outcome_loop' AND entity_id=?)`)
    .bind(uuid('not'), uid, loop.institution_id, 'Kazanım desteği gerekiyor', body, '/kazanim-destek', loop.id, uid, loop.id));
  statements.push(env.DB.prepare(`UPDATE nibiru_outcome_loops SET notified_count=? WHERE id=?`).bind(to.length, loop.id));
  await env.DB.batch(statements);
  await audit(env.DB, null, loop.institution_id, 'NIBIRU_LOOP_TEACHER_NOTIFIED', 'nibiru_outcome_loop', loop.id, { outcomeId: loop.outcome_id, reason, recipients: to.length, ...detail });
  return to.length;
}

async function finishPassed(env: Env, loop: Loop) {
  const changed = await env.DB.prepare(`UPDATE nibiru_outcome_loops SET status='PASSED',updated_at=CURRENT_TIMESTAMP,closed_at=CURRENT_TIMESTAMP WHERE id=? AND status='ACTIVE'`).bind(loop.id).run();
  if (!Number(changed.meta?.changes || 0)) return;
  if (loop.flow === 'FEN') await promoteNextFen(env, loop.student_id);
  const target = await outcomeQuestionTarget(env, loop.institution_id);
  const evidence = (await unifiedOutcomeEvidence(env, loop.student_id, { learnerView: true, target })).find((o) => o.outcomeId === loop.outcome_id);
  if (evidence?.status === 'LEARNED') await env.DB.prepare(`UPDATE nibiru_outcome_loops SET badge_at=CURRENT_TIMESTAMP WHERE id=? AND badge_at IS NULL`).bind(loop.id).run();
}

/** The Öğrenme Evreni game for this loop, when the outcome has approved activity content: a final first, else the first
 * non-question activity. Null means the question round is used. */
async function engineGameFor(env: Env, user: AuthUser, loop: Loop) {
  if (!(await featureEnabledFor(env, user, 'LEARNING_UNIVERSE'))) return null;
  const ctx = await studentContext(env, user);
  if (!ctx) return null;
  const games = (await gameAvailability(env, ctx, loop.outcome_id))(loop.outcome_id);
  return games.find((g) => g.kind === 'FINAL') || games.find((g) => g.contentKind !== 'QUESTION' && g.contentKind !== 'AUDIO_QUESTION') || null;
}

async function universeRound(env: Env, loop: Loop) {
  if (!loop.lu_session_id) return null;
  const s = await one<any>(env.DB.prepare(`SELECT s.id,s.status,s.item_count,s.correct_count,s.xp_awarded,t.title FROM lu_sessions s JOIN lu_game_templates t ON t.code=s.template_code WHERE s.id=? AND s.student_id=?`).bind(loop.lu_session_id, loop.student_id));
  if (!s) return null;
  const total = Number(s.item_count || 0), correct = Number(s.correct_count || 0);
  const done = s.status === 'SUBMITTED', passed = done && evaluateMiniTest(correct, total, GAME_PASS).passed;
  return { id: s.id as string, status: done ? (passed ? 'PASSED' : 'FAILED') : 'READY', questionCount: total, correct: done ? correct : null, scorePercent: done && total ? Math.round((correct / total) * 1000) / 10 : null, xp: done ? Number(s.xp_awarded || 0) : null, universe: { sessionId: s.id as string, title: s.title as string } };
}

/** Reads the loop and settles any step whose result is already recorded (a submitted mini test or game). */
export async function outcomeLoopState(env: Env, user: AuthUser, loopId: string) {
  let loop = await ownLoop(env, user, loopId);
  if (!loop) return { ok: false, reason: 'LOOP_NOT_FOUND' } as const;
  if (loop.flow === 'FEN') return fenState(env, user, loopId);
  // before the video is watched and the mini test starts: a video found since (or a removed one) is swapped in
  if (loop.status === 'ACTIVE' && !loop.video_done_at && !loop.mini_test_id && (!loop.video_ref || !(await videoDetail(env, loop)))) {
    const v = await approvedVideo(env, loop.outcome_id, loop.source_type === 'EXAM_QUESTION' ? loop.source_ref : null, loop.institution_id);
    if ((v?.id ?? null) !== (loop.video_ref ?? null)) {
      await env.DB.prepare(`UPDATE nibiru_outcome_loops SET video_kind=?,video_ref=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND video_done_at IS NULL AND mini_test_id IS NULL`).bind(v?.kind ?? null, v?.id ?? null, loop.id).run();
      loop = (await ownLoop(env, user, loopId))!;
    }
  }
  if (loop.status === 'ACTIVE') {
    const test = loop.mini_test_id ? await one<any>(env.DB.prepare(`SELECT status FROM coach_mini_tests WHERE id=? AND student_id=?`).bind(loop.mini_test_id, loop.student_id)) : null;
    const round = loop.lu_session_id ? await universeRound(env, loop) : loop.game_round_id ? await one<any>(env.DB.prepare(`SELECT status FROM nibiru_game_rounds WHERE id=? AND loop_id=?`).bind(loop.game_round_id, loop.id)) : null;
    if (test?.status === 'PASSED' || round?.status === 'PASSED') await finishPassed(env, loop);
    else if (round?.status === 'FAILED') await toTeacher(env, loop, 'GAME_NOT_ENOUGH');
    loop = (await ownLoop(env, user, loopId))!;
  }
  const [outcome, test, round, video] = await Promise.all([
    one<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,s.name subject_name FROM outcomes o LEFT JOIN subjects s ON s.id=o.subject_id WHERE o.id=?`).bind(loop.outcome_id)),
    loop.mini_test_id ? one<any>(env.DB.prepare(`SELECT id,status,question_count,correct_count,score_percent FROM coach_mini_tests WHERE id=?`).bind(loop.mini_test_id)) : null,
    loop.lu_session_id ? universeRound(env, loop) : loop.game_round_id ? one<any>(env.DB.prepare(`SELECT id,status,question_count,correct_count,score_percent,xp_earned FROM nibiru_game_rounds WHERE id=?`).bind(loop.game_round_id)) : null,
    videoDetail(env, loop),
  ]);
  let step: 'VIDEO' | 'MINI_TEST' | 'GAME' | 'PASSED' | 'TEACHER_REVIEW' | 'CLOSED';
  if (loop.status === 'PASSED') step = 'PASSED';
  else if (loop.status === 'TEACHER_REVIEW') step = 'TEACHER_REVIEW';
  else if (loop.status === 'CLOSED') step = 'CLOSED';
  else if (video && !loop.video_done_at) step = 'VIDEO';
  else if (!test || test.status === 'READY') step = 'MINI_TEST';
  else step = 'GAME';
  let badgeNeed: number | null = null;
  if (loop.status === 'PASSED' && !loop.badge_at) {
    const target = await outcomeQuestionTarget(env, loop.institution_id);
    const ev = (await unifiedOutcomeEvidence(env, loop.student_id, { learnerView: true, target })).find((o) => o.outcomeId === loop!.outcome_id);
    if (ev?.status === 'LEARNED') {
      await env.DB.prepare(`UPDATE nibiru_outcome_loops SET badge_at=CURRENT_TIMESTAMP WHERE id=? AND badge_at IS NULL`).bind(loop.id).run();
      loop = (await ownLoop(env, user, loopId))!;
    } else badgeNeed = questionsToLearned(Number(ev?.recent.uniqueQuestions || 0), Number(ev?.recent.correct || 0));
  }
  return {
    ok: true, step,
    loop: { id: loop.id, status: loop.status, source: loop.source_type, createdAt: loop.created_at, videoDoneAt: loop.video_done_at, teacherReason: loop.teacher_reason, teacherNotified: Number(loop.notified_count || 0), notifiedAt: loop.notified_at, badgeAt: loop.badge_at, badgeNeed },
    outcome: outcome ? { id: outcome.id, code: outcome.code, title: outcome.title, subjectName: outcome.subject_name } : null,
    video: video ? { ...video, provider: /youtu\.?be/i.test(video.url) ? 'YOUTUBE' : 'OTHER' } : null,
    videoMissing: !loop.video_ref || !video,
    miniTest: test ? { id: test.id, status: test.status, questionCount: test.question_count, correct: test.correct_count, scorePercent: test.score_percent } : null,
    game: round ? ('universe' in round ? round : { id: round.id, status: round.status, questionCount: round.question_count, correct: round.correct_count, scorePercent: round.score_percent, xp: round.xp_earned }) : null,
    gameKind: step === 'GAME' && !round ? ((await engineGameFor(env, user, loop)) ? 'UNIVERSE' : 'QUICK') : round && 'universe' in round ? 'UNIVERSE' : round ? 'QUICK' : null,
  } as const;
}

export async function listOutcomeLoops(env: Env, user: AuthUser) {
  if (user.role !== 'STUDENT' || !user.student_id) return [];
  return all<any>(env.DB.prepare(`SELECT l.id,l.status,l.flow,l.outcome_id,l.badge_at,l.created_at,l.updated_at,o.code,o.title,s.name subject_name
    FROM nibiru_outcome_loops l JOIN outcomes o ON o.id=l.outcome_id LEFT JOIN subjects s ON s.id=o.subject_id
    WHERE l.student_id=? AND l.institution_id=? ORDER BY CASE l.status WHEN 'ACTIVE' THEN 0 ELSE 1 END,l.updated_at DESC LIMIT 30`).bind(user.student_id, user.institution_id));
}

export async function markLoopVideoWatched(env: Env, user: AuthUser, loopId: string) {
  const loop = await ownLoop(env, user, loopId);
  if (!loop) return { ok: false, reason: 'LOOP_NOT_FOUND' } as const;
  await env.DB.prepare(`UPDATE nibiru_outcome_loops SET video_done_at=COALESCE(video_done_at,CURRENT_TIMESTAMP),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='ACTIVE'`).bind(loop.id).run();
  return { ok: true } as const;
}

export async function startLoopMiniTest(env: Env, user: AuthUser, loopId: string) {
  const loop = await ownLoop(env, user, loopId);
  if (!loop) return { ok: false, reason: 'LOOP_NOT_FOUND' } as const;
  if (loop.status !== 'ACTIVE') return { ok: false, reason: 'LOOP_CLOSED' } as const;
  if (loop.video_ref && !loop.video_done_at && await videoDetail(env, loop)) return { ok: false, reason: 'VIDEO_FIRST' } as const;
  if (loop.flow === 'FEN') { if (Number(loop.waiting)) return { ok: false, reason: 'LOOP_WAITING' } as const; const gate = await fenTestGate(env, user, loop); if (gate) return { ok: false, reason: gate } as const; }
  if (loop.mini_test_id) {
    const t = await one<any>(env.DB.prepare(`SELECT id,status FROM coach_mini_tests WHERE id=?`).bind(loop.mini_test_id));
    if (t) return { ok: true, testId: t.id as string, status: t.status as string } as const;
  }
  let result: any = await startOutcomeMiniTest(env, user, loop.outcome_id, 'NEW');
  if (!result.ok && result.reason === 'SUPPORT_REQUIRED') {
    // an earlier failed test asks for a support step first; this loop's video/review step is that step
    const pending = (result.followups || []).find((f: any) => f.status !== 'DONE' && f.action_type !== 'PRACTICE') || (result.followups || []).find((f: any) => f.status !== 'DONE');
    if (pending) { await completeCoachFollowup(env, user, pending.id); result = await startOutcomeMiniTest(env, user, loop.outcome_id, 'NEW'); }
  }
  if (!result.ok) {
    if (['NEW_QUESTIONS_REQUIRED', 'INSUFFICIENT_VERIFIED_QUESTIONS'].includes(result.reason)) {
      const told = await toTeacher(env, loop, 'NOT_ENOUGH_QUESTIONS', { available: result.availableQuestionCount ?? 0 });
      return { ok: false, reason: 'NOT_ENOUGH_QUESTIONS', available: Number(result.availableQuestionCount || 0), teacherNotified: told } as const;
    }
    return { ok: false, reason: String(result.reason || 'MINI_TEST_FAILED') } as const;
  }
  await env.DB.prepare(`UPDATE nibiru_outcome_loops SET mini_test_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND mini_test_id IS NULL`).bind(result.testId, loop.id).run();
  return { ok: true, testId: result.testId as string, status: 'READY' } as const;
}

function publicQuestion(q: any) {
  return { id: q.id, stem_text: q.stem_text, options: parse(q.options_json, []), content_mode: q.content_mode, option_count: q.option_count, assets: (q.assets || []).filter((a: any) => a.placement !== 'SOLUTION'), contentBlocks: (q.contentBlocks || []).filter((b: any) => b.placement !== 'SOLUTION') };
}

export async function startLoopGame(env: Env, user: AuthUser, loopId: string) {
  const loop = await ownLoop(env, user, loopId);
  if (!loop) return { ok: false, reason: 'LOOP_NOT_FOUND' } as const;
  if (loop.flow === 'FEN') return fenStartGame(env, user, loop);
  if (loop.game_round_id || loop.lu_session_id) return loopGame(env, user, loopId);
  if (loop.status !== 'ACTIVE') return { ok: false, reason: 'LOOP_CLOSED' } as const;
  const test = loop.mini_test_id ? await one<any>(env.DB.prepare(`SELECT id,status FROM coach_mini_tests WHERE id=?`).bind(loop.mini_test_id)) : null;
  if (test?.status !== 'FAILED') return { ok: false, reason: 'MINI_TEST_FIRST' } as const;
  const engine = await engineGameFor(env, user, loop);
  if (engine) {
    const started = await startUniverseSession(env, user, { outcomeId: loop.outcome_id, templateCode: engine.code, clientKey: `loop-${loop.id}` });
    if (started.ok) {
      await env.DB.prepare(`UPDATE nibiru_outcome_loops SET lu_session_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND lu_session_id IS NULL AND game_round_id IS NULL`).bind(started.sessionId, loop.id).run();
      return loopGame(env, user, loopId);
    }
    // the activities were already played elsewhere: fall back to the question round below
  }
  const used = new Set((await all<any>(env.DB.prepare(`SELECT question_id FROM coach_mini_test_questions WHERE test_id=?`).bind(test.id))).map((r) => r.question_id));
  const pool: any[] = [];
  for (const mode of ['NEW', 'REPEAT'] as const) for (const q of await eligibleCoachMiniTestQuestions(env, user, loop.outcome_id, mode)) if (!used.has(q.id) && !pool.some((p) => p.id === q.id)) pool.push(q);
  if (pool.length < GAME_QUESTIONS) {
    const told = await toTeacher(env, loop, 'NO_GAME_QUESTIONS', { available: pool.length });
    return { ok: false, reason: 'NO_GAME_QUESTIONS', available: pool.length, teacherNotified: told } as const;
  }
  const chosen = await hydrateQuestionMedia(env, pool.slice(0, GAME_QUESTIONS));
  const id = uuid('ngr');
  const st: D1PreparedStatement[] = [env.DB.prepare(`INSERT INTO nibiru_game_rounds(id,loop_id,student_id,outcome_id,question_count) VALUES(?,?,?,?,?)`).bind(id, loop.id, loop.student_id, loop.outcome_id, chosen.length)];
  chosen.forEach((q: any, i: number) => st.push(env.DB.prepare(`INSERT INTO nibiru_game_questions(round_id,question_id,sort_order,snapshot_json) VALUES(?,?,?,?)`).bind(id, q.id, i + 1, JSON.stringify(q))));
  // the game's questions count as seen, so a later mini test still measures with new questions
  chosen.forEach((q: any) => st.push(env.DB.prepare(`INSERT OR IGNORE INTO coach_question_exposures(student_id,question_id) VALUES(?,?)`).bind(loop.student_id, q.id)));
  st.push(env.DB.prepare(`UPDATE nibiru_outcome_loops SET game_round_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND game_round_id IS NULL`).bind(id, loop.id));
  try { await env.DB.batch(st); } catch (e) { if (!/UNIQUE/.test(String(e))) throw e; }
  return loopGame(env, user, loopId);
}

export async function loopGame(env: Env, user: AuthUser, loopId: string) {
  const loop = await ownLoop(env, user, loopId);
  if (loop?.lu_session_id) { const u = await universeRound(env, loop); if (u) return { ok: true, round: u, universe: u.universe, questions: [] } as const; }
  if (!loop?.game_round_id) return { ok: false, reason: 'GAME_NOT_FOUND' } as const;
  const round = await one<any>(env.DB.prepare(`SELECT * FROM nibiru_game_rounds WHERE id=? AND loop_id=?`).bind(loop.game_round_id, loop.id));
  if (!round) return { ok: false, reason: 'GAME_NOT_FOUND' } as const;
  const rows = await all<any>(env.DB.prepare(`SELECT question_id,sort_order,snapshot_json,student_answer,correct FROM nibiru_game_questions WHERE round_id=? ORDER BY sort_order`).bind(round.id));
  const done = round.status !== 'READY';
  return { ok: true, round: { id: round.id, status: round.status, questionCount: round.question_count, correct: round.correct_count, scorePercent: round.score_percent, xp: round.xp_earned },
    questions: rows.map((r) => { const q = parse<any>(r.snapshot_json, {}); return { ...publicQuestion(q), ...(done ? { student_answer: r.student_answer, correct: r.correct, correct_answer: q.correct_answer, solution_text: q.solution_text } : {}) }; }) } as const;
}

/** How many more different questions, all answered right, the karne needs before it counts the outcome as learned. */
export function questionsToLearned(recentUnique: number, recentCorrect: number) {
  const { minQuestions, minRate } = LEARNED_RULE;
  let n = Math.max(0, minQuestions - recentUnique);
  while ((recentCorrect + n) < minRate * (recentUnique + n) - 1e-9) n++;
  return Math.max(1, n);
}

/** XP for the game: a reward for playing, kept apart from accuracy (never read by the karne). */
export function gameXp(correct: number, total: number) { return 10 + Math.round((total ? correct / total : 0) * 20); }

export async function submitLoopGame(env: Env, user: AuthUser, loopId: string, body: { answers?: unknown; durationSeconds?: unknown }) {
  const loop = await ownLoop(env, user, loopId);
  if (!loop?.game_round_id) return { ok: false, reason: 'GAME_NOT_FOUND' } as const;
  const round = await one<any>(env.DB.prepare(`SELECT * FROM nibiru_game_rounds WHERE id=? AND loop_id=?`).bind(loop.game_round_id, loop.id));
  if (!round) return { ok: false, reason: 'GAME_NOT_FOUND' } as const;
  if (round.status === 'READY') {
    const rows = await all<any>(env.DB.prepare(`SELECT question_id,snapshot_json FROM nibiru_game_questions WHERE round_id=? ORDER BY sort_order`).bind(round.id));
    const answers = new Map((Array.isArray(body.answers) ? body.answers : []).map((a: any) => [String(a?.questionId), norm(a?.answer)]));
    // a question the timer ran out on is sent with an empty answer and counts as blank
    if (rows.some((r) => !answers.has(r.question_id))) return { ok: false, reason: 'ALL_QUESTIONS_REQUIRED' } as const;
    const graded = rows.map((r) => { const q = parse<any>(r.snapshot_json, {}); const a = answers.get(r.question_id) || ''; return { id: r.question_id, a, ok: !!a && a === norm(q.correct_answer) }; });
    const result = evaluateMiniTest(graded.filter((g) => g.ok).length, graded.length, GAME_PASS);
    const duration = Math.max(1, Math.min(3600, Math.round(Number(body.durationSeconds) || 1)));
    const st: D1PreparedStatement[] = graded.map((g) => env.DB.prepare(`UPDATE nibiru_game_questions SET student_answer=?,correct=?,answered_at=CURRENT_TIMESTAMP WHERE round_id=? AND question_id=? AND EXISTS(SELECT 1 FROM nibiru_game_rounds WHERE id=? AND status='READY')`).bind(g.a || null, g.a ? (g.ok ? 1 : 0) : null, round.id, g.id, round.id));
    st.push(env.DB.prepare(`UPDATE nibiru_game_rounds SET status=?,correct_count=?,score_percent=?,xp_earned=?,duration_seconds=?,submitted_at=CURRENT_TIMESTAMP WHERE id=? AND status='READY'`).bind(result.passed ? 'PASSED' : 'FAILED', result.correct, result.scorePercent, gameXp(result.correct, result.total), duration, round.id));
    await env.DB.batch(st);
    await audit(env.DB, user.id, loop.institution_id, 'NIBIRU_LOOP_GAME_SUBMITTED', 'nibiru_game_round', round.id, { outcomeId: loop.outcome_id, correct: result.correct, total: result.total, passed: result.passed });
  }
  return outcomeLoopState(env, user, loopId);
}

// ── Nibiru fen döngüsü: Videolu Hikâye → Öğrenme Evreni mini oyunu → 5 soruluk mini test ──────────────────────────

async function approvedStory(env: Env, storyId: string | null) {
  if (!storyId) return null;
  return one<any>(env.DB.prepare(`SELECT id,title,graph_json FROM video_stories WHERE id=? AND status='APPROVED'`).bind(storyId));
}

function storyCard(s: any) {
  const g = parse<any>(s.graph_json, { scenes: {} });
  const seconds = Object.values(g.scenes || {}).reduce((n: number, x: any) => n + Number(x?.duration || 0), 0);
  return { id: s.id as string, title: s.title as string, poster: g.scenes?.[g.start]?.poster || null, minutes: Math.max(1, Math.round(seconds / 60)) };
}

/** A recent viewing good enough to skip the story: finished in the last STORY_SKIP_DAYS, first tries ≥ STORY_SKIP_RATE. */
async function storySkipRun(env: Env, loop: Loop) {
  if (!loop.story_id) return null;
  const runs = await all<any>(env.DB.prepare(`SELECT id,answers_json,path_json FROM video_story_runs WHERE student_id=? AND story_id=? AND status='FINISHED'
    AND datetime(finished_at)>=datetime('now',?) ORDER BY finished_at DESC,id LIMIT 5`).bind(loop.student_id, loop.story_id, `-${STORY_SKIP_DAYS} days`));
  return runs.find((r) => { const rate = storyFirstTryRate(parse(r.answers_json, {})); return rate !== null && rate >= STORY_SKIP_RATE; }) || null;
}

/** Records a played game round (best score; done when passed or out of tries) and settles a submitted mini test. */
async function fenSettle(env: Env, loop: Loop) {
  if (loop.status !== 'ACTIVE') return;
  if (loop.lu_session_id) {
    const r = await universeRound(env, loop);
    if (r && r.status !== 'READY') {
      const done = r.status === 'PASSED' || Number(loop.game_attempts || 0) >= FEN_GAME_TRIES;
      await env.DB.prepare(`UPDATE nibiru_outcome_loops SET game_best_percent=MAX(COALESCE(game_best_percent,-1),?),game_done_at=CASE WHEN ?=1 THEN COALESCE(game_done_at,CURRENT_TIMESTAMP) ELSE game_done_at END,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
        .bind(Number(r.scorePercent || 0), done ? 1 : 0, loop.id).run();
    }
  }
  if (loop.mini_test_id) {
    const t = await one<any>(env.DB.prepare(`SELECT status FROM coach_mini_tests WHERE id=? AND student_id=?`).bind(loop.mini_test_id, loop.student_id));
    if (t?.status === 'PASSED') await finishPassed(env, loop);
    // the test is the measurement: failed → straight to the teacher (owner, 2 Dec 2026: "doğrudan öğretmen")
    else if (t?.status === 'FAILED') await toTeacher(env, loop, 'TEST_NOT_ENOUGH');
  }
}

async function fenState(env: Env, user: AuthUser, loopId: string) {
  let loop = (await ownLoop(env, user, loopId))!;
  if (loop.status === 'ACTIVE' && Number(loop.waiting)) {
    // in line: it runs when nothing else does; otherwise the student is pointed to the running one
    await promoteNextFen(env, loop.student_id);
    loop = (await ownLoop(env, user, loopId))!;
    if (Number(loop.waiting)) {
      const run = await one<any>(env.DB.prepare(`SELECT l.id,o.code,o.title FROM nibiru_outcome_loops l JOIN outcomes o ON o.id=l.outcome_id WHERE l.student_id=? AND l.flow='FEN' AND l.status='ACTIVE' AND l.waiting=0 LIMIT 1`).bind(loop.student_id));
      const outcome = await one<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,s.name subject_name FROM outcomes o LEFT JOIN subjects s ON s.id=o.subject_id WHERE o.id=?`).bind(loop.outcome_id));
      return { ok: true, flow: 'FEN', step: 'WAITING', loop: { id: loop.id, status: loop.status, teacherNotified: 0, misconceptions: [], gameTriesLeft: FEN_GAME_TRIES, gameBestPercent: null },
        outcome: outcome ? { id: outcome.id, code: outcome.code, title: outcome.title, subjectName: outcome.subject_name } : null,
        running: run ? { id: run.id as string, code: run.code as string, title: run.title as string } : null,
        story: null, storyMissing: true, video: null, videoMissing: true, miniTest: null, game: null, gameKind: null, gameMissing: true } as const;
    }
  }
  if (loop.status === 'ACTIVE' && !loop.started_at) await env.DB.prepare(`UPDATE nibiru_outcome_loops SET started_at=COALESCE(started_at,CURRENT_TIMESTAMP) WHERE id=?`).bind(loop.id).run();
  if (loop.status === 'ACTIVE') {
    // before the story is done: a story approved since (or one withdrawn) is swapped in
    if (!loop.story_done_at && !(await approvedStory(env, loop.story_id))) {
      const enr = await enrollment(env, user);
      const found = enr ? await storyForOutcome(env, user, loop.outcome_id, enr) : null;
      if ((found?.id ?? null) !== (loop.story_id ?? null)) await env.DB.prepare(`UPDATE nibiru_outcome_loops SET story_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND story_done_at IS NULL`).bind(found?.id ?? null, loop.id).run();
    }
    loop = (await ownLoop(env, user, loopId))!;
    await fenSettle(env, loop);
    loop = (await ownLoop(env, user, loopId))!;
  }
  const story = await approvedStory(env, loop.story_id);
  const gameOpen = loop.status === 'ACTIVE' && !loop.game_done_at && !loop.mini_test_id && (!story || !!loop.story_done_at);
  const gameAvailable = !!loop.lu_session_id || (gameOpen && !!(await engineGameFor(env, user, loop)));
  const step = fenStep({ status: loop.status, storyReady: !!story, storyDone: !!loop.story_done_at, gameDone: !!loop.game_done_at || !!loop.mini_test_id, gameAvailable });
  const [outcome, test, round] = await Promise.all([
    one<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,s.name subject_name FROM outcomes o LEFT JOIN subjects s ON s.id=o.subject_id WHERE o.id=?`).bind(loop.outcome_id)),
    loop.mini_test_id ? one<any>(env.DB.prepare(`SELECT id,status,question_count,correct_count,score_percent FROM coach_mini_tests WHERE id=?`).bind(loop.mini_test_id)) : null,
    loop.lu_session_id ? universeRound(env, loop) : null,
  ]);
  let badgeNeed: number | null = null;
  if (loop.status === 'PASSED' && !loop.badge_at) {
    const target = await outcomeQuestionTarget(env, loop.institution_id);
    const ev = (await unifiedOutcomeEvidence(env, loop.student_id, { learnerView: true, target })).find((o) => o.outcomeId === loop.outcome_id);
    if (ev?.status === 'LEARNED') {
      await env.DB.prepare(`UPDATE nibiru_outcome_loops SET badge_at=CURRENT_TIMESTAMP WHERE id=? AND badge_at IS NULL`).bind(loop.id).run();
      loop = (await ownLoop(env, user, loopId))!;
    } else badgeNeed = questionsToLearned(Number(ev?.recent.uniqueQuestions || 0), Number(ev?.recent.correct || 0));
  }
  const attempts = Number(loop.game_attempts || 0);
  return {
    ok: true, flow: 'FEN', step,
    loop: { id: loop.id, status: loop.status, source: loop.source_type, createdAt: loop.created_at, teacherReason: loop.teacher_reason, teacherNotified: Number(loop.notified_count || 0), notifiedAt: loop.notified_at, badgeAt: loop.badge_at, badgeNeed,
      storyDoneAt: loop.story_done_at, misconceptions: parse<any[]>(loop.misconceptions_json, []).map((m) => ({ prompt: m.prompt, text: m.text })),
      gameAttempts: attempts, gameTriesLeft: Math.max(0, FEN_GAME_TRIES - attempts), gameBestPercent: loop.game_best_percent ?? null, gameDoneAt: loop.game_done_at },
    outcome: outcome ? { id: outcome.id, code: outcome.code, title: outcome.title, subjectName: outcome.subject_name } : null,
    story: story ? { ...storyCard(story), skippable: step === 'STORY' && !!(await storySkipRun(env, loop)) } : null,
    storyMissing: !story,
    video: null, videoMissing: true,
    miniTest: test ? { id: test.id, status: test.status, questionCount: test.question_count, correct: test.correct_count, scorePercent: test.score_percent } : null,
    game: round,
    gameKind: round || step === 'GAME' ? 'UNIVERSE' : null,
    gameMissing: !gameAvailable && attempts === 0,
  } as const;
}

/** The story step is done: a finished viewing of this loop's story (mode VIEWED), or a recent good one (mode SKIP). */
export async function markLoopStory(env: Env, user: AuthUser, loopId: string, mode: 'VIEWED' | 'SKIP', body: { runId?: unknown } = {}) {
  const loop = await ownLoop(env, user, loopId);
  if (!loop) return { ok: false, reason: 'LOOP_NOT_FOUND' } as const;
  if (loop.flow !== 'FEN') return { ok: false, reason: 'NOT_FEN_LOOP' } as const;
  if (loop.status !== 'ACTIVE') return { ok: false, reason: 'LOOP_CLOSED' } as const;
  if (Number(loop.waiting)) return { ok: false, reason: 'LOOP_WAITING' } as const;
  const story = await approvedStory(env, loop.story_id);
  if (!story) return { ok: false, reason: 'STORY_NOT_FOUND' } as const;
  if (loop.story_done_at) return { ok: true } as const;
  const run = mode === 'SKIP' ? await storySkipRun(env, loop)
    : typeof body.runId === 'string' ? await one<any>(env.DB.prepare(`SELECT id,path_json FROM video_story_runs WHERE id=? AND story_id=? AND student_id=? AND status='FINISHED'`).bind(body.runId, story.id, loop.student_id)) : null;
  if (!run) return { ok: false, reason: mode === 'SKIP' ? 'STORY_SKIP_NOT_ALLOWED' : 'STORY_NOT_FINISHED' } as const;
  const mis = storyMisconceptions(parse(story.graph_json, {}), parse(run.path_json, []));
  await env.DB.prepare(`UPDATE nibiru_outcome_loops SET story_run_id=?,story_done_at=CURRENT_TIMESTAMP,misconceptions_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND story_done_at IS NULL AND status='ACTIVE'`)
    .bind(run.id, JSON.stringify(mis), loop.id).run();
  await audit(env.DB, user.id, loop.institution_id, 'NIBIRU_LOOP_STORY_DONE', 'nibiru_outcome_loop', loop.id, { storyId: story.id, mode, misconceptions: mis.length });
  return { ok: true } as const;
}

/** The fen game: an Öğrenme Evreni game of the outcome; a second try when the first fell short. */
async function fenStartGame(env: Env, user: AuthUser, loop: Loop) {
  if (loop.status !== 'ACTIVE') return { ok: false, reason: 'LOOP_CLOSED' } as const;
  if (Number(loop.waiting)) return { ok: false, reason: 'LOOP_WAITING' } as const;
  if (!loop.story_done_at && await approvedStory(env, loop.story_id)) return { ok: false, reason: 'STORY_FIRST' } as const;
  await fenSettle(env, loop);
  const fresh = (await ownLoop(env, user, loop.id))!;
  if (fresh.status !== 'ACTIVE' || fresh.game_done_at || fresh.mini_test_id) return { ok: false, reason: 'GAME_DONE' } as const;
  if (fresh.lu_session_id) {
    const r = await universeRound(env, fresh);
    if (r?.status === 'READY') return loopGame(env, user, fresh.id);
  }
  const attempts = Number(fresh.game_attempts || 0);
  if (attempts >= FEN_GAME_TRIES) return { ok: false, reason: 'GAME_DONE' } as const;
  const engine = await engineGameFor(env, user, fresh);
  const started = engine ? await startUniverseSession(env, user, { outcomeId: fresh.outcome_id, templateCode: engine.code, clientKey: `loop-${fresh.id}-${attempts + 1}` }) : null;
  if (!started?.ok) {
    // no game to play (none approved, or all already played): the loop goes on to the test
    await env.DB.prepare(`UPDATE nibiru_outcome_loops SET game_done_at=COALESCE(game_done_at,CURRENT_TIMESTAMP),updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(fresh.id).run();
    return { ok: false, reason: 'NO_GAME' } as const;
  }
  await env.DB.prepare(`UPDATE nibiru_outcome_loops SET lu_session_id=?,game_attempts=game_attempts+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND game_attempts=?`).bind(started.sessionId, fresh.id, attempts).run();
  return loopGame(env, user, fresh.id);
}

/** After a played round: on to the mini test (a passed round or the last try moves on by itself). */
export async function finishLoopGame(env: Env, user: AuthUser, loopId: string) {
  const loop = await ownLoop(env, user, loopId);
  if (!loop) return { ok: false, reason: 'LOOP_NOT_FOUND' } as const;
  if (loop.flow !== 'FEN') return { ok: false, reason: 'NOT_FEN_LOOP' } as const;
  if (loop.status !== 'ACTIVE') return { ok: false, reason: 'LOOP_CLOSED' } as const;
  const r = loop.lu_session_id ? await universeRound(env, loop) : null;
  if (!r || r.status === 'READY') return { ok: false, reason: 'GAME_NOT_PLAYED' } as const;
  await fenSettle(env, loop);
  await env.DB.prepare(`UPDATE nibiru_outcome_loops SET game_done_at=COALESCE(game_done_at,CURRENT_TIMESTAMP),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='ACTIVE'`).bind(loop.id).run();
  return { ok: true } as const;
}

/** The fen order before the mini test: the story (when there is one), then the game (when there is one). */
async function fenTestGate(env: Env, user: AuthUser, loop: Loop) {
  if (loop.mini_test_id) return null;
  if (!loop.story_done_at && await approvedStory(env, loop.story_id)) return 'STORY_FIRST';
  await fenSettle(env, loop);
  const fresh = (await ownLoop(env, user, loop.id))!;
  if (fresh.game_done_at) return null;
  if (fresh.lu_session_id || await engineGameFor(env, user, fresh)) return 'GAME_FIRST';
  return null;
}

/**
 * Nibiru planım (owner, 2 Dec 2026): the student's studies in Öğrenme Evreni — the running ones first, then the
 * finished ones. Stories open from here (and from a teacher's homework), never from a free shelf.
 */
export async function nibiruPlan(env: Env, user: AuthUser) {
  if (user.role !== 'STUDENT' || !user.student_id) return null;
  await promoteNextFen(env, user.student_id);
  const rows = await all<any>(env.DB.prepare(`SELECT l.id,l.status,l.flow,l.waiting,l.origin,l.due_at,l.story_id,l.outcome_id,l.lu_session_id,l.story_done_at,l.game_done_at,l.mini_test_id,l.created_at,l.updated_at,l.closed_at,l.badge_at,
      o.code,o.title,s.name subject_name,v.title story_title,v.graph_json
    FROM nibiru_outcome_loops l JOIN outcomes o ON o.id=l.outcome_id LEFT JOIN subjects s ON s.id=o.subject_id
    LEFT JOIN video_stories v ON v.id=l.story_id AND v.status='APPROVED'
    WHERE l.student_id=? AND l.institution_id=? ORDER BY CASE l.status WHEN 'ACTIVE' THEN 0 ELSE 1 END,l.updated_at DESC,l.id LIMIT 40`).bind(user.student_id, user.institution_id));
  const view = (r: any) => {
    const step = r.status !== 'ACTIVE' ? r.status : Number(r.waiting) ? 'WAITING' : r.flow !== 'FEN' ? 'STUDY' : r.story_title && !r.story_done_at ? 'STORY' : !r.game_done_at && !r.mini_test_id ? 'GAME' : 'MINI_TEST';
    return { id: r.id as string, status: r.status as string, flow: r.flow as string, step, outcome: { code: r.code as string, title: r.title as string, subjectName: r.subject_name as string | null },
      story: r.story_title ? storyCard({ id: r.story_id, title: r.story_title, graph_json: r.graph_json }) : null, badge: !!r.badge_at, at: (r.closed_at || r.updated_at) as string,
      fromTeacher: r.origin === 'ASSIGNMENT' || r.origin === 'REQUEST', dueAt: (r.due_at || null) as string | null };
  };
  // in line: a few are shown (owner: "en fazla 3"), the rest only counted, so the student is not overwhelmed
  const line = rows.filter((r) => r.status === 'ACTIVE' && Number(r.waiting)).sort(queueOrder);
  // the running fen study's next step, by the same rule as the study page (is there a game to play?)
  for (const r of rows) if (r.status === 'ACTIVE' && !Number(r.waiting) && r.flow === 'FEN' && (!r.story_title || r.story_done_at) && !r.game_done_at && !r.mini_test_id && !r.lu_session_id && !(await engineGameFor(env, user, r))) r.game_done_at = 'NO_GAME';
  return { active: rows.filter((r) => r.status === 'ACTIVE' && !Number(r.waiting)).map(view), waiting: line.slice(0, 3).map(view), waitingMore: Math.max(0, line.length - 3),
    done: rows.filter((r) => r.status !== 'ACTIVE').slice(0, 10).map(view) };
}

/** Is there anything to study an outcome with: an approved story, an Evren game, or 5 approved questions for the test. */
export async function fenContent(env: Env, user: AuthUser, outcomeId: string, enr: { academic_year: string; grade_level: number }) {
  if (await storyForOutcome(env, user, outcomeId, enr)) return { any: true, story: true, game: false, questions: null as number | null };
  if (await featureEnabledFor(env, user, 'LEARNING_UNIVERSE')) {
    const ctx = await studentContext(env, user);
    if (ctx && (await gameAvailability(env, ctx, outcomeId))(outcomeId).some((g) => g.kind === 'FINAL' || (g.contentKind !== 'QUESTION' && g.contentKind !== 'AUDIO_QUESTION'))) return { any: true, story: false, game: true, questions: null };
  }
  const questions = (await eligibleCoachMiniTestQuestions(env, user, outcomeId, 'NEW')).length;
  return { any: questions >= GAME_QUESTIONS, story: false, game: false, questions };
}
