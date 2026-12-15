import type { AuthUser, Env } from '../types';
import { all, json, one, uuid } from './db';

/**
 * Öğretmen hesapları (owner, 10 Dec 2026): "kullanıcı adı veli için de öğretmen için de telefon numarası olsun ya da
 * mail adresleri olsun"; "öğretmen için telefon zorunlu olsun". The manager writes only name, mobile phone, an optional
 * e-mail and the role. The system makes a fallback user name and a temporary password, returned once for a printed card;
 * the teacher signs in with the phone (or e-mail, or the user name) and sets their own password at the first sign-in.
 * The manager can give a forgotten password a new temporary one. Nothing about TC or students is asked here.
 */
const ROLES_BY_ACTOR: Record<string, string[]> = { SUPER_ADMIN: ['INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER'], INSTITUTION_MANAGER: ['TEACHER', 'GUIDANCE_TEACHER'] };
const STAFF = ['INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER'];
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);

/** A Turkish mobile number in any common spelling → "05XXXXXXXXX"; anything else → null. */
export function normalizeMobile(value: unknown): string | null {
  let d = String(value ?? '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('90')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d.length === 10 && d.startsWith('5') ? `0${d}` : null;
}

/** The last ten digits of a stored phone, written in SQL so phones saved in older spellings still match. */
export const PHONE_DIGITS_SQL = (col: string) => `substr(replace(replace(replace(replace(replace(replace(coalesce(${col},''),' ',''),'-',''),'(',''),')',''),'+',''),'.',''),-10)`;

const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u' };
export function nameSlug(name: string): string {
  return name.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, (c) => TR[c] || c).normalize('NFKD').replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 30) || 'ogretmen';
}

