import managementApp from './management-entry';
import type { AuthUser, Env, Role } from './types';
import { getAuthUser, hashPassword } from './lib/auth';
import { all, audit, one, uuid } from './lib/db';
import { normalizeMobile } from './lib/staff-accounts';
import { createAccountNotificationBatch, generateTemporaryPassword, type AccountNotificationRecipient } from './lib/account-notifications';

export function canManageAccessAccounts(role: Role): boolean {
  return role === 'SUPER_ADMIN' || role === 'INSTITUTION_MANAGER';
}

export function studentEligibleForAccount(status: string): boolean {
  return status === 'ACTIVE';
}

function error(status: number, code: string, message: string): Response {
  return Response.json({ ok: false, error: { code, message } }, { status });
}

async function requireActor(env: Env, request: Request): Promise<AuthUser | Response> {
  const user = await getAuthUser(env, request);
  if (!user) return error(401, 'UNAUTHENTICATED', 'Oturum açmanız gerekiyor.');
  if (!canManageAccessAccounts(user.role)) return error(403, 'FORBIDDEN', 'Öğrenci/veli erişim hesaplarını yönetme yetkiniz bulunmuyor.');
  return user;
}

function institutionFrom(actor: AuthUser, url: URL, bodyInstitutionId?: string | null): string | null {
  if (actor.role === 'SUPER_ADMIN') return bodyInstitutionId || url.searchParams.get('institutionId');
  return actor.institution_id || null;
}

async function ensureInstitution(env: Env, actor: AuthUser, institutionId: string): Promise<boolean> {
  if (actor.role !== 'SUPER_ADMIN') return actor.institution_id === institutionId;
  return Boolean(await one(env.DB.prepare('SELECT id FROM institutions WHERE id=?').bind(institutionId)));
}

async function identifierAvailable(env: Env, email: string | null, username: string | null): Promise<Response | null> {
  if (email) {
    const row = await one(env.DB.prepare('SELECT id FROM users WHERE lower(email)=lower(?) LIMIT 1').bind(email));
    if (row) return error(409, 'EMAIL_EXISTS', 'Bu e-posta adresi zaten kullanılıyor.');
  }
  if (username) {
    const row = await one(env.DB.prepare('SELECT id FROM users WHERE lower(username)=lower(?) LIMIT 1').bind(username));
    if (row) return error(409, 'USERNAME_EXISTS', 'Bu kullanıcı adı zaten kullanılıyor.');
  }
  return null;
}

async function listAccessAccounts(env: Env, actor: AuthUser, url: URL): Promise<Response> {
  const institutionId = institutionFrom(actor, url);
  if (!institutionId) return error(400, 'INSTITUTION_REQUIRED', 'Kurum seçilmelidir.');
  if (!(await ensureInstitution(env, actor, institutionId))) return error(403, 'FORBIDDEN', 'Bu kuruma erişim yetkiniz bulunmuyor.');

  const students = await all<any>(env.DB.prepare(`
    SELECT s.id,s.first_name,s.last_name,s.status,e.student_number,e.grade_level,e.section,e.class_id,
           su.id student_user_id,su.email student_email,su.username student_username,su.active student_user_active,
           (SELECT count(DISTINCT p.parent_user_id) FROM parent_student_links p WHERE p.student_id=s.id AND p.active=1) parent_count
    FROM student_entities s
    JOIN student_enrollments e ON e.student_id=s.id
    JOIN institution_seasons se ON se.id=e.season_id
    LEFT JOIN users su ON su.student_id=s.id AND su.role='STUDENT'
    WHERE e.institution_id=? AND e.status='ACTIVE' AND se.status='ACTIVE' AND s.status='ACTIVE'
    ORDER BY e.grade_level,e.section,cast(e.student_number as integer),s.normalized_name
  `).bind(institutionId));

  const parents = await all<any>(env.DB.prepare(`
    SELECT u.id,u.display_name,u.email,u.phone,u.username,u.active,u.created_at,
           count(CASE WHEN p.active=1 THEN 1 END) linked_student_count,
           group_concat(CASE WHEN p.active=1 THEN s.first_name || ' ' || s.last_name END, ', ') children
    FROM users u
    LEFT JOIN parent_student_links p ON p.parent_user_id=u.id
    LEFT JOIN student_entities s ON s.id=p.student_id
    WHERE u.institution_id=? AND u.role='PARENT'
    GROUP BY u.id
    ORDER BY u.display_name
  `).bind(institutionId));

  return Response.json({ ok: true, institutionId, students, parents });
}

