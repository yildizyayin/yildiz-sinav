import type { AuthUser, Env } from '../types';
import { all, json, one } from './db';
import { acceptMatches, gradeItem } from './learning-universe/grading';
import { universeXp } from './learning-universe/sessions';
import { featureEnabledFor } from './platform-feature-policy';
import { forGradeSql, handleVideoStoryOutcomes, storyOutcomeFor } from './video-story-outcomes';
import { studentMayOpenStory } from './fen-flow';
import { handleStyleReport, STYLE_LABELS } from './content-styles';
import { teacherScope } from './teacher-scope';
import { calendarInfo, calendarOpen, notYet, openEarly, openableClasses } from './video-calendar';

/**
 * Videolu Hikâye (owner, 1 Dec 2026: "video izlerken sistem bir anda videonun içerisinde öğrenciye şık sunacak, boşluk
 * doldurma, cümle tamamlama, harflerden kelime, işlem yapma, doğru sonucu yaz … Black Mirror gibi seçeneklere göre
 * hikâye farklı olsun"). A story is a small graph of our own short videos:
 *  - a cue pauses a scene at a second and asks; the server checks the answer (the key never reaches the browser), a
 *    wrong first try sends the student back to watch that part again, the second try shows the answer;
 *  - a decision at a scene's end chooses the next scene; a "misconception" path shows why, then rejoins the story;
 *  - students see APPROVED stories of their grade only; the platform editor (Süper Admin) previews and approves;
 *  - a finished viewing becomes Öğrenme Evreni evidence of the outcome once (first tries count);
 *  - teachers see the class's choices and first-try results as percentages, never names.
 */
type Cue = { id: string; at: number; rewindTo?: number; kind: CueKind; prompt: string; public: any; answer: any; show?: string; explain?: string; voice?: string; explainVoice?: string };
type CueKind = 'CHOICE' | 'CLOZE' | 'LETTERS' | 'NUMBER' | 'SEQUENCE' | 'STEPS';
type Option = { id: string; text: string; to: string; fit?: 'RIGHT' | 'MISCONCEPTION' };
type Scene = { title: string; media: string; poster?: string; duration: number; cues: Cue[]; decision?: { id: string; prompt: string; voice?: string; options: Option[] }; next?: string; end?: boolean };
/** Nibiru's spoken reactions (owner, 1 Dec 2026: "hikayecimiz öğretmen Nibiru olsun"); none of them tells an answer. */
type Reactions = { right?: string[]; second?: string; wrong?: string; reveal?: string; end?: string };
export type StoryGraph = { start: string; scenes: Record<string, Scene>; reactions?: Reactions };

const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const STAFF = ['SUPER_ADMIN', 'INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER'];
const parse = (v: unknown, f: any = null) => { try { return v ? JSON.parse(String(v)) : f; } catch { return f; } };
const LU_KIND: Record<CueKind, string> = { CHOICE: 'QUESTION', CLOZE: 'CLOZE', LETTERS: 'CLOZE', NUMBER: 'CLOZE', SEQUENCE: 'SEQUENCE', STEPS: 'STEPS' };
const MEDIA = /^\/video-hikaye\/[a-z0-9/_-]+\.(mp4|webm|jpg|png|mp3)$/;

/** Checks a story before it is saved or approved: every path leads somewhere, every cue can be graded, media is ours. */
/** Curriculum order, not text order: T.D.5.6 before T.D.5.11, MAT.5.1.2 before MAT.5.1.10; same outcome → by title (owner, 23 Dec 2026). */
export function byOutcomeOrder(a: any, b: any): number {
  const ga = Number(a.gradeLevel ?? a.grade_level ?? 0), gb = Number(b.gradeLevel ?? b.grade_level ?? 0);
  if (ga !== gb) return ga - gb;
  const c = String(a.outcome?.code ?? a.outcome_code ?? '').localeCompare(String(b.outcome?.code ?? b.outcome_code ?? ''), 'tr', { numeric: true });
  return c || String(a.title ?? '').localeCompare(String(b.title ?? ''), 'tr', { numeric: true });
}

