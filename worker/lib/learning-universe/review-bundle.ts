import type { AuthUser, Env } from '../../types';
import { all, audit, one } from '../db';
import { validateContent } from './grading';

/**
 * Kazanım paketi onayı (owner, 3 Dec 2026: "kazanım bazında önizle, tek tıkla onayla — olur"). Every platform game
 * activity still needs the Super Admin's approval; what changes is that one outcome's activities are looked at
 * together — each with its answer key — and decided in one step: the ticked ones approved, the others rejected. Each
 * one is checked exactly like a single approval (shape, key, clear rights); nothing is approved without a person.
 */
const OPENS: Array<[string, string, number]> = [   // content kind → game it opens, items needed
  ['PAIRS', 'Kavram Eşleştirme · Hafıza Kartları', 1], ['SEQUENCE', 'Sırala', 1], ['CLOZE', 'Boşluk Doldurma', 2],
  ['STEPS', 'İşlem Yolculuğu', 1], ['HOTSPOT', 'Görsel Keşif', 2], ['AUDIO_QUESTION', 'Dinle ve Cevapla', 2],
];

/** Which games an outcome would have: from its approved activities, and if the waiting ones were approved too. */
export function gamesFor(counts: Record<string, number>) {
  const open = OPENS.filter(([k, , n]) => (counts[k] || 0) >= n).map(([, g]) => g);
  const kinds = OPENS.filter(([k, , n]) => (counts[k] || 0) >= n).length;
  return kinds >= 2 ? [...open, 'Kazanım Finali'] : open;
}

export async function reviewBundles(env: Env, q: { gradeLevel?: number | null; limit?: number }) {
  const rows = await all<any>(env.DB.prepare(`SELECT c.id,c.content_kind,c.outcome_id,c.title,c.public_json,c.answer_json,c.copyright_status,c.created_at,
      o.code,o.title outcome_title,o.grade_level,s.name subject_name
    FROM lu_game_contents c JOIN outcomes o ON o.id=c.outcome_id LEFT JOIN subjects s ON s.id=o.subject_id
    WHERE c.review_status='REVIEW' AND c.owner_type='PLATFORM' AND (? IS NULL OR o.grade_level=?) ORDER BY o.grade_level,o.code,c.content_kind,c.created_at LIMIT 1000`).bind(q.gradeLevel ?? null, q.gradeLevel ?? null));
  const ids = [...new Set(rows.map((r) => r.outcome_id))].slice(0, q.limit || 40);
  const approved = ids.length ? await all<any>(env.DB.prepare(`SELECT outcome_id,content_kind,count(*) n FROM lu_game_contents WHERE review_status='APPROVED' AND outcome_id IN (${ids.map(() => '?').join(',')}) GROUP BY outcome_id,content_kind`).bind(...ids)) : [];
  const questions = ids.length ? await all<any>(env.DB.prepare(`SELECT l.node_id,count(DISTINCT q.id) n FROM question_learning_links l JOIN question_bank q ON q.id=l.question_id AND q.review_status='APPROVED'
    WHERE l.node_id IN (${ids.map(() => '?').join(',')}) GROUP BY l.node_id`).bind(...ids.map((id) => `ln_${id}`))).catch(() => []) : [];
  return ids.map((id) => {
    const items = rows.filter((r) => r.outcome_id === id), o = items[0];
    const now: Record<string, number> = {}, after: Record<string, number> = {};
    for (const a of approved.filter((x) => x.outcome_id === id)) { now[a.content_kind] = Number(a.n); after[a.content_kind] = Number(a.n); }
    for (const i of items) after[i.content_kind] = (after[i.content_kind] || 0) + 1;
    return {
      outcome: { id, code: o.code, title: o.outcome_title, gradeLevel: o.grade_level, subjectName: o.subject_name },
      approvedQuestions: Number(questions.find((x: any) => x.node_id === `ln_${id}`)?.n || 0),
      gamesNow: gamesFor(now), gamesAfter: gamesFor(after),
      items: items.map((i) => ({ id: i.id, kind: i.content_kind, title: i.title, rights: i.copyright_status, content: JSON.parse(i.public_json || '{}'), answer: JSON.parse(i.answer_json || '{}') })),
    };
  });
}

/** One outcome, one decision: the ticked activities approved, the rest of its waiting ones rejected. */
export async function decideBundle(env: Env, user: AuthUser, outcomeId: string, body: any) {
  const approve = new Set<string>(Array.isArray(body?.approve) ? body.approve.map(String) : []);
  const waiting = await all<any>(env.DB.prepare(`SELECT * FROM lu_game_contents WHERE outcome_id=? AND review_status='REVIEW' AND owner_type='PLATFORM'`).bind(outcomeId));
  if (!waiting.length) return { ok: false as const, status: 404, code: 'NOTHING_WAITING', message: 'Bu kazanımda onay bekleyen etkinlik yok.' };
  if ([...approve].some((id) => !waiting.some((w) => w.id === id))) return { ok: false as const, status: 409, code: 'STALE_BUNDLE', message: 'Paket değişmiş; sayfayı yenileyip yeniden bakın.' };
  const problems: Array<{ id: string; message: string }> = [];
  for (const c of waiting.filter((w) => approve.has(w.id))) {
    if (!['OWNED', 'LICENSED', 'PUBLIC_DOMAIN'].includes(c.copyright_status)) problems.push({ id: c.id, message: 'Kullanım hakkı belirsiz.' });
    const errors = validateContent(c.content_kind, JSON.parse(c.public_json || '{}'), JSON.parse(c.answer_json || '{}'));
    if (errors.length) problems.push({ id: c.id, message: errors.join(' ') });
  }
  if (problems.length) return { ok: false as const, status: 409, code: 'INVALID_CONTENT', message: 'Bazı etkinlikler onaylanamaz; onları işaretten çıkarın.', problems };
  const stmts = waiting.map((c) => env.DB.prepare(`UPDATE lu_game_contents SET review_status=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND review_status='REVIEW'`)
    .bind(approve.has(c.id) ? 'APPROVED' : 'REJECTED', user.id, c.id));
  await env.DB.batch(stmts);
  const approved = waiting.filter((w) => approve.has(w.id)).length;
  await audit(env.DB, user.id, null, 'LU_BUNDLE_REVIEWED', 'outcome', outcomeId, { approved, rejected: waiting.length - approved });
  const o = await one<any>(env.DB.prepare(`SELECT code FROM outcomes WHERE id=?`).bind(outcomeId));
  return { ok: true as const, outcomeCode: o?.code ?? null, approved, rejected: waiting.length - approved };
}