async function createStudentAccount(request: Request, env: Env, actor: AuthUser, studentId: string): Promise<Response> {
  const body = await request.json<{ institutionId?: string; email?: string; username?: string; phone?: string; password?: string; notifyChannels?: string[] }>();
  const row = await one<any>(env.DB.prepare(`
    SELECT s.id,s.first_name,s.last_name,s.status,e.institution_id
    FROM student_entities s
    JOIN student_enrollments e ON e.student_id=s.id
    JOIN institution_seasons se ON se.id=e.season_id
    WHERE s.id=? AND e.status='ACTIVE' AND se.status='ACTIVE'
    ORDER BY e.created_at DESC LIMIT 1
  `).bind(studentId));
  if (!row) return error(404, 'STUDENT_NOT_FOUND', 'Öğrenci bulunamadı.');
  const institutionId = institutionFrom(actor, new URL(request.url), body.institutionId || row.institution_id);
  if (!institutionId || row.institution_id !== institutionId || !(await ensureInstitution(env, actor, institutionId))) return error(403, 'FORBIDDEN', 'Bu öğrenciye erişim yetkiniz bulunmuyor.');
  if (!studentEligibleForAccount(row.status)) return error(409, 'STUDENT_NOT_ACTIVE', 'Yalnız aktif/lisanslı öğrencilere giriş hesabı açılabilir.');
  const existing = await one(env.DB.prepare(`SELECT id FROM users WHERE student_id=? AND role='STUDENT' LIMIT 1`).bind(studentId));
  if (existing) return error(409, 'STUDENT_ACCOUNT_EXISTS', 'Bu öğrencinin zaten bir giriş hesabı var.');

  const email = body.email?.trim().toLowerCase() || null;
  const username = body.username?.trim().toLowerCase() || null;
  const phone = body.phone?.trim() || null;
  const password = body.password || '';
  if ((!email && !username) || password.length < 8) return error(400, 'VALIDATION_ERROR', 'E-posta veya kullanıcı adı ile en az 8 karakterli şifre gereklidir.');
  const duplicate = await identifierAvailable(env, email, username);
  if (duplicate) return duplicate;

  const passwordData = await hashPassword(password);
  const id = uuid('usr');
  await env.DB.prepare(`
    INSERT INTO users (id,institution_id,student_id,role,display_name,email,phone,username,password_hash,password_salt,password_iterations,password_algo,must_change_password,active)
    VALUES (?,?,?,'STUDENT',?,?,?,?,?,?,?,'PBKDF2-SHA256-v1',1,1)
  `).bind(id, institutionId, studentId, `${row.first_name} ${row.last_name}`, email, phone, username, passwordData.hash, passwordData.salt, passwordData.iterations).run();
  await audit(env.DB, actor.id, institutionId, 'STUDENT_ACCESS_CREATED', 'user', id, { studentId, email, username });
  const notification = await createAccountNotificationBatch(env, actor.id, institutionId, [{ userId: id, displayName: `${row.first_name} ${row.last_name}`, username, email, phone, password }], body.notifyChannels);
  return Response.json({ ok: true, userId: id, studentId, notification }, { status: 201 });
}

async function activeStudentInInstitution(env: Env, studentId: string, institutionId: string): Promise<boolean> {
  const row = await one<{ status: string }>(env.DB.prepare(`
    SELECT s.status FROM student_entities s
    JOIN student_enrollments e ON e.student_id=s.id
    JOIN institution_seasons se ON se.id=e.season_id
    WHERE s.id=? AND e.institution_id=? AND e.status='ACTIVE' AND se.status='ACTIVE'
    ORDER BY e.created_at DESC LIMIT 1
  `).bind(studentId, institutionId));
  return Boolean(row && studentEligibleForAccount(row.status));
}

async function createParentAccount(request: Request, env: Env, actor: AuthUser): Promise<Response> {
  const body = await request.json<{
    institutionId?: string;
    displayName?: string;
    email?: string;
    phone?: string;
    username?: string;
    password?: string;
    notifyChannels?: string[];
    studentIds?: string[];
    relationship?: string;
  }>();
  const institutionId = institutionFrom(actor, new URL(request.url), body.institutionId || null);
  if (!institutionId) return error(400, 'INSTITUTION_REQUIRED', 'Kurum seçilmelidir.');
  if (!(await ensureInstitution(env, actor, institutionId))) return error(403, 'FORBIDDEN', 'Bu kuruma erişim yetkiniz bulunmuyor.');
  const displayName = body.displayName?.trim() || '';
  const email = body.email?.trim().toLowerCase() || null;
  const username = body.username?.trim().toLowerCase() || null;
  const phone = body.phone?.trim() || null;
  const password = body.password || '';
  const studentIds = [...new Set(body.studentIds || [])];
  if (!displayName || (!email && !username) || password.length < 8 || studentIds.length === 0) return error(400, 'VALIDATION_ERROR', 'Veli adı, e-posta veya kullanıcı adı, en az 8 karakterli şifre ve en az bir öğrenci gereklidir.');
  const duplicate = await identifierAvailable(env, email, username);
  if (duplicate) return duplicate;
  for (const studentId of studentIds) {
    if (!(await activeStudentInInstitution(env, studentId, institutionId))) return error(409, 'STUDENT_NOT_ACTIVE', 'Veli yalnız aktif/lisanslı öğrenciye bağlanabilir.');
  }

  const passwordData = await hashPassword(password);
  const userId = uuid('usr');
  await env.DB.prepare(`
    INSERT INTO users (id,institution_id,role,display_name,email,phone,username,password_hash,password_salt,password_iterations,password_algo,must_change_password,active)
    VALUES (?,?,'PARENT',?,?,?,?,?,?,?,?,1,1)
  `).bind(userId, institutionId, displayName, email, phone, username, passwordData.hash, passwordData.salt, passwordData.iterations, 'PBKDF2-SHA256-v1').run();
  for (const studentId of studentIds) {
    await env.DB.prepare(`INSERT INTO parent_student_links (id,parent_user_id,student_id,relationship,active) VALUES (?,?,?,?,1)`)
      .bind(uuid('plink'), userId, studentId, body.relationship?.trim() || 'Veli').run();
  }
  await audit(env.DB, actor.id, institutionId, 'PARENT_ACCESS_CREATED', 'user', userId, { studentIds, email, username });
  const notification = await createAccountNotificationBatch(env, actor.id, institutionId, [{ userId: userId, displayName, username, email, phone, password }], body.notifyChannels);
  return Response.json({ ok: true, userId, linkedStudents: studentIds.length, notification }, { status: 201 });
}

