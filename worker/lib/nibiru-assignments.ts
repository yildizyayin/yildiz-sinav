import type { AuthUser, Env } from '../types';
import { all, audit, json, one, uuid } from './db';
import { isFenFlow, isStudyFlow } from './fen-flow';
import { rebalanceFen } from './nibiru-outcome-loop';
import { forGradeSql, storyOutcomeFor } from './video-story-outcomes';

/**
 * Hikâyeli çalışma ödevi ve "Öğretmenimden iste" (owner, 2 Dec 2026: "yetersiz olduklarını düşünürse öğretmen ödev
 * diye verebilir"; the same day: tam çalışma, ödev öne geçer, sonuçlar ödevi verenin takip listesine, teslimde tek
 * özet, rehbere gitmez; öğrenci isteyebilir, öğretmen tek tıkla onaylar).
 *  - the class's fen teacher (or a manager) gives an approved story's full study to chosen students with a due date;
 *    the students who struggle with the outcome come pre-selected;
 *  - a student asks for a story study of their grade; the class's fen teacher approves or declines it;
 *  - per student the teacher sees: başlamadı / hikâyede / oyunda / testte / tamam / öğretmende / gecikti.
 */
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const MAX_PENDING_REQUESTS = 3;
const today = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);   // Istanbul date

async function studentEnrollment(env: Env, studentId: string) {
  return one<any>(env.DB.prepare(`SELECT e.institution_id,e.season_id,e.grade_level,e.class_id,s.academic_year FROM student_enrollments e
    JOIN institution_seasons s ON s.id=e.season_id AND s.institution_id=e.institution_id WHERE e.student_id=? AND e.status='ACTIVE' ORDER BY e.created_at DESC,e.id DESC LIMIT 1`).bind(studentId));
}

/** The outcome an approved story serves in this class's year and grade, when it is a fen-study outcome. */
async function storyOutcomeForClass(env: Env, storyId: string, cls: { grade_level: number; academic_year: string }) {
  const s = await one<any>(env.DB.prepare(`SELECT id,outcome_id,grade_level,title FROM video_stories WHERE id=? AND status='APPROVED'`).bind(storyId));
  if (!s) return null;
  const oid = await storyOutcomeFor(env, s, cls.academic_year, Number(cls.grade_level));
  if (!oid) return null;
  const o = await one<any>(env.DB.prepare(`SELECT o.id,o.code,o.title,o.grade_level,o.subject_id,sj.code subject_code FROM outcomes o LEFT JOIN subjects sj ON sj.id=o.subject_id WHERE o.id=?`).bind(oid));
  return o && isStudyFlow(o) ? { story: s, outcome: o } : null;
}

/** Classes the user may give this story to: their fen subject classes (managers: the institution's), of the story's grade. */
async function classesFor(env: Env, user: AuthUser, storyId: string) {
  const rows = user.role === 'INSTITUTION_MANAGER'
    ? await all<any>(env.DB.prepare(`SELECT c.id,c.name,c.grade_level,c.season_id,s.academic_year,c.institution_id FROM classes c JOIN institution_seasons s ON s.id=c.season_id WHERE c.institution_id=? AND s.status='ACTIVE'`).bind(user.institution_id))
    : await all<any>(env.DB.prepare(`SELECT DISTINCT c.id,c.name,c.grade_level,c.season_id,s.academic_year,c.institution_id,ta.subject_id FROM teacher_assignments ta JOIN classes c ON c.id=ta.class_id
        JOIN institution_seasons s ON s.id=c.season_id WHERE ta.user_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT' AND ta.institution_id=?`).bind(user.id, user.institution_id));
  const out: any[] = [];
  for (const c of rows) {
    const hit = await storyOutcomeForClass(env, storyId, c);
    if (!hit || (user.role !== 'INSTITUTION_MANAGER' && c.subject_id !== hit.outcome.subject_id)) continue;
    if (!out.some((x) => x.id === c.id)) out.push({ ...c, outcome: hit.outcome, story: hit.story });
  }
  return out;
}

