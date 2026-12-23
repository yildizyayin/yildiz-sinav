import type { AuthUser, Env } from '../types';
import { all, json, one, uuid } from './db';
import { PHONE_DIGITS_SQL, normalizeMobile } from './staff-accounts';

/**
 * Tek kişi, çok kurum (owner, 10 Dec 2026). Every institution role is still its own account (the existing rules of who
 * sees what stay untouched); accounts of one person are tied in person_links and share one password. The person signs
 * in once and switches between "A Okulu · Öğretmen", "B Kursu · Öğretmen", "A Okulu · Veli" from the top bar.
 * An institution adding a phone that is already someone's account only invites; the owner accepts after signing in.
 * Students are not tied here (no phone); their "kurum ekle" code is a later step.
 */
const fail = (status: number, code: string, message: string) => json({ ok: false, error: { code, message } }, status);
const ROLE_TR: Record<string, string> = { INSTITUTION_MANAGER: 'Kurum yöneticisi', TEACHER: 'Öğretmen', GUIDANCE_TEACHER: 'Rehber öğretmen', PARENT: 'Veli', STUDENT: 'Öğrenci' };

// Sign-in and password changes must never fail because of this feature (a database without the table: no links).
const quiet = async <T>(f: () => Promise<T>, fallback: T): Promise<T> => { try { return await f(); } catch (e) { if (/no such table: person_link/.test(String((e as any)?.message || e))) return fallback; throw e; } };

export async function personOf(env: Env, userId: string): Promise<string | null> {
  return quiet(async () => (await one<any>(env.DB.prepare('SELECT person_id FROM person_links WHERE user_id=?').bind(userId)))?.person_id ?? null, null);
}

/** The person's other active accounts (never the given one). */
export async function linkedUserIds(env: Env, userId: string): Promise<string[]> {
  const pid = await personOf(env, userId);
  if (!pid) return [];
  return (await all<any>(env.DB.prepare(`SELECT l.user_id FROM person_links l JOIN users u ON u.id=l.user_id WHERE l.person_id=? AND l.user_id<>? AND u.active=1`).bind(pid, userId))).map((r) => r.user_id);
}

/** After any password write: the person's other accounts take the same password (one person, one password). */
export async function syncPersonPassword(env: Env, userId: string, revokeSessions = false): Promise<void> {
  const others = await linkedUserIds(env, userId);
  if (!others.length) return;
  const st: D1PreparedStatement[] = [];
  for (const id of others) {
    st.push(env.DB.prepare(`UPDATE users SET password_hash=s.password_hash,password_salt=s.password_salt,password_iterations=s.password_iterations,password_algo=s.password_algo,must_change_password=s.must_change_password,updated_at=CURRENT_TIMESTAMP
      FROM (SELECT password_hash,password_salt,password_iterations,password_algo,must_change_password FROM users WHERE id=?) s WHERE users.id=?`).bind(userId, id));
    if (revokeSessions) st.push(env.DB.prepare('UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL').bind(id));
  }
  await env.DB.batch(st);
}

/**
 * Sign-in by phone: when the password fits several accounts and they are all one person, sign in to the one used last.
 * Accounts that are not tied stay ambiguous (A047: the phone alone never decides).
 */
export async function pickLinkedAccount(env: Env, fits: any[]): Promise<any | null> {
  if (fits.length < 2) return fits[0] || null;
  const people = await quiet(() => all<any>(env.DB.prepare(`SELECT user_id,person_id,last_used_at FROM person_links WHERE user_id IN (${fits.map(() => '?').join(',')})`).bind(...fits.map((f) => f.id))), [] as any[]);
  if (people.length !== fits.length || new Set(people.map((p) => p.person_id)).size !== 1) return null;
  const last = people.slice().sort((a, b) => String(b.last_used_at || '').localeCompare(String(a.last_used_at || '')))[0];
  return fits.find((f) => f.id === last.user_id) || fits[0];
}

