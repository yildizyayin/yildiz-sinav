/**
 * Onay önerisi listesi (owner, 30 Nov 2026: "Sen incele, ben toplu onaylayım" → "Önerilen listeyi seç").
 *
 * The reviewer's recommendation arrives as a file of package question codes (FB511-01 …). This endpoint only
 * translates those codes into question ids and says which of them still wait for review. It never changes a
 * question: the owner still opens each group in the review list and approves it with the unchanged batch review,
 * so every approval goes through the single-question gate and is recorded in the owner's name.
 */
import type { AuthUser, Env } from '../types';
import { all, json } from './db';

export const APPROVAL_LIST_MAX = 3000;
const CHUNK = 90;
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);

export async function resolveApprovalList(request: Request, env: Env, user: AuthUser): Promise<Response> {
  if (user.role !== 'SUPER_ADMIN') return fail(403, 'SUPER_ADMIN_ONLY', 'Onay listesini yalnız Süper Admin açar.');
  if (request.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Yalnız POST desteklenir.');
  const body: any = await request.json().catch(() => null);
  const raw = Array.isArray(body?.externalIds) ? body.externalIds : null;
  if (!raw || !raw.length) return fail(400, 'LIST_REQUIRED', 'Listede soru kodu bulunamadı.');
  if (raw.length > APPROVAL_LIST_MAX) return fail(400, 'LIST_TOO_LONG', `Bir listede en çok ${APPROVAL_LIST_MAX} soru olabilir.`);
  const codes = raw.map((v: unknown) => (typeof v === 'string' ? v.trim() : ''));
  if (codes.some((c: string) => !c || c.length > 40) || new Set(codes).size !== codes.length) return fail(400, 'LIST_INVALID', 'Soru kodları geçersiz ya da tekrarlı.');
  const found = new Map<string, { id: string; status: string }>();
  for (let i = 0; i < codes.length; i += CHUNK) {
    const part = codes.slice(i, i + CHUNK);
    const rows = await all<any>(env.DB.prepare(`SELECT c.external_id e,q.id,q.review_status s FROM content_package_items c JOIN question_bank q ON q.id=c.question_id WHERE c.external_id IN (${part.map(() => '?').join(',')})`).bind(...part));
    for (const r of rows) found.set(r.e, { id: r.id, status: r.s });
  }
  const questionIds: string[] = [], missing: string[] = [], notInReview: Array<{ externalId: string; status: string }> = [];
  let approved = 0;
  for (const code of codes) {
    const hit = found.get(code);
    if (!hit) missing.push(code);
    else if (hit.status === 'REVIEW') questionIds.push(hit.id);
    else { if (hit.status === 'APPROVED') approved++; notInReview.push({ externalId: code, status: hit.status }); }
  }
  return json({ ok: true, requested: codes.length, questionIds, approved, missing: missing.slice(0, 50), missingCount: missing.length, notInReview: notInReview.slice(0, 50), notInReviewCount: notInReview.length });
}
