/**
 * Soru görseli ekle (owner, 25 Dec 2026: "eksik görseller varsa görselleri üretebilirsin").
 * Some waiting questions refer to a table, map or figure that was never attached. The Super Admin uploads the drawn
 * image for such a question; the server hashes the bytes, stores them at the content-addressed sealed key the review
 * gate already trusts, attaches them as the stem image and bumps the question's revision. Only waiting (REVIEW/DRAFT)
 * questions take a new image: an approved question stays locked, exactly as the content editor already rules.
 */
import type { AuthUser, Env } from '../types';
import { audit, json, one, uuid } from './db';
import { mediaKey } from './content-package';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);

function imageType(b: Uint8Array): string | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  return null;
}
function pngSize(b: Uint8Array): [number, number] | null {
  if (b.length < 24) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return [v.getUint32(16), v.getUint32(20)];
}

export async function attachQuestionImage(request: Request, env: Env, user: AuthUser, questionId: string): Promise<Response> {
  if (user.role !== 'SUPER_ADMIN') return fail(403, 'SUPER_ADMIN_ONLY', 'Soru görselini yalnız Süper Admin ekleyebilir.');
  if (request.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Yalnız POST desteklenir.');
  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return fail(400, 'FILE_REQUIRED', 'Görsel dosyası gerekli.');
  const alt = String(form?.get('alt') || '').trim().slice(0, 500);
  if (alt.length < 3) return fail(400, 'ALT_REQUIRED', 'Görselin kısa açıklaması (alternatif metin) gerekli.');
  const bytes = new Uint8Array(await (file as File).arrayBuffer());
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) return fail(400, 'IMAGE_SIZE', 'Görsel 5 MB’den küçük olmalıdır.');
  const mime = imageType(bytes);
  if (!mime) return fail(400, 'IMAGE_TYPE', 'Yalnız PNG veya JPEG görsel eklenebilir.');
  const q = await one<any>(env.DB.prepare(`SELECT id,review_status,review_revision,copyright_status FROM question_bank WHERE id=?`).bind(questionId));
  if (!q) return fail(404, 'NOT_FOUND', 'Soru bulunamadı.');
  if (!['REVIEW', 'DRAFT'].includes(q.review_status)) return fail(409, 'QUESTION_CONTENT_LOCKED', 'Yalnız onay bekleyen soruya görsel eklenebilir.');
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(x => x.toString(16).padStart(2, '0')).join('');
  const dup = await one<any>(env.DB.prepare(`SELECT id FROM question_assets WHERE question_id=? AND asset_type='IMAGE' AND byte_sha256=?`).bind(questionId, sha));
  if (dup) return json({ ok: true, questionId, assetId: dup.id, reused: true });
  const key = mediaKey(sha);
  if (!(await env.FILES.head(key))) await env.FILES.put(key, bytes, { httpMetadata: { contentType: mime }, customMetadata: { sha256: sha, source: 'question-image-attach' } });
  const size = mime === 'image/png' ? pngSize(bytes) : null;
  const assetId = uuid('qa');
  const order = Number((await one<any>(env.DB.prepare(`SELECT COUNT(*) n FROM question_assets WHERE question_id=? AND asset_type='IMAGE'`).bind(questionId)))?.n || 0);
  const rights = ['OWNED', 'LICENSED', 'PUBLIC_DOMAIN'].includes(q.copyright_status) ? 'VERIFIED' : 'DECLARED';
  const upd = await env.DB.prepare(`UPDATE question_bank SET review_revision=review_revision+1,content_mode='MIXED',updated_at=CURRENT_TIMESTAMP WHERE id=? AND review_revision=? AND review_status IN ('REVIEW','DRAFT')`).bind(questionId, q.review_revision).run();
  if (Number(upd.meta?.changes || 0) !== 1) return fail(409, 'QUESTION_REVIEW_CHANGED', 'Soru bu sırada değişti; yeniden deneyin.');
  await env.DB.prepare(`INSERT INTO question_assets(id,question_id,asset_type,r2_key,external_url,title,approved,placement,option_label,sort_order,alt_text,mime_type,width,height,rights_status,byte_sha256,byte_size,sealed_at)
    VALUES(?,?,'IMAGE',?,NULL,NULL,1,'STEM',NULL,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)`).bind(assetId, questionId, key, order, alt, mime, size?.[0] ?? null, size?.[1] ?? null, rights, sha, bytes.length).run();
  await audit(env.DB, user.id, null, 'QUESTION_IMAGE_ATTACHED', 'question', questionId, { assetId, sha256: sha, bytes: bytes.length });
  return json({ ok: true, questionId, assetId, reused: false });
}
