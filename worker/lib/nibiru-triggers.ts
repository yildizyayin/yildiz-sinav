import type { AuthUser, Env } from '../types';
import { all, audit, one, uuid } from './db';
import { isFenFlow } from './fen-flow';
import { ABSENT } from './missed-outcomes';
import { enrollment, fenContent, promoteNextFen, queueOrder, storyForOutcome, toTeacher, verifiedOutcome } from './nibiru-outcome-loop';
import { aggregateEvidence, evidenceRows, writtenRows, type Row } from './unified-outcome-evidence';

/**
 * Nibiru uyarısı (owner, 2 Dec 2026: "sistem ona başarısız olduğu konularda uyarı verecek"; decisions the same day).
 * For a 5–8 fen student Nibiru opens a study by itself when:
 *  - the last TRIGGER_DAYS of deneme, föy and yazılı show a struggle with an outcome — 1–2 questions: all wrong or
 *    blank; 3 or more: under 50% (each question counted once, its latest answer); or
 *  - the student missed (yoklamada yok) the lesson that taught it — without waiting for a failure.
 * Not when: the karne already counts it learned; it was not taught in the class yet (when the class keeps a ders
 * defteri); a study for it runs or waits; the evidence is not newer than the last study. A study passed in the last
 * REPEAT_DAYS and a new struggle → no new study, the teacher is told. Nothing to study with (no story, game or 5
 * approved questions) → no empty study; the class's teacher sees one line per outcome. One study runs at a time,
 * the rest wait. The student is never told where it came from (yazılı grades are not shown to students).
 */
export const TRIGGER_DAYS = 30;
export const REPEAT_DAYS = 14;
export const RECHECK_HOURS = 12;
export const REMIND_DAYS = 2;
export const NOT_STARTED_DAYS = 7;
const SOURCES = new Set(['EXAM', 'FOY', 'WRITTEN']);

/** 1–2 questions: all wrong or blank; 3 or more: under half right. */
export function isStruggling(questions: number, correct: number) {
  if (questions <= 0) return false;
  return questions <= 2 ? correct === 0 : correct / questions < 0.5;
}

const ts = (v: string | null | undefined) => { if (!v) return 0; const t = Date.parse(v.length <= 10 ? `${v}T00:00:00Z` : v.replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? '' : 'Z')); return Number.isFinite(t) ? t : 0; };

/** Per outcome: each question's latest deneme/föy/yazılı answer in the window (and after `after`), counted by source. */
export function struggleEvidence(rows: Row[], now: Date, after: Map<string, number> = new Map()) {
  const since = now.getTime() - TRIGGER_DAYS * 86400000;
  const latest = new Map<string, Map<string, { t: number; result: number | null; source: string }>>();
  for (const r of rows) {
    if (!SOURCES.has(r.source)) continue;
    const t = ts(r.at);
    if (t < since || t > now.getTime() + 86400000 || t <= (after.get(r.outcome_id) || 0)) continue;
    let m = latest.get(r.outcome_id); if (!m) latest.set(r.outcome_id, m = new Map());
    const prev = m.get(r.question_key); if (!prev || t >= prev.t) m.set(r.question_key, { t, result: r.result, source: r.source });
  }
  const out = new Map<string, { questions: number; correct: number; bySource: Record<string, { questions: number; correct: number }> }>();
  for (const [id, m] of latest) {
    const bySource: Record<string, { questions: number; correct: number }> = {};
    let correct = 0;
    for (const x of m.values()) { const b = bySource[x.source] ||= { questions: 0, correct: 0 }; b.questions++; if (x.result === 1) { b.correct++; correct++; } }
    out.set(id, { questions: m.size, correct, bySource });
  }
  return out;
}

async function studentUser(env: Env, studentId: string): Promise<AuthUser | null> {
  const u = await one<any>(env.DB.prepare(`SELECT id,institution_id,student_id,role,display_name FROM users WHERE student_id=? AND role='STUDENT' AND active=1 ORDER BY created_at LIMIT 1`).bind(studentId));
  return u ? ({ ...u } as AuthUser) : null;
}

type Candidate = { outcomeId: string; code: string; origin: 'NIBIRU' | 'MISSED_LESSON'; trigger: Record<string, unknown> };