export async function markUsed(env: Env, userId: string) {
  await quiet(() => env.DB.prepare(`UPDATE person_links SET last_used_at=strftime('%Y-%m-%d %H:%M:%f','now') WHERE user_id=?`).bind(userId).run(), null);
}

/** An active account with this phone outside the given institution+role: the person a new account must be tied to. */
export async function ownerOfPhone(env: Env, phone: string | null, institutionId: string, role: string): Promise<any | null> {
  const mobile = normalizeMobile(phone);
  if (!mobile) return null;
  const rows = await all<any>(env.DB.prepare(`SELECT u.id,u.institution_id,u.role,u.display_name,(SELECT person_id FROM person_links WHERE user_id=u.id) person_id FROM users u
    WHERE u.active=1 AND u.role IN ('INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER','PARENT') AND ${PHONE_DIGITS_SQL('u.phone')}=? ORDER BY u.created_at LIMIT 10`).bind(mobile.slice(1)));
  const others = rows.filter((r) => !(r.institution_id === institutionId && r.role === role));
  if (!others.length) return null;
  // already one person → that person; else one account; several untied accounts → no guess (ask ANUNEX)
  const pids = new Set(others.map((r) => r.person_id).filter(Boolean));
  if (pids.size === 1 && others.every((r) => r.person_id)) return others[0];
  return others.length === 1 ? others[0] : { ambiguous: true };
}

/** The new account waits with an unusable password; the owner of the phone is told and decides. */
export function inviteStatements(env: Env, a: { newUserId: string; ownerUserId: string; ownerInstitutionId: string | null; institutionId: string; institutionName: string; role: string; actorId: string }): D1PreparedStatement[] {
  const id = uuid('pli');
  return [
    env.DB.prepare(`INSERT INTO person_link_invites (id,new_user_id,owner_user_id,institution_id,role,created_by) VALUES (?,?,?,?,?,?)`).bind(id, a.newUserId, a.ownerUserId, a.institutionId, a.role, a.actorId),
    env.DB.prepare(`INSERT INTO notifications (id,recipient_user_id,institution_id,type,title,body,action_url,entity_type,entity_id) VALUES (?,?,?,?,?,?,?,?,?)`)
      .bind(uuid('ntf'), a.ownerUserId, a.ownerInstitutionId, 'PERSON_LINK_INVITE', `${a.institutionName} sizi ekledi`, `${a.institutionName} sizi ${ROLE_TR[a.role] || a.role} olarak ekledi. Kabul ederseniz aynı telefon ve şifreyle bu kuruma da girersiniz.`, '/', 'person_link_invite', id),
  ];
}

async function accountsOf(env: Env, user: AuthUser) {
  const pid = await personOf(env, user.id);
  const ids = pid ? (await all<any>(env.DB.prepare('SELECT user_id FROM person_links WHERE person_id=?').bind(pid))).map((r) => r.user_id) : [user.id];
  const rows = await all<any>(env.DB.prepare(`SELECT u.id,u.role,u.institution_id,i.name institution,i.status institution_status FROM users u LEFT JOIN institutions i ON i.id=u.institution_id
    WHERE u.id IN (${ids.map(() => '?').join(',')}) AND u.active=1 ORDER BY i.name,u.role`).bind(...ids));
  return rows.filter((r) => r.id === user.id || r.institution_status !== 'PASSIVE').map((r) => ({ userId: r.id, role: r.role, roleLabel: ROLE_TR[r.role] || r.role, institution: r.institution || 'ANUNEX', current: r.id === user.id }));
}

async function invitesFor(env: Env, user: AuthUser) {
  const pid = await personOf(env, user.id);
  const ids = pid ? (await all<any>(env.DB.prepare('SELECT user_id FROM person_links WHERE person_id=?').bind(pid))).map((r) => r.user_id) : [user.id];
  return (await all<any>(env.DB.prepare(`SELECT v.id,v.role,i.name institution,v.created_at FROM person_link_invites v JOIN institutions i ON i.id=v.institution_id JOIN users n ON n.id=v.new_user_id
    WHERE v.status='PENDING' AND n.active=1 AND v.owner_user_id IN (${ids.map(() => '?').join(',')}) ORDER BY v.created_at`).bind(...ids))).map((v) => ({ ...v, roleLabel: ROLE_TR[v.role] || v.role }));
}

