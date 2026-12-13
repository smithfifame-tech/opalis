import 'server-only';
import { store } from './store';
import { HttpError, clientIp } from './security';
import type { IpBlock, User } from './types';

/* ==========================================================================
   Bouclier de sécurité d'OPALIS (côté serveur, partagé entre toutes les instances via la base)
   - Journal des événements (connexions, échecs, blocages, alertes)
   - Anti force brute : compte verrouillé 15 min après 6 échecs ; adresse IP bloquée 24 h après 20 échecs/heure
   - Adresses IP bloquées (automatiquement ou par l'administrateur)
   - Alerte quand un administrateur se connecte depuis une nouvelle adresse
   - Mots de passe trop faciles refusés
   ========================================================================== */

export const LIMITS = { emailFails: 6, emailWindowMin: 15, lockMin: 15, ipFails: 20, ipWindowMin: 60, ipBlockHours: 24, registerPerIpDay: 5 };
const since = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

export async function logSecurity(kind: string, o: { ip?: string | null; email?: string | null; userId?: string | null; detail?: Record<string, unknown> } = {}) {
  try {
    await store().insert('security_events', { kind, ip: o.ip?.slice(0, 64) ?? null, email: o.email?.toLowerCase().slice(0, 200) ?? null, user_id: o.userId ?? null, detail: o.detail ?? null });
  } catch (e) { console.error('[guard] log', e); }
}

/* ── Adresses IP bloquées (cache court par instance) ── */
const cache = new Map<string, { block: IpBlock | null; at: number }>();
export async function ipBlock(ip: string): Promise<IpBlock | null> {
  if (!ip || ip === 'local') return null;
  const c = cache.get(ip);
  if (c && Date.now() - c.at < 30_000) return c.block;
  const b = await store().findOne('ip_blocks', { ip }).catch(() => null);
  const active = b && (!b.until || new Date(b.until).getTime() > Date.now()) ? b : null;
  cache.set(ip, { block: active, at: Date.now() });
  return active;
}

/** À appeler en tête des actions sensibles (connexion, inscription, paiement, formulaires). */
export async function assertIpAllowed(headers: Headers) {
  const ip = clientIp(headers);
  const b = await ipBlock(ip);
  if (b) {
    await logSecurity('blocked_request', { ip, detail: { reason: b.reason } });
    throw new HttpError(403, 'Accès temporairement bloqué pour des raisons de sécurité. Si c’est une erreur, écrivez-nous depuis la page Contact.');
  }
  return ip;
}

export async function blockIp(ip: string, reason: string, hours: number | null, by = 'auto') {
  if (!ip || ip === 'local') return null;
  const until = hours ? new Date(Date.now() + hours * 3_600_000).toISOString() : null;
  const existing = await store().findOne('ip_blocks', { ip });
  const row = existing
    ? (await store().update('ip_blocks', { eq: { id: existing.id } }, { reason: reason.slice(0, 300), until, created_by: by }))[0]
    : await store().insert('ip_blocks', { ip, reason: reason.slice(0, 300), until, created_by: by });
  cache.delete(ip);
  await logSecurity('ip_blocked', { ip, detail: { reason, hours, by } });
  return row;
}
export async function unblockIp(ip: string) {
  const n = await store().remove('ip_blocks', { ip });
  cache.delete(ip);
  if (n) await logSecurity('ip_unblocked', { ip });
  return n;
}

/* ── Connexion ── */
export async function beforeLogin(email: string, ip: string) {
  const u = await store().findOne('users', { email: email.toLowerCase() });
  if (u?.locked_until && new Date(u.locked_until).getTime() > Date.now()) {
    const min = Math.ceil((new Date(u.locked_until).getTime() - Date.now()) / 60_000);
    await logSecurity('login_locked', { ip, email, userId: u.id });
    throw new HttpError(429, `Trop de tentatives sur ce compte. Pour votre sécurité, réessayez dans ${min} minute${min > 1 ? 's' : ''}.`);
  }
}