export function validateGraph(g: StoryGraph): string[] {
  const errors: string[] = [];
  const scenes = g?.scenes || {};
  if (!scenes[g?.start]) errors.push('Başlangıç sahnesi yok.');
  const ids = new Set<string>();
  for (const [sid, s] of Object.entries(scenes)) {
    if (!MEDIA.test(String(s.media || ''))) errors.push(`${sid}: video ANUNEX’in kendi deposunda olmalı.`);
    for (const v of [s.decision?.voice, ...(s.cues || []).flatMap((c) => [c.voice, c.explainVoice])]) if (v && !MEDIA.test(v)) errors.push(`${sid}: ses ANUNEX’in kendi deposunda olmalı.`);
    if (!(Number(s.duration) > 0)) errors.push(`${sid}: süre eksik.`);
    const exits = [s.decision ? 1 : 0, s.next ? 1 : 0, s.end ? 1 : 0].reduce((a, b) => a + b, 0);
    if (exits !== 1) errors.push(`${sid}: sahnenin tek bir çıkışı olmalı (karar, sonraki sahne ya da son).`);
    if (s.next && !scenes[s.next]) errors.push(`${sid}: sonraki sahne yok.`);
    for (const o of s.decision?.options || []) if (!scenes[o.to]) errors.push(`${sid}: “${o.text}” seçeneğinin sahnesi yok.`);
    if (s.decision && (s.decision.options || []).length < 2) errors.push(`${sid}: kararda en az iki seçenek olmalı.`);
    for (const c of s.cues || []) {
      if (ids.has(c.id)) errors.push(`${c.id}: soru kimliği tekrar ediyor.`); ids.add(c.id);
      if (!(c.at > 0 && c.at < s.duration)) errors.push(`${c.id}: soru zamanı sahnenin içinde olmalı.`);
      if (!LU_KIND[c.kind]) errors.push(`${c.id}: soru türü tanınmıyor.`);
      else if (!cueKeyFits(c)) errors.push(`${c.id}: cevap anahtarı soruyla uyuşmuyor.`);
    }
  }
  return errors;
}

function cueKeyFits(c: Cue) {
  const p = c.public || {}, a = c.answer || {};
  switch (c.kind) {
    case 'CHOICE': return (p.options || []).some((o: any) => o.key === a.correct);
    case 'CLOZE': { const ids = [...String(p.text || '').matchAll(/\[([a-z0-9]+)\]/g)].map((m) => m[1]); return ids.length > 0 && ids.every((id) => a.blanks?.[id]); }
    case 'LETTERS': { const w = [...String(a.word || '').toLocaleUpperCase('tr-TR')].sort().join(''); return !!w && [...(p.letters || [])].map((x: string) => String(x).toLocaleUpperCase('tr-TR')).sort().join('') === w; }
    case 'NUMBER': return Number.isFinite(Number(a.numeric?.value));
    case 'SEQUENCE': { const ids = (p.items || []).map((i: any) => i.id).sort().join(','); return ids && ids === [...(a.order || [])].sort().join(','); }
    case 'STEPS': return (p.steps || []).length > 0 && (p.steps || []).every((s: any) => a.steps?.[s.id]);
  }
  return false;
}

/** The server decides; the browser only ever sends what the student entered. */
export function gradeCue(c: Cue, response: any): boolean {
  switch (c.kind) {
    case 'CHOICE': return gradeItem('QUESTION', c.answer, { answer: response?.answer }).correct;
    case 'CLOZE': return gradeItem('CLOZE', c.answer, { blanks: response?.blanks }).correct;
    case 'LETTERS': return acceptMatches({ accept: [c.answer.word] }, response?.word);
    case 'NUMBER': return acceptMatches({ numeric: c.answer.numeric }, response?.value);
    case 'SEQUENCE': return gradeItem('SEQUENCE', c.answer, { order: response?.order }).correct;
    case 'STEPS': return gradeItem('STEPS', c.answer, { steps: response?.steps }).correct;
  }
  return false;
}