export function roleFromText(value: unknown): string {
  const v = String(value ?? '').trim().toLocaleLowerCase('tr-TR');
  if (!v || /öğretmen|ogretmen|branş|brans/.test(v) && !/rehber/.test(v)) return 'TEACHER';
  if (/rehber/.test(v)) return 'GUIDANCE_TEACHER';
  if (/yönetici|yonetici|müdür|mudur/.test(v)) return 'INSTITUTION_MANAGER';
  return String(value).trim().toUpperCase();
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Row = { displayName?: string; phone?: string; email?: string; role?: string };
type Planned = { row: number; displayName: string; phone: string; email: string | null; role: string; username: string; owner?: { id: string; institution_id: string | null } };

async function institutionFor(env: Env, actor: AuthUser, requested: unknown) {
  const id = actor.role === 'SUPER_ADMIN' ? String(requested || '') : String(actor.institution_id || '');
  if (!id) return null;
  return one<any>(env.DB.prepare('SELECT id,name,code FROM institutions WHERE id=?').bind(id));
}

async function plan(env: Env, actor: AuthUser, institution: any, rows: Row[], invite: boolean) {
  const allowed = ROLES_BY_ACTOR[actor.role] || [];
  const prefix = String(institution.code || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '') || 'anx';
  const ok: Planned[] = [];
  const problems: Array<{ row: number; name: string; message: string }> = [];
  const phones = new Set<string>(), emails = new Set<string>(), names = new Set<string>();
  for (const [i, r] of rows.entries()) {
    const n = i + 1, displayName = String(r.displayName || '').replace(/\s+/g, ' ').trim();
    const phone = normalizeMobile(r.phone), email = String(r.email || '').trim().toLowerCase() || null, role = roleFromText(r.role);
    if (!displayName) { problems.push({ row: n, name: '', message: 'Ad soyad yazılmamış.' }); continue; }
    if (!phone) { problems.push({ row: n, name: displayName, message: 'Cep telefonu eksik ya da hatalı (05xx xxx xx xx).' }); continue; }
    if (!allowed.includes(role)) { problems.push({ row: n, name: displayName, message: 'Rol "Öğretmen" ya da "Rehber öğretmen" olmalı.' }); continue; }
    if (email && !EMAIL.test(email)) { problems.push({ row: n, name: displayName, message: 'E-posta adresi hatalı; boş bırakabilirsiniz.' }); continue; }
    if (phones.has(phone)) { problems.push({ row: n, name: displayName, message: 'Bu telefon dosyada iki kez yazılmış.' }); continue; }
    if (email && emails.has(email)) { problems.push({ row: n, name: displayName, message: 'Bu e-posta dosyada iki kez yazılmış.' }); continue; }
    const same = await all<any>(env.DB.prepare(`SELECT id,institution_id FROM users WHERE role IN ('INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER') AND ${PHONE_DIGITS_SQL('phone')}=? LIMIT 5`).bind(phone.slice(1)));
    if (same.some((u) => u.institution_id === institution.id)) { problems.push({ row: n, name: displayName, message: 'Bu telefonla kurumunuzda zaten bir hesap var.' }); continue; }
    // Owner (10 Dec 2026, tek kişi çok kurum): a phone that is already someone's account elsewhere → an invitation
    const owner = await (await import('./person-links')).ownerOfPhone(env, phone, institution.id, role);
    if (owner?.ambiguous) { problems.push({ row: n, name: displayName, message: 'Bu telefon birden çok hesapta kayıtlı; ANUNEX’e bildirin.' }); continue; }
    // callers that do not offer the invitation (the first version of this endpoint) keep the old answer
    if (owner && !invite) { problems.push({ row: n, name: displayName, message: 'Bu telefon başka bir kurumda kayıtlı; kişiye davet göndermek için ekrandan ekleyin.' }); continue; }
    if (email && await one(env.DB.prepare('SELECT id FROM users WHERE lower(email)=lower(?) LIMIT 1').bind(email))) { problems.push({ row: n, name: displayName, message: 'Bu e-posta başka bir hesapta kullanılıyor; boş bırakabilirsiniz.' }); continue; }
    phones.add(phone); if (email) emails.add(email);
    const base = `${prefix}-${nameSlug(displayName)}`;
    let username = base;
    for (let k = 2; names.has(username) || await one(env.DB.prepare('SELECT id FROM users WHERE lower(username)=lower(?) LIMIT 1').bind(username)); k++) username = `${base}${k}`;
    names.add(username);
    ok.push({ row: n, displayName, phone, email, role, username, ...(owner ? { owner: { id: owner.id, institution_id: owner.institution_id } } : {}) });
  }
  return { ok, problems };
}

async function createAccounts(request: Request, env: Env, actor: AuthUser) {
  const body = await request.json<{ institutionId?: string; rows?: Row[]; preview?: boolean; invite?: boolean }>().catch(() => ({} as any));
  const institution = await institutionFor(env, actor, body.institutionId);
  if (!institution) return fail(400, 'INSTITUTION_REQUIRED', 'Kurum seçilmelidir.');
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 300) : [];
  if (!rows.length) return fail(400, 'ROWS_REQUIRED', 'En az bir öğretmen satırı gerekli.');
  const { ok, problems } = await plan(env, actor, institution, rows, body.invite === true);
  if (body.preview) return json({ ok: true, preview: true, toCreate: ok.length, rows: ok.map(({ owner, ...r }) => ({ ...r, invite: Boolean(owner) })), problems });
  const { hashPassword } = await import('./auth');
  const { generateTemporaryPassword } = await import('./account-notifications');
  const { inviteStatements } = await import('./person-links');
  const created: Array<Planned & { id: string; password: string | null }> = [];
  const st: D1PreparedStatement[] = [];
  for (const p of ok) {
    // an invited person keeps their own password: the new account gets one nobody knows until they accept
    const id = uuid('usr'), password = p.owner ? null : generateTemporaryPassword(), h = await hashPassword(password || crypto.randomUUID() + crypto.randomUUID());
    st.push(env.DB.prepare(`INSERT INTO users (id,institution_id,role,display_name,email,phone,username,password_hash,password_salt,password_iterations,password_algo,must_change_password,active) VALUES (?,?,?,?,?,?,?,?,?,?,'PBKDF2-SHA256-v1',1,1)`)
      .bind(id, institution.id, p.role, p.displayName, p.email, p.phone, p.username, h.hash, h.salt, h.iterations));
    st.push(env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'USER_CREATED','user',?,?)`)
      .bind(uuid('aud'), actor.id, institution.id, id, JSON.stringify({ role: p.role, source: 'STAFF_PHONE' })));
    if (p.owner) st.push(...inviteStatements(env, { newUserId: id, ownerUserId: p.owner.id, ownerInstitutionId: p.owner.institution_id, institutionId: institution.id, institutionName: institution.name, role: p.role, actorId: actor.id }));
    created.push({ ...p, id, password });
  }
  if (st.length) await env.DB.batch(st);
  return json({ ok: true, institution: institution.name, created: created.map((c) => ({ id: c.id, row: c.row, displayName: c.displayName, role: c.role, phone: c.phone, email: c.email, username: c.username, password: c.password, invite: Boolean(c.owner) })), problems }, created.length ? 201 : 200);
}

async function resetPassword(env: Env, actor: AuthUser, userId: string) {
  const target = await one<any>(env.DB.prepare('SELECT u.id,u.institution_id,u.role,u.display_name,u.phone,u.email,u.username,i.name institution FROM users u LEFT JOIN institutions i ON i.id=u.institution_id WHERE u.id=?').bind(userId));
  if (!target || !STAFF.includes(target.role) || !(ROLES_BY_ACTOR[actor.role] || []).includes(target.role)) return fail(404, 'NOT_FOUND', 'Öğretmen bulunamadı.');
  if (actor.role !== 'SUPER_ADMIN' && target.institution_id !== actor.institution_id) return fail(404, 'NOT_FOUND', 'Öğretmen bulunamadı.');
  if (target.id === actor.id) return fail(400, 'SELF_RESET', 'Kendi şifrenizi Profil ekranından değiştirin.');
  const { hashPassword } = await import('./auth');
  const { generateTemporaryPassword } = await import('./account-notifications');
  const password = generateTemporaryPassword(), h = await hashPassword(password);
  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET password_hash=?,password_salt=?,password_iterations=?,password_algo='PBKDF2-SHA256-v1',must_change_password=1,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(h.hash, h.salt, h.iterations, target.id),
    env.DB.prepare('UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL').bind(target.id),
    env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'STAFF_PASSWORD_RESET','user',?,?)`).bind(uuid('aud'), actor.id, target.institution_id, target.id, JSON.stringify({ role: target.role })),
  ]);
  await (await import('./person-links')).syncPersonPassword(env, target.id, true);
  await (await import('./password-reset')).noticeStaffReset(env, target.id, target.institution || 'Okul');
  return json({ ok: true, card: { institution: target.institution, displayName: target.display_name, role: target.role, phone: target.phone, email: target.email, username: target.username, password } });
}