async function decide(env: Env, user: AuthUser, inviteId: string, accept: boolean) {
  const v = await one<any>(env.DB.prepare(`SELECT * FROM person_link_invites WHERE id=? AND status='PENDING'`).bind(inviteId));
  const mine = v && (v.owner_user_id === user.id || (await linkedUserIds(env, user.id)).includes(v.owner_user_id));
  if (!v || !mine) return fail(404, 'INVITE_NOT_FOUND', 'Davet bulunamadı ya da yanıtlandı.');
  if (!accept) {
    await env.DB.batch([
      env.DB.prepare(`UPDATE person_link_invites SET status='DECLINED',decided_at=CURRENT_TIMESTAMP WHERE id=?`).bind(v.id),
      env.DB.prepare(`UPDATE users SET active=0,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(v.new_user_id),
      env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'PERSON_LINK_DECLINED','user',?,'{}')`).bind(uuid('aud'), user.id, v.institution_id, v.new_user_id),
    ]);
    return json({ ok: true, status: 'DECLINED' });
  }
  const pid = (await personOf(env, v.owner_user_id)) || v.owner_user_id;
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO person_links (user_id,person_id,last_used_at) VALUES (?,?,strftime('%Y-%m-%d %H:%M:%f','now')) ON CONFLICT(user_id) DO NOTHING`).bind(v.owner_user_id, pid),
    env.DB.prepare(`INSERT INTO person_links (user_id,person_id) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET person_id=excluded.person_id`).bind(v.new_user_id, pid),
    env.DB.prepare(`UPDATE person_link_invites SET status='ACCEPTED',decided_at=CURRENT_TIMESTAMP WHERE id=?`).bind(v.id),
    env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'PERSON_LINK_ACCEPTED','user',?,'{}')`).bind(uuid('aud'), user.id, v.institution_id, v.new_user_id),
  ]);
  await syncPersonPassword(env, v.owner_user_id);
  return json({ ok: true, status: 'ACCEPTED', accounts: await accountsOf(env, user) });
}

