import { SignJWT, jwtVerify } from 'jose';

/* Jetons de session (compatibles Edge : utilisés par le middleware et le serveur). */

export const SESSION_COOKIE = 'opl_session';
export const SESSION_TTL = 60 * 60 * 24 * 14; // 14 jours

export interface SessionPayload { sub: string; role: 'customer' | 'admin' | 'superadmin'; name: string; email: string; /** version de session : toute session plus ancienne est refusée */ v?: number }

function secret() {
  const s = process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'opalis-demo-secret-change-me-in-production-0001';
  return new TextEncoder().encode(s);
}

export async function signSession(p: SessionPayload) {
  return new SignJWT({ role: p.role, name: p.name, email: p.email, v: p.v ?? 0 })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(p.sub).setIssuedAt().setExpirationTime(`${SESSION_TTL}s`).sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    return { sub: payload.sub, role: payload.role as SessionPayload['role'], name: String(payload.name ?? ''), email: String(payload.email ?? ''), v: Number(payload.v ?? 0) };
  } catch { return null; }
}

/* Connexion en deux étapes (Google + double authentification) : jeton d'attente de 5 minutes,
   signé avec une clé DIFFÉRENTE de celle des sessions, pour qu'il ne puisse jamais servir de session. */
export const PENDING_COOKIE = 'opl_2fa';
const pendingKey = () => new TextEncoder().encode(`${process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'opalis-demo-secret-change-me-in-production-0001'}|2fa-pending`);
export async function signPending2fa(sub: string) {
  return new SignJWT({ p: '2fa' }).setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setAudience('opl-2fa').setIssuedAt().setExpirationTime('5m').sign(pendingKey());
}
export async function verifyPending2fa(token: string | undefined) {
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, pendingKey(), { algorithms: ['HS256'], audience: 'opl-2fa' }); return payload.sub ?? null; }
  catch { return null; }
}