type BulkStudentAccountRow = { studentId?: string; email?: string; username?: string; phone?: string; password?: string };
type BulkParentAccountRow = { displayName?: string; email?: string; username?: string; phone?: string; password?: string; relationship?: string; studentIds?: string[] };

async function createStudentAccountsBulk(request: Request, env: Env, actor: AuthUser): Promise<Response> {
  const body = await request.json<{ institutionId?: string; students?: BulkStudentAccountRow[]; notifyChannels?: string[] }>();
  const institutionId = institutionFrom(actor, new URL(request.url), body.institutionId || null);
  if (!institutionId || !(await ensureInstitution(env, actor, institutionId))) return error(403, 'FORBIDDEN', 'Bu kuruma erişim yetkiniz bulunmuyor.');
  const rows = Array.isArray(body.students) ? body.students.slice(0, 500) : [];
  if (!rows.length) return error(400, 'ROWS_REQUIRED', 'Toplu öğrenci hesabı için en az bir satır gereklidir.');
  const created: AccountNotificationRecipient[] = [];
  const errors: Array<{ row: number; message: string }> = [];
  const statements: D1PreparedStatement[] = [];
  const seenStudents = new Set<string>();
  const seenEmails = new Set<string>();
  const seenUsernames = new Set<string>();
  for (const [index, row] of rows.entries()) {
    if (!row.studentId || seenStudents.has(row.studentId)) { errors.push({ row: index + 1, message: 'Öğrenci kimliği eksik veya tekrar ediyor.' }); continue; }
    seenStudents.add(row.studentId);
    const student = await one<any>(env.DB.prepare(`SELECT s.id,s.first_name,s.last_name,s.status,e.institution_id FROM student_entities s JOIN student_enrollments e ON e.student_id=s.id JOIN institution_seasons se ON se.id=e.season_id WHERE s.id=? AND e.institution_id=? AND e.status='ACTIVE' AND se.status='ACTIVE' ORDER BY e.created_at DESC LIMIT 1`).bind(row.studentId, institutionId));
    if (!student || !studentEligibleForAccount(student.status)) { errors.push({ row: index + 1, message: 'Öğrenci aktif değil veya bu kuruma bağlı değil.' }); continue; }
    const existing = await one<any>(env.DB.prepare(`SELECT id FROM users WHERE student_id=? AND role='STUDENT' LIMIT 1`).bind(row.studentId));
    if (existing) { errors.push({ row: index + 1, message: 'Bu öğrencinin giriş hesabı zaten var.' }); continue; }
    const email = String(row.email || '').trim().toLowerCase() || null;
    const username = String(row.username || '').trim().toLowerCase() || null;
    const phone = String(row.phone || '').trim() || null;
    const password = row.password || generateTemporaryPassword();
    if ((!email && !username) || password.length < 8) { errors.push({ row: index + 1, message: 'E-posta veya kullanıcı adı ve en az 8 karakterli şifre gereklidir.' }); continue; }
    if ((email && seenEmails.has(email)) || (username && seenUsernames.has(username))) { errors.push({ row: index + 1, message: 'Aynı e-posta veya kullanıcı adı toplu dosyada tekrar ediyor.' }); continue; }
    if (email) seenEmails.add(email);
    if (username) seenUsernames.add(username);
    const duplicate = await identifierAvailable(env, email, username);
    if (duplicate) { errors.push({ row: index + 1, message: 'E-posta veya kullanıcı adı sistemde zaten kullanılıyor.' }); continue; }
    const id = uuid('usr');
    const passwordData = await hashPassword(password);
    const displayName = `${student.first_name} ${student.last_name}`;
    statements.push(env.DB.prepare(`INSERT INTO users (id,institution_id,student_id,role,display_name,email,phone,username,password_hash,password_salt,password_iterations,password_algo,must_change_password,active) VALUES (?,?,?,'STUDENT',?,?,?,?,?,?,?,'PBKDF2-SHA256-v1',1,1)`).bind(id, institutionId, row.studentId, displayName, email, phone, username, passwordData.hash, passwordData.salt, passwordData.iterations));
    statements.push(env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'STUDENT_ACCESS_CREATED','user',?,?)`).bind(uuid('aud'), actor.id, institutionId, id, JSON.stringify({ studentId: row.studentId, source: 'BULK', row: index + 1 })));
    created.push({ userId: id, displayName, username, email, phone, password });
  }
  if (statements.length) await env.DB.batch(statements);
  const notification = created.length ? await createAccountNotificationBatch(env, actor.id, institutionId, created, body.notifyChannels) : null;
  return Response.json({ ok: true, created: created.length, skipped: errors.length, errors, notification }, { status: created.length ? 201 : 400 });
}

/**
 * Owner (9 Nov): no student could sign in to the app yet. An institution opens its students' accounts in one step:
 * username = institution code + "-" + student number, a temporary password that must be changed at first sign-in.
 * The passwords are returned once, for printing sign-in cards; they are never stored or shown again. Students without a
 * number, guests and students who already have an account are listed back instead of being guessed.
 */
async function createStudentAccountsAuto(request: Request, env: Env, actor: AuthUser): Promise<Response> {
  const body = await request.json<{ institutionId?: string; studentIds?: string[] }>().catch(() => ({} as { institutionId?: string; studentIds?: string[] }));
  const institutionId = institutionFrom(actor, new URL(request.url), body.institutionId || null);
  if (!institutionId || !(await ensureInstitution(env, actor, institutionId))) return error(403, 'FORBIDDEN', 'Bu kuruma erişim yetkiniz bulunmuyor.');
  const ids = [...new Set((Array.isArray(body.studentIds) ? body.studentIds : []).map(String).filter(Boolean))].slice(0, 500);
  if (!ids.length) return error(400, 'ROWS_REQUIRED', 'Hesabı açılacak öğrencileri seçin.');
  const institution = await one<any>(env.DB.prepare('SELECT id,name,code FROM institutions WHERE id=?').bind(institutionId));
  const prefix = String(institution?.code || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (!prefix) return error(400, 'INSTITUTION_CODE_REQUIRED', 'Kurumun kodu tanımlı değil; kullanıcı adı oluşturulamaz.');
  const created: Array<{ studentId: string; name: string; gradeLevel: number | null; section: string | null; studentNumber: string; username: string; password: string }> = [];
  const skipped: Array<{ studentId: string; name: string; reason: string }> = [];
  const statements: D1PreparedStatement[] = [];
  for (const studentId of ids) {
    const student = await one<any>(env.DB.prepare(`SELECT s.id,s.first_name,s.last_name,s.status,e.student_number,e.grade_level,e.section FROM student_entities s JOIN student_enrollments e ON e.student_id=s.id JOIN institution_seasons se ON se.id=e.season_id WHERE s.id=? AND e.institution_id=? AND e.status='ACTIVE' AND se.status='ACTIVE' LIMIT 1`).bind(studentId, institutionId));
    const name = student ? `${student.first_name} ${student.last_name}`.trim() : studentId;
    if (!student || !studentEligibleForAccount(student.status)) { skipped.push({ studentId, name, reason: 'Öğrenci aktif değil veya bu kuruma bağlı değil.' }); continue; }
    if (await one(env.DB.prepare(`SELECT id FROM users WHERE student_id=? AND role='STUDENT' LIMIT 1`).bind(studentId))) { skipped.push({ studentId, name, reason: 'Hesabı zaten açık.' }); continue; }
    const number = String(student.student_number || '').trim().replace(/\s+/g, '');
    if (!number) { skipped.push({ studentId, name, reason: 'Öğrenci numarası yok; hesabı elle açın.' }); continue; }
    const username = `${prefix}-${number.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
    if (created.some((c) => c.username === username) || await identifierAvailable(env, null, username)) { skipped.push({ studentId, name, reason: `Kullanıcı adı ${username} zaten kullanılıyor (aynı numara iki kez olabilir); elle açın.` }); continue; }
    const password = generateTemporaryPassword();
    const passwordData = await hashPassword(password);
    const id = uuid('usr');
    statements.push(env.DB.prepare(`INSERT INTO users (id,institution_id,student_id,role,display_name,email,phone,username,password_hash,password_salt,password_iterations,password_algo,must_change_password,active) VALUES (?,?,?,'STUDENT',?,NULL,NULL,?,?,?,?,?,1,1)`)
      .bind(id, institutionId, studentId, name, username, passwordData.hash, passwordData.salt, passwordData.iterations, 'PBKDF2-SHA256-v1'));
    statements.push(env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'STUDENT_ACCESS_CREATED','user',?,?)`).bind(uuid('aud'), actor.id, institutionId, id, JSON.stringify({ studentId, username, mode: 'AUTO_CARD' })));
    created.push({ studentId, name, gradeLevel: student.grade_level ?? null, section: student.section ?? null, studentNumber: number, username, password });
  }
  if (statements.length) await env.DB.batch(statements);
  return Response.json({ ok: true, institution: { name: institution.name, code: institution.code }, created, skipped }, { status: created.length ? 201 : 200 });
}

async function createParentAccountsBulk(request: Request, env: Env, actor: AuthUser): Promise<Response> {
  const body = await request.json<{ institutionId?: string; parents?: BulkParentAccountRow[]; notifyChannels?: string[] }>();
  const institutionId = institutionFrom(actor, new URL(request.url), body.institutionId || null);
  if (!institutionId || !(await ensureInstitution(env, actor, institutionId))) return error(403, 'FORBIDDEN', 'Bu kuruma erişim yetkiniz bulunmuyor.');
  const rows = Array.isArray(body.parents) ? body.parents.slice(0, 500) : [];
  if (!rows.length) return error(400, 'ROWS_REQUIRED', 'Toplu veli hesabı için en az bir satır gereklidir.');
  const created: AccountNotificationRecipient[] = [];
  const errors: Array<{ row: number; message: string }> = [];
  for (const [index, row] of rows.entries()) {
    const displayName = String(row.displayName || '').trim();
    const email = String(row.email || '').trim().toLowerCase() || null;
    const username = String(row.username || '').trim().toLowerCase() || null;
    const phone = String(row.phone || '').trim() || null;
    const studentIds = [...new Set(Array.isArray(row.studentIds) ? row.studentIds : [])];
    const password = row.password || generateTemporaryPassword();
    if (!displayName || (!email && !username) || !studentIds.length || password.length < 8) { errors.push({ row: index + 1, message: 'Ad, e-posta/kullanıcı adı, şifre ve öğrenci bağlantısı gereklidir.' }); continue; }
    const duplicate = await identifierAvailable(env, email, username);
    if (duplicate) { errors.push({ row: index + 1, message: 'E-posta veya kullanıcı adı sistemde zaten kullanılıyor.' }); continue; }
    let valid = true;
    for (const studentId of studentIds) if (!(await activeStudentInInstitution(env, studentId, institutionId))) valid = false;
    if (!valid) { errors.push({ row: index + 1, message: 'Bağlanan öğrencilerden biri aktif değil veya kuruma bağlı değil.' }); continue; }
    const userId = uuid('usr');
    const passwordData = await hashPassword(password);
    const statements: D1PreparedStatement[] = [env.DB.prepare(`INSERT INTO users (id,institution_id,role,display_name,email,phone,username,password_hash,password_salt,password_iterations,password_algo,must_change_password,active) VALUES (?,?,'PARENT',?,?,?,?,?,?,?,'PBKDF2-SHA256-v1',1,1)`).bind(userId, institutionId, displayName, email, phone, username, passwordData.hash, passwordData.salt, passwordData.iterations)];
    for (const studentId of studentIds) statements.push(env.DB.prepare(`INSERT INTO parent_student_links (id,parent_user_id,student_id,relationship,active) VALUES (?,?,?,?,1)`).bind(uuid('plink'), userId, studentId, String(row.relationship || 'Veli').trim() || 'Veli'));
    statements.push(env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'PARENT_ACCESS_CREATED','user',?,?)`).bind(uuid('aud'), actor.id, institutionId, userId, JSON.stringify({ studentIds, source: 'BULK', row: index + 1 })));
    await env.DB.batch(statements);
    created.push({ userId, displayName, username, email, phone, password });
  }
  const notification = created.length ? await createAccountNotificationBatch(env, actor.id, institutionId, created, body.notifyChannels) : null;
  return Response.json({ ok: true, created: created.length, skipped: errors.length, errors, notification }, { status: created.length ? 201 : 400 });
}