async function switchTo(request: Request, env: Env, user: AuthUser, target: string) {
  if (!target || target === user.id) return fail(400, 'TARGET_REQUIRED', 'Geçilecek hesabı seçin.');
  const list = await accountsOf(env, user);
  if (!list.some((a) => a.userId === target)) return fail(403, 'NOT_YOUR_ACCOUNT', 'Bu hesaba geçemezsiniz.');
  const { createSession, revokeSession } = await import('./auth');
  const keep = await one<any>(env.DB.prepare(`SELECT expires_at FROM sessions WHERE user_id=? AND revoked_at IS NULL ORDER BY created_at DESC LIMIT 1`).bind(user.id));
  const remember = keep ? new Date(keep.expires_at).getTime() - Date.now() > 2 * 86400000 : false;
  await revokeSession(env, request);
  await markUsed(env, target);
  await env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,NULL,'PERSON_SWITCH','user',?,?)`).bind(uuid('aud'), user.id, target, JSON.stringify({ from: user.id })).run();
  const mustChange = (await one<any>(env.DB.prepare('SELECT must_change_password m FROM users WHERE id=?').bind(target)))?.m;
  return createSession(env, target, request, remember, Boolean(mustChange));
}

/**
 * Kurum ekle (owner, 14 Dec 2026). A student has no phone, so no invitation can reach them. A student who studies in a
 * second institution adds it themselves: signed in to the first account, they type the user name and password on the
 * second institution's card. Knowing both proves both are theirs; the second account then takes the password the
 * student already uses. Institutions still see only their own data; progress is kept per institution.
 */
async function linkStudent(request: Request, env: Env, user: AuthUser, body: any) {
  if (user.role !== 'STUDENT') return fail(403, 'FORBIDDEN', 'Kurum eklemeyi öğrenci kendi hesabından yapar.');
  const identifier = String(body.identifier || '').trim(), password = String(body.password || '');
  if (!identifier || !password) return fail(400, 'CARD_REQUIRED', 'Diğer kurumun kartındaki kullanıcı adını ve şifreyi yaz.');
  const auth = await import('./auth');
  const key = `link:${identifier.toLowerCase()}`;
  if (await auth.isTemporarilyLocked(env, key)) return fail(429, 'TEMP_LOCKED', 'Çok fazla deneme yapıldı. 15 dakika sonra tekrar dene.');
  const t = await one<any>(env.DB.prepare(`SELECT id,institution_id,student_id,password_hash,password_salt,password_iterations FROM users WHERE (lower(username)=lower(?) OR lower(email)=lower(?)) AND role='STUDENT' AND active=1 LIMIT 1`).bind(identifier, identifier));
  const ok = t ? await auth.verifyPassword(password, t.password_salt, t.password_hash, t.password_iterations) : false;
  if (!t || !ok) { await auth.recordLoginAttempt(env, key, false, request); return fail(400, 'CARD_INVALID', 'Kullanıcı adı ya da şifre hatalı. Kartı kontrol et.'); }
  await auth.recordLoginAttempt(env, key, true, request);
  if (t.id === user.id) return fail(400, 'SAME_ACCOUNT', 'Bu zaten şu an açık olan hesabın.');
  if (t.institution_id === user.institution_id) return fail(400, 'SAME_INSTITUTION', 'Bu hesap aynı kurumda. Aynı kurumdaki iki hesap birleştirilmez; okul yönetimine söyle.');
  const mine = (await personOf(env, user.id)) || user.id;
  const theirs = await personOf(env, t.id);
  if (theirs && theirs !== mine) return fail(409, 'ALREADY_LINKED', 'Bu hesap başka bir hesaba bağlı. Okul yönetimine söyle.');
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO person_links (user_id,person_id,last_used_at) VALUES (?,?,strftime('%Y-%m-%d %H:%M:%f','now')) ON CONFLICT(user_id) DO NOTHING`).bind(user.id, mine),
    env.DB.prepare(`INSERT INTO person_links (user_id,person_id) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET person_id=excluded.person_id`).bind(t.id, mine),
    env.DB.prepare(`UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL`).bind(t.id),
    env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'PERSON_LINK_STUDENT','user',?,'{}')`).bind(uuid('aud'), user.id, t.institution_id, t.id),
  ]);
  await syncPersonPassword(env, user.id);
  return json({ ok: true, accounts: await accountsOf(env, user) });
}

export async function handlePersonLinks(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/person/')) return null;
  const { getAuthUser } = await import('./auth');
  const user = await getAuthUser(env, request);
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Oturum açmanız gerekiyor.');
  if (url.pathname === '/api/person/accounts' && request.method === 'GET') {
    if (user.role === 'SUPER_ADMIN') return json({ ok: true, accounts: [], invites: [] });
    // a student sees the switcher only after adding a second institution (Kurum ekle)
    if (user.role === 'STUDENT') return json({ ok: true, accounts: (await personOf(env, user.id)) ? await accountsOf(env, user) : [], invites: [] });
    return json({ ok: true, accounts: await accountsOf(env, user), invites: await invitesFor(env, user) });
  }
  if (request.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Bu yöntem desteklenmiyor.');
  if (request.headers.get('Origin') !== url.origin) return fail(403, 'FORBIDDEN', 'İsteği ANUNEX üzerinden başlatın.');
  const body = await request.json<any>().catch(() => ({}));
  if (url.pathname === '/api/person/switch') return switchTo(request, env, user, String(body.userId || ''));
  if (url.pathname === '/api/person/link-student') return linkStudent(request, env, user, body);
  const m = url.pathname.match(/^\/api\/person\/invites\/([A-Za-z0-9_-]{3,80})$/);
  if (m) return decide(env, user, m[1], body.decision === 'ACCEPT');
  return fail(404, 'NOT_FOUND', 'Yol bulunamadı.');
}