/** What the browser may see: no answers, no explanations, no "which option is the right idea". */
export function publicGraph(g: StoryGraph) {
  return {
    start: g.start, reactions: g.reactions || null,
    scenes: Object.fromEntries(Object.entries(g.scenes).map(([id, s]) => [id, {
      title: s.title, media: s.media, poster: s.poster || null, duration: s.duration, next: s.next || null, end: !!s.end,
      cues: (s.cues || []).map((c) => ({ id: c.id, at: c.at, rewindTo: c.rewindTo ?? Math.max(0, c.at - 15), kind: c.kind, prompt: c.prompt, public: c.public, voice: c.voice || null })),
      decision: s.decision ? { id: s.decision.id, prompt: s.decision.prompt, voice: s.decision.voice || null, options: s.decision.options.map((o) => ({ id: o.id, text: o.text, to: o.to })) } : null,
    }])),
  };
}

const cueOf = (g: StoryGraph, id: string) => { for (const s of Object.values(g.scenes)) { const c = (s.cues || []).find((x) => x.id === id); if (c) return c; } return null; };
const decisionOf = (g: StoryGraph, id: string) => Object.values(g.scenes).map((s) => s.decision).find((d) => d?.id === id) || null;

async function studentGrade(env: Env, user: AuthUser) {
  if (user.role !== 'STUDENT' || !user.student_id) return null;
  return one<any>(env.DB.prepare(`SELECT e.institution_id,e.class_id,e.season_id,e.grade_level,s.academic_year FROM student_enrollments e JOIN institution_seasons s ON s.id=e.season_id
    WHERE e.student_id=? AND e.status='ACTIVE' ORDER BY s.status='ACTIVE' DESC LIMIT 1`).bind(user.student_id));
}

const LOCKED = 'LOCKED' as const;
const NOT_YET = 'NOT_YET' as const;   // akademik takvim: the outcome's week has not come yet
async function storyFor(env: Env, user: AuthUser, id: string): Promise<any> {
  const s = await one<any>(env.DB.prepare(`SELECT v.*,o.code outcome_code,o.title outcome_title FROM video_stories v JOIN outcomes o ON o.id=v.outcome_id WHERE v.id=?`).bind(id));
  if (!s) return null;
  if (user.role === 'SUPER_ADMIN') return s;                                      // the editor previews before approving
  if (s.status !== 'APPROVED') return null;
  if (user.role === 'STUDENT') {
    const e = await studentGrade(env, user); const oid = e ? await storyOutcomeFor(env, s, e.academic_year, Number(e.grade_level)) : null;
    if (!oid) return null;
    if (!(await studentMayOpenStory(env, user.student_id!, s.id, oid))) return LOCKED;
    if (!(await calendarOpen(env, user.student_id!, s.id, s.outcome_code, Number(e!.grade_level), e))) return NOT_YET;
  }
  else if (!STAFF.includes(user.role)) return null;
  return s;
}

const card = (s: any) => { const g = parse(s.graph_json, { scenes: {} }); return { id: s.id, title: s.title, summary: s.summary, status: s.status, gradeLevel: s.grade_level, outcome: { code: s.outcome_code, title: s.outcome_title }, subject: s.subject_name || null,
  style: s.style || 'SINIF_MACERASI', styleLabel: STYLE_LABELS[s.style] || STYLE_LABELS.SINIF_MACERASI,
  poster: g.scenes?.[g.start]?.poster || null, minutes: Math.max(1, Math.round(Object.values(g.scenes || {}).reduce((n: number, x: any) => n + Number(x.duration || 0), 0) / 60)),
  questions: Object.values(g.scenes || {}).reduce((n: number, x: any) => n + (x.cues || []).length, 0) }; };