async function linkParentStudent(request: Request, env: Env, actor: AuthUser, parentUserId: string): Promise<Response> {
  const body = await request.json<{ studentId?: string; relationship?: string }>();
  if (!body.studentId) return error(400, 'STUDENT_REQUIRED', 'Öğrenci seçilmelidir.');
  const parent = await one<any>(env.DB.prepare(`SELECT id,institution_id,role FROM users WHERE id=? AND role='PARENT'`).bind(parentUserId));
  if (!parent?.institution_id || !(await ensureInstitution(env, actor, parent.institution_id))) return error(404, 'PARENT_NOT_FOUND', 'Veli hesabı bulunamadı.');
  if (!(await activeStudentInInstitution(env, body.studentId, parent.institution_id))) return error(409, 'STUDENT_NOT_ACTIVE', 'Yalnız aktif/lisanslı öğrenci veliye bağlanabilir.');
  await env.DB.prepare(`
    INSERT INTO parent_student_links (id,parent_user_id,student_id,relationship,active) VALUES (?,?,?,?,1)
    ON CONFLICT(parent_user_id,student_id) DO UPDATE SET relationship=excluded.relationship,active=1
  `).bind(uuid('plink'), parentUserId, body.studentId, body.relationship?.trim() || 'Veli').run();
  await audit(env.DB, actor.id, parent.institution_id, 'PARENT_STUDENT_LINKED', 'user', parentUserId, { studentId: body.studentId });
  return Response.json({ ok: true });
}

