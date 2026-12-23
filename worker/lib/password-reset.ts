import type { Env } from '../types';
import { json, one, uuid } from './db';

/**
 * Şifremi unuttum, e-posta ile (owner, 10 Dec 2026: "şifrelerini unuturlarsa şifremi unuttum kısmında … emailine mail
 * gelsin"; "şimdilik eposta ile ücretsiz yapalım"). The person writes their e-mail; if it belongs to a staff or parent
 * account a one-time link (30 minutes) is sent. The answer never says whether the address is registered. The new
 * password is set by the person; every session closes; tied accounts of the same person take it too.
 * Students have no e-mail: their school gives a new temporary password.
 * Sending (owner, 10 Dec 2026: "sadece cloudflare emaili kullanmamız daha doğru olur"): Cloudflare Email Service through
 * the Worker's EMAIL binding, from bildirim@anunex.com. A failed send tells the platform editors at once (once an hour per
 * reason) so a full quota is solved the same day; the screen always says the school can give a new password.
 */
const LINK_MINUTES = 30;
const PER_HOUR = 3;
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const SENT = 'E-posta adresiniz kayıtlıysa şifre yenileme bağlantısı gönderildi. Gelen kutunuzu (ve istenmeyen klasörünü) kontrol edin; bağlantı 30 dakika geçerlidir. Birkaç dakika içinde gelmezse okul yöneticinizden yeni şifre isteyin.';

async function sha256Hex(value: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const MAIL_FROM = { email: 'bildirim@anunex.com', name: 'ANUNEX' };
// Cloudflare is the provider; a Resend key, if one is ever set, is only a fallback when the binding is missing.
export function emailResetEnabled(env: Env) { return Boolean((env as any).EMAIL?.send || (env.RESEND_API_KEY && env.MAIL_FROM_ADDRESS)); }

async function deliver(env: Env, to: string, subject: string, text: string, html: string) {
  if ((env as any).EMAIL?.send) {
    try { await (env as any).EMAIL.send({ from: MAIL_FROM, to, subject, text, html }); return { ok: true as const }; }
    catch (e: any) { return { ok: false as const, code: String(e?.code || 'E_UNKNOWN') }; }
  }
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.MAIL_FROM_ADDRESS, to: [to], subject, text, html }) });
    return r.ok ? { ok: true as const } : { ok: false as const, code: `RESEND_${r.status}` };
  } catch { return { ok: false as const, code: 'RESEND_NETWORK' }; }
}

async function send(env: Env, to: string, name: string, link: string) {
  const text = [`Merhaba ${name},`, '', 'ANUNEX şifrenizi yenilemek için aşağıdaki bağlantıyı açın (30 dakika geçerli):', link, '', 'Bu isteği siz yapmadıysanız bu e-postayı yok sayın; şifreniz değişmez.'].join('\n');
  const html = `<p>Merhaba ${esc(name)},</p><p>ANUNEX şifrenizi yenilemek için aşağıdaki düğmeye basın. Bağlantı 30 dakika geçerlidir.</p><p><a href="${esc(link)}" style="display:inline-block;padding:10px 18px;background:#3346d3;color:#fff;border-radius:8px;text-decoration:none">Şifremi yenile</a></p><p style="color:#5d6675">Bu isteği siz yapmadıysanız bu e-postayı yok sayın; şifreniz değişmez.</p>`;
  return deliver(env, to, 'ANUNEX şifre yenileme', text, html);
}

const WHY: Record<string, string> = {
  E_DAILY_LIMIT_EXCEEDED: 'Cloudflare günlük e-posta kotası doldu. Cloudflare → Email Service → Limits sayfasından limit artışı isteyin.',
  E_RATE_LIMIT_EXCEEDED: 'Cloudflare kısa süreli gönderim sınırına takıldı; birkaç dakika sonra düzelir.',
  E_SENDER_DOMAIN_NOT_AVAILABLE: 'anunex.com Cloudflare Email Sending’e eklenmemiş ya da etkin değil.',
  E_SENDER_DOMAIN_NOT_CONFIGURED: 'anunex.com için Email Sending ayarı yok (Compute → Email Service → Email Sending → Onboard Domain).',
  E_EMAIL_SENDING_NOT_READY: 'anunex.com’un e-posta kurulumu henüz bitmemiş; biraz sonra tekrar denenir.',
  E_ACCOUNT_SUSPENDED: 'Cloudflare hesabın e-posta gönderimini durdurmuş; Cloudflare panelinden nedenine bakın.',
  E_RECIPIENT_PLAN_RESTRICTED: 'Cloudflare planı yalnız doğrulanmış adreslere izin veriyor (Workers Paid gerekiyor).',
};

