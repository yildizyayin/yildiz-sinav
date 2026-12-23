/**
 * Paket düzeltmesi (owner, 30 Nov 2026: "eksiklerini gider" → "Paket düzeltmesi aracı"). Spelling and wording fixes
 * to imported package questions that still wait for the editorial review.
 *
 * What it may change: the question text, the option texts (never their letters or the right answer), the written
 * solution and the hint. What it never does: touch an approved, archived or already-used question (the database
 * trigger refuses those), change who wrote the question or its copyright declaration (the package's own, made by the
 * owner at import), or approve anything — every corrected question stays in REVIEW for the editorial team. The old
 * text is kept in the question's revision history by the same trigger, with who and why.
 *
 * Preview first ({confirm:false}) shows the exact before/after; only {confirm:true} writes.
 */
import type { AuthUser, Env } from '../types';
import { audit, json, one } from './db';

type Fix = { externalId: string; stemText?: string; options?: Record<string, string>; solutionText?: string; hint?: string; replace?: Array<{ from: string; to: string; in?: 'stem' | 'options' | 'solution' | 'hint' | 'all' }> };
const MAX = 200;
const fail = (status: number, code: string, message: string, extra: Record<string, unknown> = {}) => json({ ok: false, error: { code, message }, ...extra }, status);
const okText = (v: unknown, min: number, max: number) => typeof v === 'string' && v.trim().length >= min && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v);

