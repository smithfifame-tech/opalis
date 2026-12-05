import { SignJWT, jwtVerify } from 'jose';

/* Jetons de session (compatibles Edge : utilisés par le middleware et le serveur). */

export const SESSION_COOKIE = 'opl_session';
export const SESSION_TTL = 60 * 60 * 24 * 14; // 14 jours

export interface SessionPayload { sub: string; role: 'customer' | 'admin' | 'superadmin'; name: string; email: string }

function secret() {
  const s = process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'opalis-demo-secret-change-me-in-production-0001';
  return new TextEncoder().encode(s);
}

export async function signSession(p: SessionPayload) {
  return new SignJWT({ role: p.role, name: p.name, email: p.email })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(p.sub).setIssuedAt().setExpirationTime(`${SESSION_TTL}s`).sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    return { sub: payload.sub, role: payload.role as SessionPayload['role'], name: String(payload.name ?? ''), email: String(payload.email ?? '') };
  } catch { return null; }
}