/** A send that failed: the Super Admins hear it at once, at most once an hour for the same reason. */
async function alertEditors(env: Env, code: string) {
  const fresh = await one<any>(env.DB.prepare(`SELECT 1 x FROM notifications WHERE type='EMAIL_SEND_FAILED' AND entity_id=? AND created_at>=datetime('now','-1 hour') LIMIT 1`).bind(code));
  if (fresh) return;
  const admins = await (await import('./db')).all<any>(env.DB.prepare(`SELECT id FROM users WHERE role='SUPER_ADMIN' AND active=1 AND id NOT LIKE 'svc-%'`));
  if (!admins.length) return;
  await env.DB.batch(admins.map((a) => env.DB.prepare(`INSERT INTO notifications (id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES (?,?,NULL,'EMAIL_SEND_FAILED',?,?,NULL,'email_send',?)`)
    .bind(uuid('ntf'), a.id, 'Şifre yenileme e-postası gönderilemedi', `${WHY[code] || 'E-posta servisi hata verdi.'} (kod: ${code})`, code)));
}

async function requestLink(request: Request, env: Env) {
  const body = await request.json<{ email?: string; turnstileToken?: string }>().catch(() => ({} as any));
  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, 'EMAIL_INVALID', 'Geçerli bir e-posta adresi yazın.');
  const auth = await import('./auth');
  const t = await auth.verifyTurnstile(env, body.turnstileToken, request.headers.get('CF-Connecting-IP'));
  if (!t.ok) return fail(400, t.error || 'TURNSTILE_FAILED', 'Robot doğrulaması başarısız.');
  if (!emailResetEnabled(env)) return fail(503, 'EMAIL_RESET_OFF', 'E-posta ile şifre yenileme henüz açık değil. Kurum yöneticinizden yeni şifre isteyin.');
  const u = await one<any>(env.DB.prepare(`SELECT id,display_name,email FROM users WHERE lower(email)=? AND active=1 AND role IN ('INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER','PARENT') LIMIT 1`).bind(email));
  if (!u || auth.isServiceAccountId(u.id)) return json({ ok: true, message: SENT });
  const recent = await one<any>(env.DB.prepare(`SELECT count(*) n FROM password_reset_tokens WHERE user_id=? AND created_at>=datetime('now','-1 hour')`).bind(u.id));
  if ((recent?.n || 0) >= PER_HOUR) return json({ ok: true, message: SENT });
  const raw = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const expires = new Date(Date.now() + LINK_MINUTES * 60000).toISOString();
  await env.DB.prepare(`INSERT INTO password_reset_tokens (id,user_id,token_hash,expires_at) VALUES (?,?,?,?)`).bind(uuid('prt'), u.id, await sha256Hex(raw), expires).run();
  const link = `${new URL(request.url).origin}/sifre-yenile#${raw}`;
  const sent = await send(env, u.email, u.display_name || '', link);
  if (!sent.ok) await alertEditors(env, sent.code);
  await env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,NULL,'PASSWORD_RESET_LINK','user',?,?)`).bind(uuid('aud'), u.id, u.id, JSON.stringify({ sent: sent.ok, code: sent.ok ? null : sent.code })).run();
  return json({ ok: true, message: SENT });
}

async function useLink(request: Request, env: Env) {
  const body = await request.json<{ token?: string; newPassword?: string }>().catch(() => ({} as any));
  const raw = String(body.token || '').trim(), pw = String(body.newPassword || '');
  if (pw.length < 8) return fail(400, 'PASSWORD_TOO_SHORT', 'Yeni şifre en az 8 karakter olmalıdır.');
  if (!/^[0-9a-f]{64}$/.test(raw)) return fail(400, 'LINK_INVALID', 'Bağlantı geçersiz ya da süresi dolmuş. Yeniden isteyin.');
  const hash = await sha256Hex(raw);
  const row = await one<any>(env.DB.prepare(`SELECT t.id,t.user_id,t.expires_at,t.used_at,u.active FROM password_reset_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=?`).bind(hash));
  if (!row || row.used_at || !row.active || new Date(row.expires_at).getTime() <= Date.now()) return fail(400, 'LINK_INVALID', 'Bağlantı geçersiz ya da süresi dolmuş. Yeniden isteyin.');
  const used = await env.DB.prepare(`UPDATE password_reset_tokens SET used_at=CURRENT_TIMESTAMP WHERE id=? AND used_at IS NULL`).bind(row.id).run();
  if (!used.meta?.changes) return fail(400, 'LINK_INVALID', 'Bağlantı geçersiz ya da süresi dolmuş. Yeniden isteyin.');
  const { hashPassword } = await import('./auth');
  const h = await hashPassword(pw);
  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET password_hash=?,password_salt=?,password_iterations=?,password_algo='PBKDF2-SHA256-v1',must_change_password=0,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(h.hash, h.salt, h.iterations, row.user_id),
    env.DB.prepare(`UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL`).bind(row.user_id),
    env.DB.prepare(`UPDATE password_reset_tokens SET used_at=CURRENT_TIMESTAMP WHERE user_id=? AND used_at IS NULL`).bind(row.user_id),
    env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,NULL,'PASSWORD_RESET_BY_EMAIL','user',?,'{}')`).bind(uuid('aud'), row.user_id, row.user_id),
  ]);
  await (await import('./person-links')).syncPersonPassword(env, row.user_id, true);
  return json({ ok: true, message: 'Şifreniz yenilendi. Yeni şifrenizle giriş yapabilirsiniz.' });
}