export async function packageCorrections(request: Request, env: Env, user: AuthUser): Promise<Response> {
  const body: any = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.corrections) || !body.corrections.length) return fail(400, 'CORRECTIONS_REQUIRED', 'Düzeltme listesi okunamadı.');
  if (body.corrections.length > MAX) return fail(400, 'TOO_MANY', `Bir seferde en çok ${MAX} soru düzeltilir.`);
  const note = String(body.note ?? '').trim();
  if (note.length < 10 || note.length > 500) return fail(400, 'NOTE_REQUIRED', 'Düzeltmenin nedenini en az 10 karakterle yazın.');
  const rows: any[] = [], errors: string[] = [];
  const seen = new Set<string>();
  for (const raw of body.corrections as Fix[]) {
    const id = String(raw?.externalId ?? '').trim();
    const at = id || '(kimliksiz)';
    if (!id || seen.has(id)) { errors.push(`${at}: kimlik eksik ya da iki kez yazılmış.`); continue; }
    seen.add(id);
    const extra = Object.keys(raw).filter((k) => !['externalId', 'stemText', 'options', 'solutionText', 'hint', 'replace'].includes(k));
    if (extra.length) { errors.push(`${id}: yalnız soru, şık metni, çözüm ve ipucu düzeltilir (${extra.join(', ')} olmaz).`); continue; }
    const q = await one<any>(env.DB.prepare(`SELECT q.id,q.stem_text,q.options_json,q.correct_answer,q.solution_text,q.review_status,c.hint FROM content_package_items c JOIN question_bank q ON q.id=c.question_id WHERE c.external_id=?`).bind(id));
    if (!q) { errors.push(`${id}: pakette böyle bir soru yok.`); continue; }
    if (q.review_status !== 'REVIEW') { errors.push(`${id}: onaylanmış ya da arşivlenmiş soru bu araçla değiştirilmez.`); continue; }
    let options: Array<{ label: string; text: string }>;
    try { options = JSON.parse(q.options_json); } catch { errors.push(`${id}: şıklar okunamadı.`); continue; }
    const next = { stem: q.stem_text as string, options: options.map((o) => ({ ...o })), solution: q.solution_text as string, hint: (q.hint ?? null) as string | null };
    if (raw.stemText !== undefined) { if (!okText(raw.stemText, 5, 3000)) { errors.push(`${id}: soru metni geçersiz.`); continue; } next.stem = raw.stemText.trim(); }
    if (raw.solutionText !== undefined) { if (!okText(raw.solutionText, 5, 5000)) { errors.push(`${id}: çözüm metni geçersiz.`); continue; } next.solution = raw.solutionText.trim(); }
    if (raw.hint !== undefined) { if (!okText(raw.hint, 3, 1000)) { errors.push(`${id}: ipucu geçersiz.`); continue; } next.hint = raw.hint.trim(); }
    if (raw.options !== undefined) {
      if (!raw.options || typeof raw.options !== 'object' || Array.isArray(raw.options)) { errors.push(`${id}: şıklar {"A":"…"} biçiminde olmalı.`); continue; }
      const bad = Object.entries(raw.options).find(([k, v]) => !next.options.some((o) => o.label === k) || !okText(v, 1, 1200));
      if (bad) { errors.push(`${id}: ${bad[0]} şıkkı geçersiz.`); continue; }
      next.options = next.options.map((o) => (raw.options![o.label] !== undefined ? { ...o, text: String(raw.options![o.label]).trim() } : o));
      const texts = next.options.map((o) => o.text.toLocaleLowerCase('tr-TR'));
      if (new Set(texts).size !== texts.length) { errors.push(`${id}: iki şık aynı olamaz.`); continue; }
    }
    // exact text replacements ("Ela’in" → "Ela’nın"): every one must be found, so a typo in the file never passes silently
    if (raw.replace !== undefined) {
      if (!Array.isArray(raw.replace) || !raw.replace.length || raw.replace.length > 20) { errors.push(`${id}: değiştirme listesi geçersiz.`); continue; }
      let bad = '';
      for (const r of raw.replace) {
        const where = r?.in ?? 'all';
        if (!r || typeof r.from !== 'string' || !r.from || typeof r.to !== 'string' || r.from === r.to || !['stem', 'options', 'solution', 'hint', 'all'].includes(where)) { bad = 'değiştirme kuralı geçersiz'; break; }
        let hits = 0;
        const sub = (t: string) => { const n = t.split(r.from).length - 1; hits += n; return n ? t.split(r.from).join(r.to) : t; };
        if (where === 'all' || where === 'stem') next.stem = sub(next.stem);
        if (where === 'all' || where === 'options') next.options = next.options.map((o) => ({ ...o, text: sub(o.text) }));
        if (where === 'all' || where === 'solution') next.solution = sub(next.solution);
        if ((where === 'all' || where === 'hint') && next.hint !== null) next.hint = sub(next.hint);
        if (!hits) { bad = `“${r.from}” bulunamadı`; break; }
      }
      if (bad) { errors.push(`${id}: ${bad}.`); continue; }
      const texts = next.options.map((o) => o.text.toLocaleLowerCase('tr-TR'));
      if (new Set(texts).size !== texts.length) { errors.push(`${id}: iki şık aynı olamaz.`); continue; }
    }
    const optionsJson = JSON.stringify(next.options);
    const changed = next.stem !== q.stem_text || optionsJson !== q.options_json || next.solution !== q.solution_text;
    const hintChanged = next.hint !== (q.hint ?? null);
    if (!changed && !hintChanged) { errors.push(`${id}: değişiklik yok.`); continue; }
    rows.push({ id, qid: q.id, before: { stem: q.stem_text, options: options, solution: q.solution_text, hint: q.hint ?? null }, after: { stem: next.stem, options: next.options, solution: next.solution, hint: next.hint }, optionsJson, changed, hintChanged });
  }
  const preview = rows.map((r) => ({ externalId: r.id, before: r.before, after: r.after }));
  if (body.confirm !== true) return json({ ok: errors.length === 0, preview, errors });
  if (errors.length) return fail(400, 'CORRECTIONS_INVALID', 'Önce hataları giderin; hiçbir soru değiştirilmedi.', { preview, errors });
  const stmts: any[] = [];
  for (const r of rows) {
    if (r.changed) stmts.push(env.DB.prepare(`UPDATE question_bank SET stem_text=?,options_json=?,solution_text=?,review_status='REVIEW',review_checks_json=NULL,reviewed_by=NULL,reviewed_at=NULL,
        content_edited_by=?,content_edit_note=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND review_status='REVIEW'`).bind(r.after.stem, r.optionsJson, r.after.solution, user.id, `Paket düzeltmesi: ${note}`.slice(0, 1000), r.qid));
    if (r.hintChanged) stmts.push(env.DB.prepare(`UPDATE content_package_items SET hint=? WHERE external_id=?`).bind(r.after.hint, r.id));
  }
  try { await env.DB.batch(stmts); }
  catch (e) {
    const msg = String(e);
    if (msg.includes('QUESTION_CONTENT_LOCKED')) return fail(409, 'QUESTION_CONTENT_LOCKED', 'Listedeki bir soru bir testte ya da öğrenci çalışmasında kullanılmış; geçmiş içerik değiştirilemez. Hiçbir soru değiştirilmedi.');
    throw e;
  }
  await audit(env.DB, user.id, null, 'CONTENT_PACKAGE_CORRECTED', 'content_package', 'corrections', { note, questions: rows.map((r) => r.id) });
  return json({ ok: true, corrected: rows.length, preview });
}