async function staffTarget(env: Env, actor: AuthUser, userId: string) {
  const target = await one<any>(env.DB.prepare('SELECT u.id,u.institution_id,u.role,u.display_name,u.phone,u.email,u.username,u.removed_at FROM users u WHERE u.id=?').bind(userId));
  if (!target || target.removed_at || !STAFF.includes(target.role) || !(ROLES_BY_ACTOR[actor.role] || []).includes(target.role)) return null;
  if (actor.role !== 'SUPER_ADMIN' && target.institution_id !== actor.institution_id) return null;
  return target;
}

/** Owner (15 Dec 2026): "öğretmeni yanlış kayıt etmiş olabilirler … düzenle" — name, mobile, e-mail and duty. */
async function editStaff(request: Request, env: Env, actor: AuthUser, userId: string) {
  const target = await staffTarget(env, actor, userId);
  if (!target) return fail(404, 'NOT_FOUND', 'Öğretmen bulunamadı.');
  const body = await request.json<any>().catch(() => ({}));
  const displayName = String(body.displayName ?? target.display_name).replace(/\s+/g, ' ').trim();
  const phone = normalizeMobile(body.phone ?? target.phone);
  const email = String(body.email ?? target.email ?? '').trim().toLowerCase() || null;
  const role = body.role ? roleFromText(body.role) : target.role;
  if (!displayName || displayName.length > 120) return fail(400, 'VALIDATION_ERROR', 'Ad soyad yazılmalı.');
  if (!phone) return fail(400, 'VALIDATION_ERROR', 'Cep telefonu 05 ile başlayan 11 hane olmalı.');
  if (email && !EMAIL.test(email)) return fail(400, 'VALIDATION_ERROR', 'E-posta adresi hatalı; boş bırakabilirsiniz.');
  if (!(ROLES_BY_ACTOR[actor.role] || []).includes(role)) return fail(400, 'VALIDATION_ERROR', 'Görev "Öğretmen" ya da "Rehber öğretmen" olmalı.');
  if (target.id === actor.id && role !== target.role) return fail(400, 'SELF_ROLE', 'Kendi görevinizi değiştiremezsiniz.');
  const samePhone = await one<any>(env.DB.prepare(`SELECT id FROM users WHERE id<>? AND removed_at IS NULL AND role IN ('INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER') AND ${PHONE_DIGITS_SQL('phone')}=? LIMIT 1`).bind(target.id, phone.slice(1)));
  if (samePhone) return fail(409, 'PHONE_EXISTS', 'Bu telefon başka bir hesapta kayıtlı.');
  if (email && await one(env.DB.prepare('SELECT id FROM users WHERE id<>? AND lower(email)=lower(?) LIMIT 1').bind(target.id, email))) return fail(409, 'EMAIL_EXISTS', 'Bu e-posta başka bir hesapta kullanılıyor.');
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET display_name=?,phone=?,email=?,role=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(displayName, phone, email, role, target.id),
    env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'STAFF_EDITED','user',?,?)`).bind(uuid('aud'), actor.id, target.institution_id, target.id, JSON.stringify({ before: { displayName: target.display_name, phone: target.phone, email: target.email, role: target.role }, after: { displayName, phone, email, role } })),
  ]);
  return json({ ok: true, user: { id: target.id, displayName, phone, email, role } });
}

/** Owner (15 Dec 2026): "sil" — the account leaves the lists and cannot sign in; everything it recorded stays. */
async function removeStaff(env: Env, actor: AuthUser, userId: string) {
  const target = await staffTarget(env, actor, userId);
  if (!target) return fail(404, 'NOT_FOUND', 'Öğretmen bulunamadı.');
  if (target.id === actor.id) return fail(400, 'SELF_REMOVE', 'Kendi hesabınızı silemezsiniz.');
  const tag = target.id.slice(-6);
  await env.DB.batch([
    // the phone, e-mail and user name are freed so the right person can be added again with them
    env.DB.prepare(`UPDATE users SET active=0,removed_at=CURRENT_TIMESTAMP,phone=NULL,email=NULL,username=CASE WHEN username IS NULL THEN NULL ELSE username||'.silindi.'||? END,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(tag, target.id),
    env.DB.prepare('UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL').bind(target.id),
    env.DB.prepare('UPDATE teacher_assignments SET active=0 WHERE user_id=? AND active=1').bind(target.id),
    env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'STAFF_REMOVED','user',?,?)`).bind(uuid('aud'), actor.id, target.institution_id, target.id, JSON.stringify({ displayName: target.display_name, phone: target.phone, email: target.email, username: target.username, role: target.role })),
  ]);
  return json({ ok: true, removed: target.id });
}

export async function handleStaffAccounts(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/staff-accounts')) return null;
  const { getAuthUser } = await import('./auth');
  const actor = await getAuthUser(env, request);
  if (!actor) return fail(401, 'UNAUTHENTICATED', 'Oturum açmanız gerekiyor.');
  if (!ROLES_BY_ACTOR[actor.role]) return fail(403, 'FORBIDDEN', 'Öğretmen hesaplarını kurum yöneticisi açar.');
  if (request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği ANUNEX üzerinden başlatın.');
  const one_ = url.pathname.match(/^\/api\/staff-accounts\/([A-Za-z0-9_-]{3,80})$/);
  if (one_ && request.method === 'PATCH') return editStaff(request, env, actor, one_[1]);
  if (one_ && request.method === 'DELETE') return removeStaff(env, actor, one_[1]);
  if (request.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
  if (url.pathname === '/api/staff-accounts') return createAccounts(request, env, actor);
  const m = url.pathname.match(/^\/api\/staff-accounts\/([A-Za-z0-9_-]{3,80})\/reset-password$/);
  if (m) return resetPassword(env, actor, m[1]);
  return fail(404, 'NOT_FOUND', 'Yol bulunamadı.');
}