async function listStories(env: Env, user: AuthUser) {
  if (user.role === 'STUDENT') {
    const e = await studentGrade(env, user); if (!e) return [];
    // the outcome the story serves this year for this grade (a story keeps its own when it is not linked yet)
    const rows = await all<any>(env.DB.prepare(`SELECT v.*,o.code outcome_code,o.title outcome_title FROM video_stories v JOIN outcomes o ON o.id=v.outcome_id WHERE v.status='APPROVED' AND ${forGradeSql}`)
      .bind(e.academic_year, e.grade_level, e.academic_year, e.grade_level, e.grade_level));
    const out = [];
    for (const r of rows) { const oid = await storyOutcomeFor(env, r, e.academic_year, Number(e.grade_level));
      if (oid && !(await studentMayOpenStory(env, user.student_id!, r.id, oid))) continue;   // fen: only inside a Nibiru study
      const o = oid && oid !== r.outcome_id ? await one<any>(env.DB.prepare(`SELECT code,title FROM outcomes WHERE id=?`).bind(oid)) : null;
      if (!(await calendarOpen(env, user.student_id!, r.id, o?.code || r.outcome_code, Number(e.grade_level), e))) continue;   // akademik takvim
      out.push(card({ ...r, ...(o ? { outcome_code: o.code, outcome_title: o.title } : {}), grade_level: e.grade_level })); }
    return out.sort(byOutcomeOrder);
  }
  const statuses = user.role === 'SUPER_ADMIN' ? `('REVIEW','APPROVED')` : `('APPROVED')`;
  const sc = await teacherScope(env, user, 'v.grade_level', 'o.subject_id');
  const rows = await all<any>(env.DB.prepare(`SELECT v.*,o.code outcome_code,o.title outcome_title,sj.name subject_name FROM video_stories v JOIN outcomes o ON o.id=v.outcome_id LEFT JOIN subjects sj ON sj.id=o.subject_id WHERE v.status IN ${statuses}${sc ? ` AND ${sc.sql}` : ''} ORDER BY v.grade_level,o.code`).bind(...(sc ? sc.args : [])));
  const out = [];
  for (const r of rows) out.push({ ...card(r), calendar: await calendarInfo(env, user, r) });   // akademik takvim: opening date + early openings
  return out.sort(byOutcomeOrder);
}

