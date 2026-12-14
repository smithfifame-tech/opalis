import 'server-only';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { store } from './store';
import { SESSION_COOKIE, SESSION_TTL, signSession, verifySession } from './session';
import type { User } from './types';
import { HttpError, isEmail } from './security';

export type PublicUser = Omit<User, 'password_hash' | 'totp_secret' | 'recovery_codes'>;
export const toPublic = ({ password_hash: _p, totp_secret: _t, recovery_codes: _r, ...u }: User): PublicUser => u as PublicUser;

export async function getCurrentUser(): Promise<PublicUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const s = await verifySession(token);
  if (!s) return null;
  const u = await store().get('users', s.sub);
  if (!u || u.status !== 'active') return null;
  // Session révoquée (mot de passe changé, « déconnecter partout », alerte de sécurité)
  if ((u.session_version ?? 0) !== (s.v ?? 0)) return null;
  return toPublic(u);
}

export const isAdmin = (u: Pick<User, 'role'> | null | undefined) => u?.role === 'admin' || u?.role === 'superadmin';

export async function requireUser(next = '/compte') {
  const u = await getCurrentUser();
  if (!u) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return u;
}
export async function requireAdmin() {
  const u = await getCurrentUser();
  if (!u) redirect('/connexion?next=/admin');
  if (!isAdmin(u)) redirect('/compte?erreur=acces');
  return u;
}

async function startSession(u: User) {
  const token = await signSession({ sub: u.id, role: u.role, name: u.name, email: u.email, v: u.session_version ?? 0 });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_TTL,
  });
  await store().update('users', { eq: { id: u.id } }, { last_login_at: new Date().toISOString() });
}

export async function endSession() { (await cookies()).delete(SESSION_COOKIE); }

export type LoginResult = { user: PublicUser; twofa?: false } | { twofa: true; user?: undefined };

/** Connexion. Avec la double authentification, renvoie { twofa: true } tant que le code à 6 chiffres n'est pas fourni. */
export async function login(emailRaw: string, password: string, ctx: { ip?: string; ua?: string; code?: string } = {}): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase();
  const ip = ctx.ip ?? 'local';
  const { beforeLogin, afterLoginFail, afterLoginOk, logSecurity } = await import('./guard');
  await beforeLogin(email, ip);
  let u = await store().findOne('users', { email });
  // Création de l'administrateur initial à partir des variables d'environnement
  if (!u && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
      && email === process.env.ADMIN_EMAIL.toLowerCase() && password === process.env.ADMIN_PASSWORD) {
    u = await store().insert('users', {
      email, name: 'Administrateur', phone: null, password_hash: await bcrypt.hash(password, 11), role: 'superadmin',
      status: 'active', newsletter: false, avatar_seed: 0, last_login_at: null,
    });
  }
  if (!u || u.password_hash === '!' || !(await bcrypt.compare(password, u.password_hash))) {
    await afterLoginFail(email, ip);
    throw new HttpError(401, 'E-mail ou mot de passe incorrect.');
  }
  if (u.status !== 'active') throw new HttpError(403, 'Ce compte est suspendu. Contactez le support.');
  if (u.totp_enabled && u.totp_secret) {
    const code = (ctx.code ?? '').trim();
    if (!code) return { twofa: true };
    if (!(await checkSecondFactor(u, code, ip))) { await afterLoginFail(email, ip, '2fa'); throw new HttpError(401, 'Code de vérification incorrect ou expiré.'); }
  }
  await startSession(u);
  await afterLoginOk(u, ip, ctx.ua ?? '').catch((e) => console.error('[auth] afterLoginOk', e));
  await linkGuestPurchases(u);
  return { user: toPublic(u) };
}

/** Vérifie le code à 6 chiffres (ou un code de secours, utilisable une seule fois). */
async function checkSecondFactor(u: User, code: string, ip: string) {
  const { verifyTotp, hashRecovery } = await import('./totp');
  const { open } = await import('./secrets');
  if (u.totp_secret && verifyTotp(open(u.totp_secret), code)) return true;
  if (!/[A-Za-z]/.test(code)) return false;
  const h = hashRecovery(code);
  const left = (u.recovery_codes ?? []).filter((x) => x !== h);
  if (left.length === (u.recovery_codes ?? []).length) return false;
  await store().update('users', { eq: { id: u.id } }, { recovery_codes: left });
  const { logSecurity } = await import('./guard');
  await logSecurity('twofa_recovery_used', { ip, email: u.email, userId: u.id, detail: { left: left.length } });
  return true;
}

/** Connexion ou inscription avec Google (adresse vérifiée par Google). */
export async function loginWithGoogle(p: { sub: string; email: string; name: string }, ctx: { ip: string; ua: string }): Promise<LoginResult> {
  const { beforeLogin, afterLoginOk, logSecurity, assertCanRegister } = await import('./guard');
  await beforeLogin(p.email, ctx.ip);
  const s = store();
  let u = (await s.findOne('users', { google_sub: p.sub })) ?? (await s.findOne('users', { email: p.email }));
  if (u?.google_sub && u.google_sub !== p.sub) throw new HttpError(409, 'Cette adresse est déjà liée à un autre compte Google.');
  if (!u) {
    await assertCanRegister(ctx.ip);
    u = await s.insert('users', { email: p.email, name: p.name || p.email.split('@')[0], phone: null, password_hash: '!', role: 'customer', status: 'active', newsletter: false, avatar_seed: Math.floor(Math.random() * 6), last_login_at: null, google_sub: p.sub });
    await logSecurity('register', { ip: ctx.ip, email: p.email, userId: u.id, detail: { via: 'google' } });
  } else if (!u.google_sub) {
    [u] = await s.update('users', { eq: { id: u.id } }, { google_sub: p.sub });
  }
  if (u.status !== 'active') throw new HttpError(403, 'Ce compte est suspendu. Contactez le support.');
  if (u.totp_enabled && u.totp_secret) {
    const { signPending2fa, PENDING_COOKIE } = await import('./session');
    (await cookies()).set(PENDING_COOKIE, await signPending2fa(u.id), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 300 });
    return { twofa: true };
  }
  await startSession(u);
  await afterLoginOk(u, ctx.ip, ctx.ua).catch(() => {});
  await linkGuestPurchases(u);
  return { user: toPublic(u) };
}

