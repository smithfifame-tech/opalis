import 'server-only';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { store } from './store';
import { SESSION_COOKIE, SESSION_TTL, signSession, verifySession } from './session';
import type { User } from './types';
import { HttpError, isEmail } from './security';

export type PublicUser = Omit<User, 'password_hash'>;
export const toPublic = ({ password_hash: _p, ...u }: User): PublicUser => u;

export async function getCurrentUser(): Promise<PublicUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const s = await verifySession(token);
  if (!s) return null;
  const u = await store().get('users', s.sub);
  if (!u || u.status !== 'active') return null;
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
  const token = await signSession({ sub: u.id, role: u.role, name: u.name, email: u.email });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_TTL,
  });
  await store().update('users', { eq: { id: u.id } }, { last_login_at: new Date().toISOString() });
}

export async function endSession() { (await cookies()).delete(SESSION_COOKIE); }

export async function login(emailRaw: string, password: string) {
  const email = emailRaw.trim().toLowerCase();
  let u = await store().findOne('users', { email });
  // Création de l'administrateur initial à partir des variables d'environnement
  if (!u && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
      && email === process.env.ADMIN_EMAIL.toLowerCase() && password === process.env.ADMIN_PASSWORD) {
    u = await store().insert('users', {
      email, name: 'Administrateur', phone: null, password_hash: await bcrypt.hash(password, 11), role: 'superadmin',
      status: 'active', newsletter: false, avatar_seed: 0, last_login_at: null,
    });
  }
  if (!u || u.password_hash === '!' || !(await bcrypt.compare(password, u.password_hash))) throw new HttpError(401, 'E-mail ou mot de passe incorrect.');
  if (u.status !== 'active') throw new HttpError(403, 'Ce compte est suspendu. Contactez le support.');
  await startSession(u);
  await linkGuestPurchases(u);
  return toPublic(u);
}

export async function register(input: { name: string; email: string; password: string; newsletter?: boolean }) {
  const email = input.email.trim().toLowerCase();
  if (!isEmail(email)) throw new HttpError(422, 'Adresse e-mail invalide.');
  if (input.name.trim().length < 2) throw new HttpError(422, 'Indiquez votre nom.');
  if (input.password.length < 8) throw new HttpError(422, 'Le mot de passe doit contenir au moins 8 caractères.');
  const existing = await store().findOne('users', { email });
  if (existing && existing.password_hash !== '!') throw new HttpError(409, 'Un compte existe déjà avec cette adresse.');
  const password_hash = await bcrypt.hash(input.password, 11);
  const u = existing
    ? (await store().update('users', { eq: { id: existing.id } }, { password_hash, name: input.name.trim() }))[0]
    : await store().insert('users', {
        email, name: input.name.trim(), phone: null, password_hash, role: 'customer', status: 'active',
        newsletter: Boolean(input.newsletter), avatar_seed: Math.floor(Math.random() * 6), last_login_at: null,
      });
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
  if (!u || !(await bcrypt.compare(current, u.password_hash))) throw new HttpError(401, 'Mot de passe actuel incorrect.');
  if (next.length < 8) throw new HttpError(422, 'Le nouveau mot de passe doit contenir au moins 8 caractères.');
  await store().update('users', { eq: { id: userId } }, { password_hash: await bcrypt.hash(next, 11) });
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 11);