/** A finished viewing → one Öğrenme Evreni play of the outcome (first tries), XP once. Only students; only once. */
async function recordEvidence(env: Env, run: any, story: any, g: StoryGraph) {
  if (!run.student_id || run.lu_session_id) return null;
  const answers = parse(run.answers_json, {}) as Record<string, any>;
  const asked = Object.keys(answers).map((id) => ({ c: cueOf(g, id), a: answers[id] })).filter((x) => x.c);
  if (!asked.length) return null;
  const e = await one<any>(env.DB.prepare(`SELECT e.institution_id,e.season_id,e.grade_level,s.academic_year FROM student_enrollments e JOIN institution_seasons s ON s.id=e.season_id
    WHERE e.student_id=? AND e.status='ACTIVE' ORDER BY s.status='ACTIVE' DESC LIMIT 1`).bind(run.student_id));
  if (!e) return null;
  // evidence goes to the outcome the story serves for this student's year and grade (its own outcome when not linked)
  const outcomeId = (await storyOutcomeFor(env, story, e.academic_year, Number(e.grade_level))) || story.outcome_id;
  const cv = await one<any>(env.DB.prepare(`SELECT curriculum_version_id FROM outcomes WHERE id=?`).bind(outcomeId));
  const correct = asked.filter((x) => x.a.first === true).length, xp = universeXp(correct, asked.length), sid = crypto.randomUUID();
  const claim = await env.DB.prepare(`UPDATE video_story_runs SET lu_session_id=? WHERE id=? AND lu_session_id IS NULL`).bind(sid, run.id).run();
  if (!Number(claim.meta?.changes || 0)) return null;
  const st: D1PreparedStatement[] = [env.DB.prepare(`INSERT INTO lu_sessions(id,student_id,institution_id,season_id,academic_year,grade_level,template_code,outcome_id,curriculum_version_id,mode,status,timed,item_count,answered_count,correct_count,xp_awarded,client_key,started_at,submitted_at,expires_at)
    VALUES(?,?,?,?,?,?,'LU_CHOICE',?,?,'PRACTICE','SUBMITTED',0,?,?,?,?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`)
    .bind(sid, run.student_id, e.institution_id, e.season_id, e.academic_year, e.grade_level, outcomeId, cv?.curriculum_version_id ?? null, asked.length, asked.length, correct, xp, `vstory:${run.id}`, run.started_at)];
  asked.forEach(({ c, a }, k) => st.push(env.DB.prepare(`INSERT INTO lu_session_items(session_id,seq,kind,source,ref_id,repeat,public_json,answer_json,response_json,correct,partial,answered_at) VALUES(?,?,?,'GAME_CONTENT',?,0,?,?,?,?,?,CURRENT_TIMESTAMP)`)
    .bind(sid, k + 1, LU_KIND[c!.kind], `vstory:${story.id}:${c!.id}`, JSON.stringify({ prompt: c!.prompt, ...c!.public }), JSON.stringify(c!.answer), JSON.stringify(a.response ?? null), a.first ? 1 : 0, a.first ? 1 : 0)));
  st.push(env.DB.prepare(`INSERT OR IGNORE INTO lu_xp_ledger(student_id,source_type,source_id,xp,reason) VALUES(?,?,?,?,?)`).bind(run.student_id, 'LU_SESSION', sid, xp, 'Videolu Hikâye'));
  st.push(env.DB.prepare(`INSERT INTO gamification_profiles(student_id,xp,level,last_activity_date) VALUES(?,?,1,date('now','+3 hours'))
    ON CONFLICT(student_id) DO UPDATE SET xp=xp+excluded.xp,last_activity_date=excluded.last_activity_date,updated_at=CURRENT_TIMESTAMP`).bind(run.student_id, xp));
  await env.DB.batch(st);
  return { xp, correct, asked: asked.length };
}

/** The class's choices and first tries, as counts and percentages only. A teacher sees their own classes' students. */
async function storyReport(env: Env, user: AuthUser, story: any, g: StoryGraph) {
  let scope = '', binds: unknown[] = [];
  if (user.role === 'TEACHER' || user.role === 'GUIDANCE_TEACHER') {
    scope = `AND r.student_id IN (SELECT e.student_id FROM student_enrollments e JOIN teacher_assignments t ON t.class_id=e.class_id AND t.active=1 WHERE t.user_id=? AND e.status='ACTIVE')`; binds = [user.id];
  } else if (user.role === 'INSTITUTION_MANAGER') { scope = 'AND r.institution_id=?'; binds = [user.institution_id]; }
  // each student's first finished viewing: their first, unprompted choices are what tells the teacher something
  const seen = new Set<string>();
  const runs = (await all<any>(env.DB.prepare(`SELECT r.student_id,r.path_json,r.answers_json FROM video_story_runs r WHERE r.story_id=? AND r.status='FINISHED' AND r.student_id IS NOT NULL ${scope}
    ORDER BY r.started_at,r.id LIMIT 5000`).bind(story.id, ...binds))).filter((r) => !seen.has(r.student_id) && !!seen.add(r.student_id));
  const pct = (n: number, d: number) => d ? Math.round((n / d) * 100) : 0;
  const decisions = Object.values(g.scenes).filter((s) => s.decision).map((s) => {
    const d = s.decision!; const picks = runs.map((r) => (parse(r.path_json, []) as any[]).find((p) => p.decision === d.id)?.option).filter(Boolean);
    return { id: d.id, prompt: d.prompt, answered: picks.length, options: d.options.map((o) => { const n = picks.filter((p) => p === o.id).length; return { id: o.id, text: o.text, fit: o.fit || null, count: n, pct: pct(n, picks.length) }; }) };
  });
  const cues = Object.values(g.scenes).flatMap((s) => (s.cues || []).map((c) => {
    const given = runs.map((r) => (parse(r.answers_json, {}) as any)[c.id]).filter(Boolean);
    return { id: c.id, kind: c.kind, prompt: c.prompt, scene: s.title, answered: given.length, firstTry: pct(given.filter((a: any) => a.first).length, given.length) };
  }));
  return { students: runs.length, decisions, cues };
}