async function unlinkParentStudent(env: Env, actor: AuthUser, parentUserId: string, studentId: string): Promise<Response> {
  const parent = await one<any>(env.DB.prepare(`SELECT id,institution_id FROM users WHERE id=? AND role='PARENT'`).bind(parentUserId));
  if (!parent?.institution_id || !(await ensureInstitution(env, actor, parent.institution_id))) return error(404, 'PARENT_NOT_FOUND', 'Veli hesabı bulunamadı.');
  await env.DB.prepare('UPDATE parent_student_links SET active=0 WHERE parent_user_id=? AND student_id=?').bind(parentUserId, studentId).run();
  await audit(env.DB, actor.id, parent.institution_id, 'PARENT_STUDENT_UNLINKED', 'user', parentUserId, { studentId });
  return Response.json({ ok: true });
}

async function setAccessUserStatus(request: Request, env: Env, actor: AuthUser, userId: string): Promise<Response> {
  const target = await one<any>(env.DB.prepare(`SELECT id,institution_id,role,active FROM users WHERE id=? AND role IN ('STUDENT','PARENT')`).bind(userId));
  if (!target?.institution_id || !(await ensureInstitution(env, actor, target.institution_id))) return error(404, 'ACCESS_USER_NOT_FOUND', 'Öğrenci/veli hesabı bulunamadı.');
  const body = await request.json<{ active?: boolean }>();
  if (typeof body.active !== 'boolean') return error(400, 'VALIDATION_ERROR', 'Aktiflik durumu belirtilmelidir.');
  await env.DB.prepare('UPDATE users SET active=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(body.active ? 1 : 0, userId).run();
  if (!body.active) await env.DB.prepare('UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL').bind(userId).run();
  await audit(env.DB, actor.id, target.institution_id, body.active ? 'ACCESS_USER_ACTIVATED' : 'ACCESS_USER_DEACTIVATED', 'user', userId, { role: target.role });
  return Response.json({ ok: true, active: body.active });
}

/**
 * Veli yükleme (owner, 30 Nov 2026: "öğrenci yüklemek, veli yüklemek ile ilgili bir çalışma"). The school's list —
 * student number, parent name, phone, relation — becomes parent accounts linked to the right children. A parent with
 * the same name and phone on several rows (siblings) gets one account for all of them. User name = school code + "v" +
 * the first child's number; a temporary password that must be changed at the first sign-in. `preview: true` only
 * shows the plan. Students are matched by number among this institution's active enrollments; a student who already
 * has a linked parent with the same name is skipped, so the same file can be sent twice.
 */
type ParentRow = { studentNumber?: string; parentName?: string; phone?: string; relationship?: string };
export function parentPlanKey(name: string, phone: string) { return `${name.toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim()}|${phone.replace(/\D/g, '').slice(-10)}`; }
async function autoParentAccounts(request: Request, env: Env, actor: AuthUser): Promise<Response> {
  const body = await request.json<{ institutionId?: string; rows?: ParentRow[]; preview?: boolean; invite?: boolean }>().catch(() => ({} as any));
  const institutionId = institutionFrom(actor, new URL(request.url), body.institutionId || null);
  if (!institutionId || !(await ensureInstitution(env, actor, institutionId))) return error(403, 'FORBIDDEN', 'Bu kuruma erişim yetkiniz bulunmuyor.');
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 2000) : [];
  if (!rows.length) return error(400, 'ROWS_REQUIRED', 'Dosyada veli satırı bulunamadı.');
  const institution = await one<any>(env.DB.prepare('SELECT id,name,code FROM institutions WHERE id=?').bind(institutionId));
  const prefix = String(institution?.code || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (!prefix) return error(400, 'INSTITUTION_CODE_REQUIRED', 'Kurumun kodu tanımlı değil; kullanıcı adı oluşturulamaz.');
  const students = await all<any>(env.DB.prepare(`SELECT s.id,s.first_name,s.last_name,e.student_number FROM student_entities s JOIN student_enrollments e ON e.student_id=s.id
    JOIN institution_seasons se ON se.id=e.season_id AND se.status='ACTIVE' WHERE e.institution_id=? AND e.status='ACTIVE' AND s.status='ACTIVE'`).bind(institutionId));
  const byNumber = new Map<string, any[]>();
  for (const st of students) { const k = String(st.student_number || '').trim(); if (k) byNumber.set(k, [...(byNumber.get(k) || []), st]); }
  const groups = new Map<string, { name: string; phone: string | null; relationship: string; students: any[]; rows: number[] }>();
  const problems: Array<{ row: number; message: string }> = [];
  for (const [i, r] of rows.entries()) {
    const n = i + 1; const number = String(r.studentNumber || '').trim(); const name = String(r.parentName || '').replace(/\s+/g, ' ').trim(); const phone = String(r.phone || '').trim();
    if (!number || !name) { problems.push({ row: n, message: 'Öğrenci numarası ve veli adı gerekli.' }); continue; }
    const match = byNumber.get(number) || [];
    if (match.length !== 1) { problems.push({ row: n, message: match.length ? `${number} numarası birden fazla öğrencide var; elle bağlayın.` : `${number} numaralı öğrenci bulunamadı.` }); continue; }
    const key = parentPlanKey(name, phone);
    const g = groups.get(key) || { name, phone: phone || null, relationship: String(r.relationship || 'Veli').trim() || 'Veli', students: [], rows: [] };
    if (!g.students.some((s) => s.id === match[0].id)) g.students.push(match[0]); g.rows.push(n); groups.set(key, g);
  }
  const plan: Array<{ name: string; phone: string | null; relationship: string; students: Array<{ id: string; name: string; number: string }>; username: string; action: 'CREATE' | 'SKIP'; reason?: string }> = [];
  for (const g of groups.values()) {
    const kids = [] as any[];
    for (const st of g.students) {
      const has = await one<any>(env.DB.prepare(`SELECT 1 x FROM parent_student_links l JOIN users u ON u.id=l.parent_user_id WHERE l.student_id=? AND l.active=1 AND lower(u.display_name)=lower(?)`).bind(st.id, g.name));
      if (!has) kids.push(st);
    }
    const first = String((g.students[0] || {}).student_number || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    let username = `${prefix}-v${first}`;
    for (let k = 2; k < 9 && (plan.some((p) => p.username === username) || await identifierAvailable(env, null, username)); k++) username = `${prefix}-v${first}-${k}`;
    plan.push({ name: g.name, phone: g.phone, relationship: g.relationship, students: g.students.map((s) => ({ id: s.id, name: `${s.first_name} ${s.last_name}`.trim(), number: s.student_number })), username,
      action: kids.length ? 'CREATE' : 'SKIP', ...(kids.length ? {} : { reason: 'Bu veli zaten bağlı.' }) });
    (plan[plan.length - 1] as any)._kids = kids;
  }
  const clean = (p: any) => { const { _kids, ...rest } = p; return rest; };
  if (body.preview) return Response.json({ ok: true, preview: true, institution: { name: institution.name }, plan: plan.map(clean), problems, toCreate: plan.filter((p) => p.action === 'CREATE').length });
  const created: Array<{ name: string; username: string; password: string | null; invite: boolean; relationship: string; phone: string | null; students: string[] }> = [];
  for (const p of plan.filter((x) => x.action === 'CREATE')) {
    const kids = (p as any)._kids as any[];
    // Owner (10 Dec 2026, tek kişi çok kurum): a parent whose phone is already an account (another school, or a teacher
    // here) is invited; the account waits with a password nobody knows until the owner of the phone accepts.
    const links = body.invite === true ? await import('./lib/person-links') : null;
    const owner = links ? await links.ownerOfPhone(env, p.phone, institutionId, 'PARENT') : null;
    const invited = owner && !owner.ambiguous ? owner : null;
    const password = invited ? null : generateTemporaryPassword(); const pd = await hashPassword(password || crypto.randomUUID() + crypto.randomUUID()); const userId = uuid('usr');
    const st: D1PreparedStatement[] = [env.DB.prepare(`INSERT INTO users (id,institution_id,role,display_name,email,phone,username,password_hash,password_salt,password_iterations,password_algo,must_change_password,active) VALUES (?,?,'PARENT',?,NULL,?,?,?,?,?,'PBKDF2-SHA256-v1',1,1)`).bind(userId, institutionId, p.name, normalizeMobile(p.phone) || p.phone, p.username, pd.hash, pd.salt, pd.iterations)];
    for (const k of kids) st.push(env.DB.prepare(`INSERT INTO parent_student_links (id,parent_user_id,student_id,relationship,active) VALUES (?,?,?,?,1)`).bind(uuid('plink'), userId, k.id, p.relationship));
    st.push(env.DB.prepare(`INSERT INTO audit_logs (id,actor_user_id,institution_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,'PARENT_ACCESS_CREATED','user',?,?)`).bind(uuid('aud'), actor.id, institutionId, userId, JSON.stringify({ studentIds: kids.map((k) => k.id), source: 'AUTO_LIST' })));
    if (invited && links) st.push(...links.inviteStatements(env, { newUserId: userId, ownerUserId: invited.id, ownerInstitutionId: invited.institution_id, institutionId, institutionName: institution.name, role: 'PARENT', actorId: actor.id }));
    await env.DB.batch(st);
    created.push({ name: p.name, username: p.username, password, invite: Boolean(invited), relationship: p.relationship, phone: normalizeMobile(p.phone), students: kids.map((k) => `${k.first_name} ${k.last_name}`.trim()) });
  }
  return Response.json({ ok: true, institution: { name: institution.name }, created, skipped: plan.filter((p) => p.action === 'SKIP').length, problems }, { status: created.length ? 201 : 200 });
}

/**
 * Şifre sıfırlama (owner, 30 Nov 2026: "unuttuklarında nasıl şifre yenileme yapacaklar"). SMS is not used (paid), so
 * the school gives a new temporary password: shown once to the manager, must be changed at the next sign-in; every
 * open session of that person is closed. Only students and parents of the manager's own institution.
 */
async function resetAccessPassword(env: Env, actor: AuthUser, userId: string): Promise<Response> {
  const target = await one<any>(env.DB.prepare(`SELECT id,institution_id,role,display_name,username,email,active FROM users WHERE id=? AND role IN ('STUDENT','PARENT')`).bind(userId));
  if (!target?.institution_id || !(await ensureInstitution(env, actor, target.institution_id))) return error(404, 'ACCESS_USER_NOT_FOUND', 'Öğrenci/veli hesabı bulunamadı.');
  const password = generateTemporaryPassword();
  const p = await hashPassword(password);
  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET password_hash=?,password_salt=?,password_iterations=?,password_algo='PBKDF2-SHA256-v1',must_change_password=1,active=1,updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(p.hash, p.salt, p.iterations, userId),
    env.DB.prepare('UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL').bind(userId),
  ]);
  await (await import('./lib/person-links')).syncPersonPassword(env, userId, true);
  await audit(env.DB, actor.id, target.institution_id, 'ACCESS_PASSWORD_RESET', 'user', userId, { role: target.role });
  const institution = await one<any>(env.DB.prepare('SELECT name FROM institutions WHERE id=?').bind(target.institution_id));
  await (await import('./lib/password-reset')).noticeStaffReset(env, userId, institution?.name || 'Okul');
  return Response.json({ ok: true, userId, role: target.role, name: target.display_name, username: target.username || target.email || null, password, institution: institution?.name || null });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return managementApp.fetch(request, env);

    if (url.pathname === '/api/access-accounts' && request.method === 'GET') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return listAccessAccounts(env, actor, url);
    }

    const studentAccountMatch = url.pathname.match(/^\/api\/students\/([^/]+)\/access-account$/);
    if (studentAccountMatch && request.method === 'POST') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return createStudentAccount(request, env, actor, studentAccountMatch[1]);
    }

    if (url.pathname === '/api/parent-access' && request.method === 'POST') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return createParentAccount(request, env, actor);
    }

    if (url.pathname === '/api/students/access-accounts/auto' && request.method === 'POST') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return createStudentAccountsAuto(request, env, actor);
    }
    if (url.pathname === '/api/students/access-accounts/bulk' && request.method === 'POST') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return createStudentAccountsBulk(request, env, actor);
    }

    if (url.pathname === '/api/parent-access/bulk' && request.method === 'POST') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return createParentAccountsBulk(request, env, actor);
    }

    const parentLinkMatch = url.pathname.match(/^\/api\/parents\/([^/]+)\/links$/);
    if (parentLinkMatch && request.method === 'POST') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return linkParentStudent(request, env, actor, parentLinkMatch[1]);
    }

    const parentUnlinkMatch = url.pathname.match(/^\/api\/parents\/([^/]+)\/links\/([^/]+)$/);
    if (parentUnlinkMatch && request.method === 'DELETE') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return unlinkParentStudent(env, actor, parentUnlinkMatch[1], parentUnlinkMatch[2]);
    }

    if (url.pathname === '/api/parent-access/auto' && request.method === 'POST') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return autoParentAccounts(request, env, actor);
    }
    const resetMatch = url.pathname.match(/^\/api\/access-users\/([^/]+)\/reset-password$/);
    if (resetMatch && request.method === 'POST') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return resetAccessPassword(env, actor, decodeURIComponent(resetMatch[1]));
    }
    const accessStatusMatch = url.pathname.match(/^\/api\/access-users\/([^/]+)\/status$/);
    if (accessStatusMatch && request.method === 'PATCH') {
      const actor = await requireActor(env, request);
      if (actor instanceof Response) return actor;
      return setAccessUserStatus(request, env, actor, accessStatusMatch[1]);
    }

    return managementApp.fetch(request, env);
  },
} satisfies ExportedHandler<Env>;