export async function afterLoginFail(email: string, ip: string, reason = 'password') {
  await logSecurity('login_fail', { ip, email, detail: { reason } });
  const s = store();
  const [{ rows: byEmail }, { rows: byIp }] = await Promise.all([
    s.list('security_events', { eq: { kind: 'login_fail', email: email.toLowerCase() }, gte: { created_at: since(LIMITS.emailWindowMin) }, limit: 50 }),
    ip && ip !== 'local' ? s.list('security_events', { eq: { kind: 'login_fail', ip }, gte: { created_at: since(LIMITS.ipWindowMin) }, limit: 100 }) : Promise.resolve({ rows: [] }),
  ]);
  if (byEmail.length >= LIMITS.emailFails) {
    const u = await s.findOne('users', { email: email.toLowerCase() });
    if (u && !(u.locked_until && new Date(u.locked_until).getTime() > Date.now())) {
      await s.update('users', { eq: { id: u.id } }, { locked_until: new Date(Date.now() + LIMITS.lockMin * 60_000).toISOString() });
      await logSecurity('account_locked', { ip, email, userId: u.id, detail: { fails: byEmail.length } });
      await s.insert('notifications', { user_id: u.id, title: 'Tentatives de connexion bloquées', body: `Plusieurs mots de passe erronés ont été essayés sur votre compte. Il est protégé ${LIMITS.lockMin} minutes. Si ce n’était pas vous, changez votre mot de passe et activez la double authentification.`, link: '/compte/parametres', read: false }).catch(() => {});
    }
  }
  if (byIp.length >= LIMITS.ipFails) await blockIp(ip, `${byIp.length} échecs de connexion en 1 heure (attaque par force brute probable)`, LIMITS.ipBlockHours);
}

export async function afterLoginOk(u: User, ip: string, ua: string) {
  const s = store();
  if (u.locked_until) await s.update('users', { eq: { id: u.id } }, { locked_until: null });
  const admin = u.role === 'admin' || u.role === 'superadmin';
  if (admin && ip && ip !== 'local') {
    const { rows: prev } = await s.list('security_events', { eq: { kind: 'login_ok', user_id: u.id }, gte: { created_at: since(60 * 24 * 60) }, limit: 200 });
    if (prev.length && !prev.some((e) => e.ip === ip)) {
      await logSecurity('admin_login_new_ip', { ip, email: u.email, userId: u.id, detail: { ua: ua.slice(0, 200) } });
      const { rows: admins } = await s.list('users', { in: { role: ['admin', 'superadmin'] }, limit: 20 });
      for (const a of admins) await s.insert('notifications', { user_id: a.id, title: 'Connexion administrateur depuis une nouvelle adresse', body: `${u.name} (${u.email}) s’est connecté depuis ${ip}. Si ce n’est pas normal, déconnectez ce compte depuis Sécurité.`, link: '/admin/securite', read: false }).catch(() => {});
      const { sendSimpleEmail } = await import('./emails');
      await sendSimpleEmail(u.email, 'OPALIS — nouvelle connexion administrateur', 'Nouvelle connexion à votre compte administrateur', `Une connexion vient d’avoir lieu depuis l’adresse ${ip}.\nAppareil : ${ua.slice(0, 160) || 'inconnu'}\n\nSi ce n’était pas vous, changez immédiatement votre mot de passe et déconnectez toutes les sessions depuis la page Sécurité.`, 'security_alert').catch(() => {});
    }
  }
  await logSecurity('login_ok', { ip, email: u.email, userId: u.id, detail: { ua: ua.slice(0, 200), role: u.role } });
}

export async function assertCanRegister(ip: string) {
  if (!ip || ip === 'local') return;
  const { rows } = await store().list('security_events', { eq: { kind: 'register', ip }, gte: { created_at: since(24 * 60) }, limit: 20 });
  if (rows.length >= LIMITS.registerPerIpDay) throw new HttpError(429, 'Trop de comptes créés depuis cette connexion aujourd’hui. Réessayez demain ou contactez-nous.');
}

/* ── Mots de passe ── */
const COMMON = new Set(['12345678', '123456789', '1234567890', 'password', 'motdepasse', 'azertyuiop', 'azerty123', 'qwerty123', 'qwertyuiop', '11111111', '00000000', '87654321', 'password1', 'iloveyou', 'abcd1234', 'abc12345', 'admin123', 'administrateur', 'opalis123', 'bienvenue', 'soleil123', 'benin2024', 'benin2025', 'benin2026', 'cotonou123', 'jesus123', 'dieuestbon', '12341234', '123123123', 'aaaaaaaa', 'passw0rd', 'football', 'liverpool', 'marseille']);
export function passwordProblem(pw: string, email = '', name = ''): string | null {
  if (pw.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.';
  if (pw.length > 200) return 'Mot de passe trop long.';
  const low = pw.toLowerCase();
  if (COMMON.has(low) || /^(.)\1+$/.test(pw) || (/^\d+$/.test(pw) && pw.length < 12)) return 'Ce mot de passe est trop facile à deviner. Mélangez lettres, chiffres et un signe (ex. : Mango!Porto24).';
  const local = email.split('@')[0]?.toLowerCase() ?? '';
  if (local.length >= 4 && low.includes(local)) return 'Le mot de passe ne doit pas contenir votre adresse e-mail.';
  const first = name.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  if (first.length >= 4 && (low === first || low.replace(/\d+$/, '') === first)) return 'Le mot de passe ne doit pas être votre prénom.';
  return null;
}