/** Checks one student and opens the studies the rules call for. Returns how many were opened. */
export async function evaluateNibiruTriggers(env: Env, studentId: string, now = new Date()) {
  const done = async () => { await env.DB.prepare(`INSERT INTO nibiru_trigger_state(student_id,due_at,checked_at) VALUES(?,NULL,CURRENT_TIMESTAMP) ON CONFLICT(student_id) DO UPDATE SET due_at=NULL,checked_at=CURRENT_TIMESTAMP`).bind(studentId).run(); };
  const user = await studentUser(env, studentId);
  const enr = user ? await enrollment(env, user) : null;
  if (!user || !enr || !(Number(enr.grade_level) >= 5 && Number(enr.grade_level) <= 8)) { await done(); return 0; }

  // the last study of each outcome: evidence must be newer than it
  const loops = await all<any>(env.DB.prepare(`SELECT id,outcome_id,status,created_at,closed_at FROM nibiru_outcome_loops WHERE student_id=? ORDER BY created_at`).bind(studentId));
  const last = new Map<string, any>(); for (const l of loops) last.set(l.outcome_id, l);
  const after = new Map<string, number>([...last.entries()].map(([k, l]) => [k, ts(l.created_at)]));

  const learnerRows = await evidenceRows(env, studentId, true);
  const rows = [...learnerRows, ...await writtenRows(env, studentId)];
  const learned = aggregateEvidence(learnerRows, now);
  const struggles = struggleEvidence(rows, now, after);

  // outcomes taught in lessons the student missed (last TRIGGER_DAYS)
  const missed = await all<any>(env.DB.prepare(`SELECT x.outcome_id,max(s.attendance_date) d FROM attendance_period_records ar
    JOIN attendance_period_sessions s ON s.id=ar.session_id AND s.session_type='PERIOD' JOIN attendance_session_outcomes x ON x.session_id=s.id
    WHERE ar.student_id=? AND ar.attendance_status IN (${ABSENT.map(() => '?').join(',')}) AND s.attendance_date>=date(?,?) GROUP BY x.outcome_id`)
    .bind(studentId, ...ABSENT, now.toISOString().slice(0, 10), `-${TRIGGER_DAYS} days`));

  const ids = [...new Set([...[...struggles.entries()].filter(([, e]) => isStruggling(e.questions, e.correct)).map(([id]) => id), ...missed.map((m) => m.outcome_id as string)])];
  const candidates: Candidate[] = [];
  for (const id of ids) {
    const o = await verifiedOutcome(env, id, enr);
    if (!o || !isFenFlow(o)) continue;
    if (learned.get(id)?.status === 'LEARNED') continue;
    const e = struggles.get(id), m = missed.find((x) => x.outcome_id === id);
    const struggling = !!e && isStruggling(e.questions, e.correct);
    if (!struggling && !(m && ts(m.d) > (after.get(id) || 0))) continue;
    candidates.push({ outcomeId: id, code: o.code, origin: struggling ? 'NIBIRU' : 'MISSED_LESSON',
      trigger: struggling ? { questions: e!.questions, correct: e!.correct, bySource: e!.bySource } : { missedLesson: m!.d } });
  }
  candidates.sort((a, b) => queueOrder(a, b));

  let opened = 0;
  const openedIds: string[] = [];
  for (const c of candidates) {
    const prev = last.get(c.outcomeId);
    if (prev && ['ACTIVE', 'TEACHER_REVIEW'].includes(prev.status)) continue;          // running, waiting, or with the teacher
    // taught in the class? Only asked when the class keeps a ders defteri for the subject
    if (c.origin === 'NIBIRU' && enr.class_id) {
      const t = await one<any>(env.DB.prepare(`SELECT count(*) n,sum(x.outcome_id=?) hit FROM attendance_period_sessions s JOIN attendance_session_outcomes x ON x.session_id=s.id
        JOIN outcomes o ON o.id=x.outcome_id WHERE s.class_id=? AND o.subject_id=(SELECT subject_id FROM outcomes WHERE id=?)`).bind(c.outcomeId, enr.class_id, c.outcomeId));
      if (Number(t?.n || 0) > 0 && !Number(t?.hit || 0)) continue;
    }
    // passed lately and struggling again: the story will not help a second time — the teacher is told
    if (prev?.status === 'PASSED' && ts(prev.closed_at) >= now.getTime() - REPEAT_DAYS * 86400000) {
      const id = uuid('nol');
      await env.DB.prepare(`INSERT INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,status,teacher_reason,flow,origin,trigger_json)
        VALUES(?,?,?,?,?,'WEAK_OUTCOME','TEACHER_REVIEW','REPEAT_STRUGGLE','FEN',?,?)`).bind(id, studentId, enr.institution_id, enr.season_id, c.outcomeId, c.origin, JSON.stringify(c.trigger)).run();
      await toTeacher(env, { id, student_id: studentId, institution_id: enr.institution_id, season_id: enr.season_id, outcome_id: c.outcomeId, flow: 'FEN' }, 'REPEAT_STRUGGLE', { trigger: c.origin });
      continue;
    }
    const content = await fenContent(env, user, c.outcomeId, enr);
    if (!content.any) {
      await env.DB.prepare(`INSERT INTO nibiru_content_gaps(institution_id,season_id,class_id,outcome_id,student_id) VALUES(?,?,?,?,?)
        ON CONFLICT(outcome_id,student_id) DO UPDATE SET class_id=excluded.class_id,season_id=excluded.season_id,updated_at=CURRENT_TIMESTAMP`).bind(enr.institution_id, enr.season_id, enr.class_id ?? null, c.outcomeId, studentId).run();
      continue;
    }
    await env.DB.prepare(`DELETE FROM nibiru_content_gaps WHERE outcome_id=? AND student_id=?`).bind(c.outcomeId, studentId).run();
    const story = content.story ? await storyForOutcome(env, user, c.outcomeId, enr) : null;
    const id = uuid('nol');
    const res = await env.DB.prepare(`INSERT OR IGNORE INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,flow,story_id,origin,waiting,trigger_json)
      VALUES(?,?,?,?,?,'WEAK_OUTCOME','FEN',?,?,1,?)`).bind(id, studentId, enr.institution_id, enr.season_id, c.outcomeId, story?.id ?? null, c.origin, JSON.stringify(c.trigger)).run();
    if (!Number(res.meta?.changes || 0)) continue;
    opened++; openedIds.push(id);
    await audit(env.DB, null, enr.institution_id, 'NIBIRU_LOOP_TRIGGERED', 'nibiru_outcome_loop', id, { outcomeId: c.outcomeId, origin: c.origin });
  }
  if (opened) {
    const running = await promoteNextFen(env, studentId);
    // one message for the whole batch; it never says where the struggle was seen
    await env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,'NIBIRU_STUDY',?,?,?,'nibiru_outcome_loop',?)`)
      .bind(uuid('not'), user.id, enr.institution_id, 'Nibiru senin için çalışma hazırladı',
        opened === 1 ? 'Zorlandığın bir konu buldum. Kısa bir hikâye, bir mini oyun ve 5 soruyla birlikte çalışalım.' : `Zorlandığın ${opened} konu buldum. Teker teker, kısa bir hikâye, bir mini oyun ve 5 soruyla çalışalım.`,
        running ? `/kazanim-calismasi/${encodeURIComponent(running)}` : '/evren', running || openedIds[0]).run();
  }
  await done();
  return opened;
}

/** When the student opens Evren: checks them if they are due (new evidence), or not checked for RECHECK_HOURS. */
export async function maybeEvaluateNibiru(env: Env, user: AuthUser) {
  if (user.role !== 'STUDENT' || !user.student_id) return 0;
  const st = await one<any>(env.DB.prepare(`SELECT due_at,checked_at FROM nibiru_trigger_state WHERE student_id=?`).bind(user.student_id));
  const stale = !st?.checked_at || ts(st.checked_at) < Date.now() - RECHECK_HOURS * 3600000;
  if (!stale && !(st?.due_at && ts(st.due_at) <= Date.now())) return 0;
  try { return await evaluateNibiruTriggers(env, user.student_id); } catch (e) { console.error(JSON.stringify({ event: 'nibiru_trigger_failed', error: String(e) })); return 0; }
}

/**
 * Scheduled: students whose deneme results were published, föy submitted, yazılı finalised or lesson missed since the
 * last run become due; a few are checked each run (the rest wait for the next run or open Evren themselves).
 * Then the reminders: once, REMIND_DAYS after a Nibiru study began running and was not opened.
 */
export async function runNibiruTriggers(env: Env, limit = 20) {
  const wm = await one<any>(env.DB.prepare(`SELECT since FROM nibiru_trigger_watermark WHERE id=1`));
  const since = wm?.since || new Date(Date.now() - 86400000).toISOString().replace('T', ' ').slice(0, 19);
  const nowSql = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const changed = await all<any>(env.DB.prepare(`
    SELECT ep.student_id FROM exam_delivery_profiles d JOIN exam_participants ep ON ep.exam_id=d.exam_id
      WHERE d.result_freeze_status='PUBLISHED' AND d.published_at IS NOT NULL AND datetime(coalesce(d.result_publish_at,d.published_at))>datetime(?) AND datetime(coalesce(d.result_publish_at,d.published_at))<=datetime(?)
    UNION SELECT student_id FROM assessment_runs WHERE source_type='FOY' AND datetime(completed_at)>datetime(?)
    UNION SELECT student_id FROM written_grade_finalizations WHERE datetime(finalized_at)>datetime(?)
    UNION SELECT ar.student_id FROM attendance_period_records ar JOIN attendance_period_sessions s ON s.id=ar.session_id JOIN attendance_session_outcomes x ON x.session_id=s.id
      WHERE ar.attendance_status IN (${ABSENT.map(() => '?').join(',')}) AND datetime(coalesce(ar.recorded_at,s.updated_at))>datetime(?)
    LIMIT 2000`).bind(since, nowSql, since, since, ...ABSENT, since));
  const ids = changed.map((r) => r.student_id).filter(Boolean);
  for (let i = 0; i < ids.length; i += 50) {
    const part = ids.slice(i, i + 50);
    await env.DB.batch(part.map((sid) => env.DB.prepare(`INSERT INTO nibiru_trigger_state(student_id,due_at) VALUES(?,CURRENT_TIMESTAMP) ON CONFLICT(student_id) DO UPDATE SET due_at=COALESCE(due_at,CURRENT_TIMESTAMP)`).bind(sid)));
  }
  await env.DB.prepare(`INSERT INTO nibiru_trigger_watermark(id,since) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET since=excluded.since`).bind(nowSql).run();
  const due = await all<any>(env.DB.prepare(`SELECT student_id FROM nibiru_trigger_state WHERE due_at IS NOT NULL AND datetime(due_at)<=CURRENT_TIMESTAMP ORDER BY due_at LIMIT ?`).bind(limit));
  let opened = 0;
  for (const d of due) { try { opened += await evaluateNibiruTriggers(env, d.student_id); } catch (e) { console.error(JSON.stringify({ event: 'nibiru_trigger_failed', student: d.student_id, error: String(e) })); } }
  const reminded = await remindNibiruStudies(env);
  const { assignmentDigests } = await import('./nibiru-assignments');
  const digests = await assignmentDigests(env);
  return { changed: ids.length, checked: due.length, opened, reminded, digests };
}

/** Once, REMIND_DAYS after a Nibiru-opened study became the running one and the student has not opened it. */
export async function remindNibiruStudies(env: Env) {
  const rows = await all<any>(env.DB.prepare(`SELECT l.id,l.institution_id,u.id user_id FROM nibiru_outcome_loops l JOIN users u ON u.student_id=l.student_id AND u.role='STUDENT' AND u.active=1
    WHERE l.status='ACTIVE' AND l.waiting=0 AND l.origin IN ('NIBIRU','MISSED_LESSON') AND l.started_at IS NULL AND l.reminded_at IS NULL
      AND datetime(l.activated_at)<=datetime('now',?) LIMIT 200`).bind(`-${REMIND_DAYS} days`));
  for (const r of rows) {
    const claim = await env.DB.prepare(`UPDATE nibiru_outcome_loops SET reminded_at=CURRENT_TIMESTAMP WHERE id=? AND reminded_at IS NULL`).bind(r.id).run();
    if (!Number(claim.meta?.changes || 0)) continue;
    await env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,'NIBIRU_STUDY',?,?,?,'nibiru_outcome_loop',?)`)
      .bind(uuid('not'), r.user_id, r.institution_id, 'Nibiru seni bekliyor', 'Senin için hazırladığım çalışma duruyor. Kısa bir hikâyeyle başlayabiliriz.', `/kazanim-calismasi/${encodeURIComponent(r.id)}`, r.id).run();
  }
  return rows.length;
}