/** Opens (or turns into homework) the student's fen study of the outcome; the line is rebalanced. */
async function openStudy(env: Env, p: { studentId: string; outcomeId: string; storyId: string; origin: 'ASSIGNMENT' | 'REQUEST'; assignmentId?: string | null; assignedBy: string; dueAt?: string | null }) {
  const enr = await studentEnrollment(env, p.studentId);
  if (!enr) return null;
  const running = await one<any>(env.DB.prepare(`SELECT id FROM nibiru_outcome_loops WHERE student_id=? AND outcome_id=? AND status='ACTIVE'`).bind(p.studentId, p.outcomeId));
  let id: string;
  if (running) {
    id = running.id;
    // already open (Nibiru's or the student's own): it becomes the homework, nothing starts over
    if (p.origin === 'ASSIGNMENT') await env.DB.prepare(`UPDATE nibiru_outcome_loops SET origin='ASSIGNMENT',assignment_id=?,assigned_by=?,due_at=?,story_id=COALESCE(story_id,?),flow='FEN',updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .bind(p.assignmentId ?? null, p.assignedBy, p.dueAt ?? null, p.storyId, id).run();
  } else {
    id = uuid('nol');
    await env.DB.prepare(`INSERT OR IGNORE INTO nibiru_outcome_loops(id,student_id,institution_id,season_id,outcome_id,source_type,flow,story_id,origin,waiting,assignment_id,assigned_by,due_at)
      VALUES(?,?,?,?,?,'WEAK_OUTCOME','FEN',?,?,1,?,?,?)`).bind(id, p.studentId, enr.institution_id, enr.season_id, p.outcomeId, p.storyId, p.origin, p.assignmentId ?? null, p.assignedBy, p.dueAt ?? null).run();
    const made = await one<any>(env.DB.prepare(`SELECT id FROM nibiru_outcome_loops WHERE student_id=? AND outcome_id=? AND status='ACTIVE'`).bind(p.studentId, p.outcomeId));
    if (!made) return null;
    id = made.id;
  }
  await rebalanceFen(env, p.studentId);
  return id;
}

async function notifyStudent(env: Env, studentId: string, institutionId: string, title: string, body: string, loopId: string) {
  const u = await one<any>(env.DB.prepare(`SELECT id FROM users WHERE student_id=? AND role='STUDENT' AND active=1 LIMIT 1`).bind(studentId));
  if (!u) return;
  await env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,'NIBIRU_STUDY',?,?,?,'nibiru_outcome_loop',?)`)
    .bind(uuid('not'), u.id, institutionId, title, body, `/kazanim-calismasi/${encodeURIComponent(loopId)}`, loopId).run();
}

/** A student's step in their study, for the teacher's list. */
function studentStep(l: any, due: string | null) {
  if (!l) return 'NONE';
  if (l.status === 'PASSED') return 'DONE';
  if (l.status === 'TEACHER_REVIEW') return 'TEACHER';
  if (l.status === 'CLOSED') return 'CLOSED';
  if (due && due < today()) return 'LATE';
  if (!l.started_at) return 'NOT_STARTED';
  if (l.story_id && !l.story_done_at) return 'STORY';
  if (!l.game_done_at && !l.mini_test_id) return 'GAME';
  return 'TEST';
}

async function assignmentList(env: Env, user: AuthUser) {
  const rows = await all<any>(env.DB.prepare(`SELECT a.*,c.name class_name,o.code outcome_code,o.title outcome_title,v.title story_title,u.display_name teacher
    FROM nibiru_story_assignments a JOIN classes c ON c.id=a.class_id JOIN outcomes o ON o.id=a.outcome_id JOIN video_stories v ON v.id=a.story_id LEFT JOIN users u ON u.id=a.assigned_by
    WHERE ${user.role === 'INSTITUTION_MANAGER' ? 'a.institution_id=?' : 'a.assigned_by=?'} ORDER BY a.created_at DESC LIMIT 60`).bind(user.role === 'INSTITUTION_MANAGER' ? user.institution_id : user.id));
  const out = [];
  for (const a of rows) {
    const loops = await all<any>(env.DB.prepare(`SELECT l.*,st.first_name,st.last_name,mt.correct_count,mt.question_count FROM nibiru_outcome_loops l JOIN student_entities st ON st.id=l.student_id
      LEFT JOIN coach_mini_tests mt ON mt.id=l.mini_test_id WHERE l.assignment_id=? ORDER BY st.first_name,st.last_name`).bind(a.id));
    const students = loops.map((l) => ({ loopId: l.id, name: `${l.first_name || ''} ${l.last_name || ''}`.trim(), step: studentStep(l, a.due_date),
      test: l.question_count ? { correct: l.correct_count, total: l.question_count } : null, gameBestPercent: l.game_best_percent ?? null,
      misconceptions: (() => { try { return (JSON.parse(l.misconceptions_json || '[]') as any[]).map((m) => m.text); } catch { return []; } })() }));
    const count = (k: string) => students.filter((s) => s.step === k).length;
    out.push({ id: a.id, className: a.class_name, outcome: { code: a.outcome_code, title: a.outcome_title }, story: a.story_title, dueDate: a.due_date, teacher: a.teacher, createdAt: a.created_at,
      summary: { students: students.length, done: count('DONE'), teacher: count('TEACHER'), late: count('LATE'), notStarted: count('NOT_STARTED') }, students });
  }
  return out;
}

/** Due-date summary for the teacher who gave it: once, the day after the due date. */
export async function assignmentDigests(env: Env) {
  const due = await all<any>(env.DB.prepare(`SELECT a.id,a.institution_id,a.assigned_by,a.due_date,c.name class_name,o.code FROM nibiru_story_assignments a JOIN classes c ON c.id=a.class_id JOIN outcomes o ON o.id=a.outcome_id
    WHERE a.digest_sent_at IS NULL AND a.due_date<? LIMIT 50`).bind(today()));
  for (const a of due) {
    const claim = await env.DB.prepare(`UPDATE nibiru_story_assignments SET digest_sent_at=CURRENT_TIMESTAMP WHERE id=? AND digest_sent_at IS NULL`).bind(a.id).run();
    if (!Number(claim.meta?.changes || 0)) continue;
    const c = await one<any>(env.DB.prepare(`SELECT count(*) n,sum(status='PASSED') done,sum(status='TEACHER_REVIEW') teacher,sum(status='ACTIVE' AND started_at IS NULL) none FROM nibiru_outcome_loops WHERE assignment_id=?`).bind(a.id));
    const n = Number(c?.n || 0), done = Number(c?.done || 0), teacher = Number(c?.teacher || 0), none = Number(c?.none || 0);
    await env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,'NIBIRU_ASSIGNMENT_SUMMARY',?,?,?,'nibiru_story_assignment',?)`)
      .bind(uuid('not'), a.assigned_by, a.institution_id, `${a.class_name} · ${a.code} hikâyeli çalışma`,
        `${n} öğrenciden ${done} tamamladı, ${teacher} öğrenci testi geçemedi (sizinle çalışacak), ${n - done - teacher} öğrenci bitirmedi${none ? ` (${none} hiç başlamadı)` : ''}.`,
        `/video-hikayeler?odev=${encodeURIComponent(a.id)}`, a.id).run();
  }
  return due.length;
}

/** Fen stories a student may ask for: approved, serving their grade this year, not already theirs. */
async function requestableStories(env: Env, studentId: string) {
  const e = await studentEnrollment(env, studentId);
  if (!e) return [];
  const rows = await all<any>(env.DB.prepare(`SELECT v.id,v.outcome_id,v.grade_level,v.title FROM video_stories v WHERE v.status='APPROVED' AND ${forGradeSql} ORDER BY v.title`)
    .bind(e.academic_year, e.grade_level, e.academic_year, e.grade_level, e.grade_level));
  const out = [];
  for (const r of rows) {
    const hit = await storyOutcomeForClass(env, r.id, e);
    if (!hit) continue;
    const held = await one<any>(env.DB.prepare(`SELECT 1 x FROM nibiru_outcome_loops WHERE student_id=? AND outcome_id=? AND (status='ACTIVE' OR story_done_at IS NOT NULL) LIMIT 1`).bind(studentId, hit.outcome.id));
    if (held) continue;
    const pending = await one<any>(env.DB.prepare(`SELECT id FROM nibiru_story_requests WHERE student_id=? AND story_id=? AND status='PENDING'`).bind(studentId, r.id));
    out.push({ storyId: r.id, title: r.title, outcome: { code: hit.outcome.code, title: hit.outcome.title }, pending: !!pending });
  }
  return out;
}

export async function handleNibiruAssignments(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/nibiru/assignments') && !url.pathname.startsWith('/api/nibiru/requests')) return null;
  const { getAuthUser } = await import('./auth');
  const user = await getAuthUser(env, request);
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Oturum açmanız gerekiyor.');
  if (request.method === 'POST' && request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği ANUNEX üzerinden başlatın.');
  const p = url.pathname, m = request.method;
  const body = m === 'POST' ? await request.json().catch(() => ({})) as any : {};
  const staff = user.role === 'TEACHER' || user.role === 'INSTITUTION_MANAGER';

  // ── student: ask the teacher ─────────────────────────────────────────────────────────────────────────────────
  if (p === '/api/nibiru/requests' && user.role === 'STUDENT' && user.student_id) {
    if (m === 'GET') return json({ ok: true, stories: await requestableStories(env, user.student_id) });
    if (m !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
    const e = await studentEnrollment(env, user.student_id);
    const hit = e && typeof body.storyId === 'string' ? (await requestableStories(env, user.student_id)).find((s) => s.storyId === body.storyId) : null;
    if (!e || !hit) return fail(404, 'STORY_NOT_FOUND', 'Bu hikâye istenemiyor.');
    if (hit.pending) return json({ ok: true, pending: true });
    const open = await one<any>(env.DB.prepare(`SELECT count(*) n FROM nibiru_story_requests WHERE student_id=? AND status='PENDING'`).bind(user.student_id));
    if (Number(open?.n || 0) >= MAX_PENDING_REQUESTS) return fail(409, 'TOO_MANY_REQUESTS', `Aynı anda en fazla ${MAX_PENDING_REQUESTS} istek bekleyebilir; öğretmenin yanıtlayınca yenisini isteyebilirsin.`);
    const cls = await storyOutcomeForClass(env, body.storyId, e);
    const id = uuid('nsr');
    await env.DB.prepare(`INSERT INTO nibiru_story_requests(id,student_id,institution_id,season_id,class_id,story_id,outcome_id) VALUES(?,?,?,?,?,?,?)`).bind(id, user.student_id, e.institution_id, e.season_id, e.class_id ?? null, body.storyId, cls!.outcome.id).run();
    // the class's fen teachers are told
    const to = e.class_id ? await all<any>(env.DB.prepare(`SELECT DISTINCT ta.user_id FROM teacher_assignments ta JOIN users u ON u.id=ta.user_id AND u.active=1 WHERE ta.class_id=? AND ta.season_id=? AND ta.active=1 AND ta.assignment_type='SUBJECT' AND ta.subject_id=?`).bind(e.class_id, e.season_id, cls!.outcome.subject_id)) : [];
    for (const t of to) await env.DB.prepare(`INSERT INTO notifications(id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES(?,?,?,'NIBIRU_STORY_REQUEST',?,?,?,'nibiru_story_request',?)`)
      .bind(uuid('not'), t.user_id, e.institution_id, 'Öğrenci hikâyeli çalışma istedi', `${user.display_name || 'Bir öğrenci'} · ${cls!.outcome.code} ${cls!.outcome.title}`, '/video-hikayeler?istekler=1', id).run();
    return json({ ok: true, requestId: id }, 201);
  }

  if (!staff) return fail(403, 'FORBIDDEN', 'Bu işlem öğretmenler içindir.');

  // ── teacher: pending requests of their classes ────────────────────────────────────────────────────────────────
  if (p === '/api/nibiru/requests' && m === 'GET') {
    const rows = await all<any>(env.DB.prepare(`SELECT r.id,r.created_at,st.first_name,st.last_name,c.name class_name,o.code,o.title,v.title story_title FROM nibiru_story_requests r
      JOIN student_entities st ON st.id=r.student_id JOIN outcomes o ON o.id=r.outcome_id JOIN video_stories v ON v.id=r.story_id LEFT JOIN classes c ON c.id=r.class_id
      WHERE r.status='PENDING' AND r.institution_id=? AND (?='INSTITUTION_MANAGER' OR EXISTS(SELECT 1 FROM teacher_assignments ta WHERE ta.user_id=? AND ta.class_id=r.class_id AND ta.active=1 AND ta.assignment_type='SUBJECT' AND ta.subject_id=o.subject_id))
      ORDER BY r.created_at LIMIT 200`).bind(user.institution_id, user.role, user.id));
    return json({ ok: true, requests: rows.map((r) => ({ id: r.id, student: `${r.first_name || ''} ${r.last_name || ''}`.trim(), className: r.class_name, outcome: { code: r.code, title: r.title }, story: r.story_title, createdAt: r.created_at })) });
  }
  const decide = p.match(/^\/api\/nibiru\/requests\/([A-Za-z0-9_-]{4,80})\/(approve|decline)$/);
  if (decide && m === 'POST') {
    const r = await one<any>(env.DB.prepare(`SELECT r.*,o.subject_id FROM nibiru_story_requests r JOIN outcomes o ON o.id=r.outcome_id WHERE r.id=? AND r.institution_id=? AND r.status='PENDING'
      AND (?='INSTITUTION_MANAGER' OR EXISTS(SELECT 1 FROM teacher_assignments ta WHERE ta.user_id=? AND ta.class_id=r.class_id AND ta.active=1 AND ta.assignment_type='SUBJECT' AND ta.subject_id=o.subject_id))`)
      .bind(decide[1], user.institution_id, user.role, user.id));
    if (!r) return fail(404, 'REQUEST_NOT_FOUND', 'İstek bulunamadı ya da yanıtlanmış.');
    const claim = await env.DB.prepare(`UPDATE nibiru_story_requests SET status=?,decided_by=?,decided_at=CURRENT_TIMESTAMP WHERE id=? AND status='PENDING'`).bind(decide[2] === 'approve' ? 'APPROVED' : 'DECLINED', user.id, r.id).run();
    if (!Number(claim.meta?.changes || 0)) return fail(409, 'ALREADY_DECIDED', 'Bu istek yanıtlanmış.');
    if (decide[2] === 'decline') return json({ ok: true, status: 'DECLINED' });
    const loopId = await openStudy(env, { studentId: r.student_id, outcomeId: r.outcome_id, storyId: r.story_id, origin: 'REQUEST', assignedBy: user.id });
    await env.DB.prepare(`UPDATE nibiru_story_requests SET loop_id=? WHERE id=?`).bind(loopId, r.id).run();
    if (loopId) await notifyStudent(env, r.student_id, r.institution_id, 'Öğretmenin isteğini onayladı', 'İstediğin hikâyeli çalışma Nibiru planında seni bekliyor.', loopId);
    await audit(env.DB, user.id, r.institution_id, 'NIBIRU_STORY_REQUEST_APPROVED', 'nibiru_story_request', r.id, { loopId });
    return json({ ok: true, status: 'APPROVED', loopId });
  }

  // ── teacher: give a story study as homework ───────────────────────────────────────────────────────────────────
  if (p === '/api/nibiru/assignments/options' && m === 'GET') {
    const storyId = url.searchParams.get('storyId') || '';
    const classes = await classesFor(env, user, storyId);
    const out = [];
    for (const c of classes) {
      // the students who struggle with the outcome come pre-selected: under 50% in a deneme, or a Nibiru study not passed
      const students = await all<any>(env.DB.prepare(`SELECT st.id,st.first_name,st.last_name,
          (SELECT min(r.success_rate) FROM outcome_results r WHERE r.student_id=st.id AND r.outcome_id=?) rate,
          (SELECT l.status FROM nibiru_outcome_loops l WHERE l.student_id=st.id AND l.outcome_id=? ORDER BY l.created_at DESC LIMIT 1) loop_status
        FROM student_enrollments e JOIN student_entities st ON st.id=e.student_id WHERE e.class_id=? AND e.status='ACTIVE' ORDER BY st.first_name,st.last_name`).bind(c.outcome.id, c.outcome.id, c.id));
      out.push({ id: c.id, name: c.name, outcome: { id: c.outcome.id, code: c.outcome.code, title: c.outcome.title },
        students: students.map((s) => ({ id: s.id, name: `${s.first_name || ''} ${s.last_name || ''}`.trim(), struggling: (s.rate != null && Number(s.rate) < 0.5) || ['ACTIVE', 'TEACHER_REVIEW'].includes(s.loop_status), passed: s.loop_status === 'PASSED' })) });
    }
    return json({ ok: true, classes: out });
  }
  if (p === '/api/nibiru/assignments' && m === 'GET') return json({ ok: true, assignments: await assignmentList(env, user) });
  if (p === '/api/nibiru/assignments' && m === 'POST') {
    const due = String(body.dueDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || due < today()) return fail(400, 'DUE_DATE_INVALID', 'Teslim tarihi bugün ya da sonrası olmalı.');
    const cls = (await classesFor(env, user, String(body.storyId || ''))).find((c) => c.id === body.classId);
    if (!cls) return fail(404, 'CLASS_NOT_ALLOWED', 'Bu hikâyeyi bu sınıfa veremezsiniz (sınıfın o dersteki öğretmeni olmalısınız ve hikâye sınıfın düzeyine bağlı olmalı).');
    const enrolled = new Set((await all<any>(env.DB.prepare(`SELECT student_id FROM student_enrollments WHERE class_id=? AND status='ACTIVE'`).bind(cls.id))).map((r) => r.student_id));
    const chosen: string[] = Array.isArray(body.studentIds) ? [...new Set<string>(body.studentIds.map(String))].filter((id) => enrolled.has(id)) : [];
    if (!chosen.length) return fail(400, 'STUDENTS_REQUIRED', 'En az bir öğrenci seçin.');
    const id = uuid('nsa');
    await env.DB.prepare(`INSERT INTO nibiru_story_assignments(id,institution_id,season_id,class_id,story_id,outcome_id,assigned_by,due_date) VALUES(?,?,?,?,?,?,?,?)`)
      .bind(id, cls.institution_id, cls.season_id, cls.id, cls.story.id, cls.outcome.id, user.id, due).run();
    let opened = 0;
    for (const sid of chosen) {
      const loopId = await openStudy(env, { studentId: sid, outcomeId: cls.outcome.id, storyId: cls.story.id, origin: 'ASSIGNMENT', assignmentId: id, assignedBy: user.id, dueAt: due });
      if (!loopId) continue;
      opened++;
      await notifyStudent(env, sid, cls.institution_id, 'Öğretmenin sana hikâyeli çalışma verdi', `${cls.outcome.code} · ${cls.story.title}. Son gün: ${new Date(`${due}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}.`, loopId);
    }
    await audit(env.DB, user.id, cls.institution_id, 'NIBIRU_STORY_ASSIGNED', 'nibiru_story_assignment', id, { classId: cls.id, outcomeId: cls.outcome.id, students: opened });
    return json({ ok: true, assignmentId: id, students: opened }, 201);
  }
  return fail(404, 'NOT_FOUND', 'Yol bulunamadı.');
}