export async function handleVideoStories(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/video-stories')) return null;
  const { getAuthUser } = await import('./auth');
  const user = await getAuthUser(env, request);
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Oturum açmanız gerekiyor.');
  if (request.method === 'POST' && request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği ANUNEX üzerinden başlatın.');
  if (!(await featureEnabledFor(env, user, 'LEARNING_UNIVERSE'))) return fail(403, 'FEATURE_DISABLED', 'Öğrenme Evreni bu kurumda kapalı.');
  const p = url.pathname, m = request.method;
  const body = m === 'POST' ? await request.json().catch(() => ({})) as any : {};

  if (p === '/api/video-stories' && m === 'GET') return json({ ok: true, stories: await listStories(env, user) });

  const run = p.match(/^\/api\/video-stories\/runs\/([0-9a-f-]{36})\/(check|choice|finish)$/);
  if (run && m === 'POST') {
    const r = await one<any>(env.DB.prepare(`SELECT * FROM video_story_runs WHERE id=? AND user_id=?`).bind(run[1], user.id));
    if (!r) return fail(404, 'RUN_NOT_FOUND', 'İzleme bulunamadı.');
    const story = await storyFor(env, user, r.story_id);
    if (!story || story === LOCKED) return fail(404, 'STORY_NOT_FOUND', 'Hikâye bulunamadı.');
    const g = parse(story.graph_json) as StoryGraph;
    if (run[2] === 'check') {
      const c = cueOf(g, String(body.cueId || ''));
      if (!c) return fail(400, 'CUE_NOT_FOUND', 'Soru bulunamadı.');
      const answers = parse(r.answers_json, {}); const prev = answers[c.id];
      if (prev && (prev.correct || prev.tries >= 2)) return json({ ok: true, correct: prev.correct, tries: prev.tries, reveal: { answer: c.show || null, explain: c.explain || null, voice: c.explainVoice || null } });
      const ok = gradeCue(c, body.response); const tries = (prev?.tries || 0) + 1;
      answers[c.id] = { first: prev ? prev.first : ok, correct: ok, tries, response: prev ? prev.response : body.response ?? null };
      await env.DB.prepare(`UPDATE video_story_runs SET answers_json=? WHERE id=? AND status='PLAYING'`).bind(JSON.stringify(answers), r.id).run();
      return json({ ok: true, correct: ok, tries, reveal: ok || tries >= 2 ? { answer: c.show || null, explain: c.explain || null, voice: c.explainVoice || null } : null });
    }
    if (run[2] === 'choice') {
      const d = decisionOf(g, String(body.decisionId || '')); const o = d?.options.find((x) => x.id === body.optionId);
      if (!d || !o) return fail(400, 'CHOICE_NOT_FOUND', 'Seçenek bulunamadı.');
      const path = parse(r.path_json, []) as any[];
      // the first choice of a decision is the one that counts; going back to explore another path is welcome
      path.push({ decision: d.id, option: o.id, explore: path.some((x) => x.decision === d.id) || undefined });
      await env.DB.prepare(`UPDATE video_story_runs SET path_json=? WHERE id=?`).bind(JSON.stringify(path.slice(-40)), r.id).run();
      return json({ ok: true, to: o.to });
    }
    // finish
    await env.DB.prepare(`UPDATE video_story_runs SET status='FINISHED',finished_at=COALESCE(finished_at,CURRENT_TIMESTAMP) WHERE id=?`).bind(r.id).run();
    const evidence = await recordEvidence(env, { ...r }, story, g);
    const answers = parse(r.answers_json, {}) as Record<string, any>;
    const total = Object.values(g.scenes).reduce((n, s) => n + (s.cues || []).length, 0);
    return json({ ok: true, summary: { asked: Object.keys(answers).length, total, firstTry: Object.values(answers).filter((a: any) => a.first).length, xp: evidence?.xp ?? 0,
      path: (parse(r.path_json, []) as any[]).filter((x) => !x.explore).map((x) => ({ decision: x.decision, option: x.option })) } });
  }

  // owner, 14 Dec 2026: which style of story or book students reached the outcome after (platform editor)
  if (p === '/api/video-stories/tarz-raporu' && m === 'GET') return handleStyleReport(request, env, user);

  const x = p.match(/^\/api\/video-stories\/([a-z0-9_-]{3,80})(?:\/(runs|report|approve|outcomes|takvim))?$/);
  if (!x) return fail(404, 'NOT_FOUND', 'Yol bulunamadı.');
  const story = await storyFor(env, user, x[1]);
  if (story === LOCKED) return fail(403, 'STORY_LOCKED', 'Bu hikâye Nibiru çalışmanla ya da öğretmeninin verdiği ödevle açılır.');
  if (story === NOT_YET) return fail(403, 'STORY_NOT_YET', 'Bu hikâye, konusu derste işlendiği hafta açılır.');
  if (!story) return fail(404, 'STORY_NOT_FOUND', 'Hikâye bulunamadı ya da henüz onaylanmadı.');
  const g = parse(story.graph_json) as StoryGraph;
  if (!x[2] && m === 'GET') return json({ ok: true, story: { ...card(story), note: parse(story.graph_json)?.note || null, graph: publicGraph(g), canApprove: user.role === 'SUPER_ADMIN' && story.status !== 'APPROVED' } });
  // akademik takvim: GET → opening date, early openings and the classes this user may open; POST {classId|null} → open early
  if (x[2] === 'takvim') {
    if (!STAFF.includes(user.role)) return fail(403, 'FORBIDDEN', 'Bu bölüm öğretmenler içindir.');
    if (m === 'GET') return json({ ok: true, calendar: await calendarInfo(env, user, story), classes: await openableClasses(env, user, Number(story.grade_level)), notYet: !!notYet(story.outcome_code, story.grade_level) });
    if (m === 'POST') { const r = await openEarly(env, user, story, typeof body?.classId === 'string' && body.classId ? body.classId : null); return r.ok ? json({ ok: true, calendar: await calendarInfo(env, user, story) }) : fail(r.status, r.code, r.message); }
  }
  if (x[2] === 'outcomes') return handleVideoStoryOutcomes(new Request(request.url, { method: m, headers: request.headers, body: m === 'POST' ? JSON.stringify(body) : undefined }), env, user, story);
  if (x[2] === 'runs' && m === 'POST') {
    const e = await studentGrade(env, user);
    const id = crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO video_story_runs(id,story_id,user_id,student_id,institution_id) VALUES(?,?,?,?,?)`).bind(id, story.id, user.id, user.role === 'STUDENT' ? user.student_id : null, e?.institution_id ?? user.institution_id ?? null).run();
    return json({ ok: true, runId: id }, 201);
  }
  if (x[2] === 'report' && m === 'GET') {
    if (!STAFF.includes(user.role)) return fail(403, 'FORBIDDEN', 'Rapor öğretmenler içindir.');
    return json({ ok: true, report: await storyReport(env, user, story, g) });
  }
  if (x[2] === 'approve' && m === 'POST') {
    if (user.role !== 'SUPER_ADMIN') return fail(403, 'FORBIDDEN', 'Hikâyeyi platform editörü onaylar.');
    const errors = validateGraph(g);
    if (errors.length) return fail(400, 'STORY_INVALID', errors.join(' '));
    if (!['OWNED', 'LICENSED'].includes(story.rights)) return fail(400, 'RIGHTS_UNKNOWN', 'Videoların hakkı bizde olmalı.');
    await env.DB.prepare(`UPDATE video_stories SET status='APPROVED',approved_by=?,approved_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(user.id, story.id).run();
    return json({ ok: true, status: 'APPROVED' });
  }
  return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
}