/** Deuxième étape après Google : code de double authentification. */
export async function completePending2fa(code: string, ctx: { ip: string; ua: string }) {
  const { verifyPending2fa, PENDING_COOKIE } = await import('./session');
  const jar = await cookies();
  const sub = await verifyPending2fa(jar.get(PENDING_COOKIE)?.value);
  if (!sub) throw new HttpError(401, 'La vérification a expiré. Reconnectez-vous avec Google.');
  const u = await store().get('users', sub);
  if (!u || u.status !== 'active') throw new HttpError(403, 'Compte indisponible.');
  const { beforeLogin, afterLoginFail, afterLoginOk } = await import('./guard');
  await beforeLogin(u.email, ctx.ip);
  if (!(await checkSecondFactor(u, code.trim(), ctx.ip))) { await afterLoginFail(u.email, ctx.ip, '2fa'); throw new HttpError(401, 'Code de vérification incorrect ou expiré.'); }
  jar.delete(PENDING_COOKIE);
  await startSession(u);
  await afterLoginOk(u, ctx.ip, ctx.ua).catch(() => {});
  return toPublic(u);
}

/** Déconnecte toutes les sessions ouvertes d'un compte (sur tous les appareils). */
export async function revokeSessions(userId: string, by = 'user') {
  const u = await store().get('users', userId);
  if (!u) return;
  await store().update('users', { eq: { id: userId } }, { session_version: (u.session_version ?? 0) + 1 });
  const { logSecurity } = await import('./guard');
  await logSecurity('sessions_revoked', { userId, email: u.email, detail: { by } });
}

export async function register(input: { name: string; email: string; password: string; newsletter?: boolean }, ip = 'local') {
  const email = input.email.trim().toLowerCase();
  if (!isEmail(email)) throw new HttpError(422, 'Adresse e-mail invalide.');
  if (input.name.trim().length < 2) throw new HttpError(422, 'Indiquez votre nom.');
  const { passwordProblem, assertCanRegister, logSecurity } = await import('./guard');
  const weak = passwordProblem(input.password, email, input.name);
  if (weak) throw new HttpError(422, weak);
  await assertCanRegister(ip);
  const existing = await store().findOne('users', { email });
  if (existing && existing.password_hash !== '!') throw new HttpError(409, 'Un compte existe déjà avec cette adresse.');
  const password_hash = await bcrypt.hash(input.password, 11);
  const u = existing
    ? (await store().update('users', { eq: { id: existing.id } }, { password_hash, name: input.name.trim() }))[0]
    : await store().insert('users', {
        email, name: input.name.trim(), phone: null, password_hash, role: 'customer', status: 'active',
        newsletter: Boolean(input.newsletter), avatar_seed: Math.floor(Math.random() * 6), last_login_at: null,
      });
  await logSecurity('register', { ip, email, userId: u.id });
  await startSession(u);
  await linkGuestPurchases(u);
  return toPublic(u);
}

/** Rattache au compte les commandes payées passées en invité avec la même adresse e-mail. */
async function linkGuestPurchases(u: User) {
  const { rows } = await store().list('orders', { eq: { email: u.email, status: 'paid' } });
  const { grantEntitlement } = await import('./access');
  for (const o of rows) {
    if (!o.user_id) await store().update('orders', { eq: { id: o.id } }, { user_id: u.id });
    if (o.gift_email) continue; // commande offerte : l'accès appartient au destinataire
    const { rows: items } = await store().list('order_items', { eq: { order_id: o.id } });
    for (const it of items) if (it.type !== 'service') await grantEntitlement(u.id, it.product_id, o.id, 'purchase');
  }
  // Codes adressés à cette adresse (cadeaux reçus, codes envoyés par l'équipe) : ajoutés automatiquement.
  const { rows: codes } = await store().list('access_codes', { eq: { email: u.email, status: 'active' } });
  for (const c of codes) {
    const claimed = await store().update('access_codes', { eq: { id: c.id, status: 'active' } }, { status: 'redeemed', user_id: u.id, redeemed_at: new Date().toISOString() });
    if (claimed.length) await grantEntitlement(u.id, c.product_id, c.order_id, 'code');
  }
}

export async function changePassword(userId: string, current: string, next: string) {
  const u = await store().get('users', userId);
  // Compte créé avec Google : pas d'ancien mot de passe, il en définit un.
  if (!u || (u.password_hash !== '!' && !(await bcrypt.compare(current, u.password_hash)))) throw new HttpError(401, 'Mot de passe actuel incorrect.');
  const { passwordProblem, logSecurity } = await import('./guard');
  const weak = passwordProblem(next, u.email, u.name);
  if (weak) throw new HttpError(422, weak);
  // Nouveau mot de passe = toutes les autres sessions sont fermées ; celle-ci est rouverte immédiatement.
  const [fresh] = await store().update('users', { eq: { id: userId } }, { password_hash: await bcrypt.hash(next, 11), session_version: (u.session_version ?? 0) + 1 });
  await logSecurity('password_changed', { userId, email: u.email });
  if (fresh) await startSession(fresh);
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 11);