/**
 * Owner (10 Dec 2026, "bunun için en doğru yolu yap"): when a school gives someone a new temporary password, the person is
 * told on every account they have (a person tied to several schools learns that school X reset it) and, if an e-mail is
 * on file, by e-mail too, so a reset nobody asked for is noticed. No other school learns anything.
 */
export async function noticeStaffReset(env: Env, userId: string, schoolName: string) {
  const { linkedUserIds } = await import('./person-links');
  const ids = [userId, ...(await linkedUserIds(env, userId))];
  const rows = await (await import('./db')).all<any>(env.DB.prepare(`SELECT id,institution_id,email,display_name FROM users WHERE id IN (${ids.map(() => '?').join(',')}) AND active=1`).bind(...ids));
  const body = `${schoolName} yönetimi şifrenizi sıfırladı ve size yeni geçici şifre verdi. Bu isteği siz yapmadıysanız hemen ${schoolName} ile görüşün.`;
  if (rows.length) await env.DB.batch(rows.map((r) => env.DB.prepare(`INSERT INTO notifications (id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES (?,?,?,'PASSWORD_RESET_NOTICE','Şifreniz sıfırlandı',?,NULL,'user',?)`).bind(uuid('ntf'), r.id, r.institution_id, body, userId)));
  const email = rows.find((r) => r.email)?.email;
  if (!email || !emailResetEnabled(env)) return;
  const name = rows[0]?.display_name || '';
  const text = [`Merhaba ${name},`, '', body, '', 'Yeni geçici şifreyle ilk girişte kendi şifrenizi belirleyeceksiniz.'].join('\n');
  const r = await deliver(env, email, 'ANUNEX şifreniz sıfırlandı', text, text.split('\n').map((l) => `<p>${esc(l)}</p>`).join(''));
  if (!r.ok) await alertEditors(env, r.code);
}

export async function handlePasswordReset(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== '/api/auth/forgot' && url.pathname !== '/api/auth/reset') return null;
  if (request.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
  if (request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği ANUNEX üzerinden başlatın.');
  return url.pathname === '/api/auth/forgot' ? requestLink(request, env) : useLink(request, env);
}
