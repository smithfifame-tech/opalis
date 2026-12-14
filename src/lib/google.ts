import 'server-only';
import crypto from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { siteUrl } from './settings';

/* Connexion avec Google (OpenID Connect, code d'autorisation + PKCE).
   Facultative : le bouton n'apparaît que si GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET sont définis dans Vercel. */

export const GOOGLE_COOKIE = 'opl_google';
export const googleConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const googleRedirectUri = () => `${siteUrl()}/api/auth/google/callback`;
const b64url = (b: Buffer) => b.toString('base64url');
const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export const safeNext = (n: unknown) => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') ? n.slice(0, 300) : null);

export function googleStart(next: string | null) {
  const state = b64url(crypto.randomBytes(24));
  const nonce = b64url(crypto.randomBytes(24));
  const verifier = b64url(crypto.randomBytes(48));
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: googleRedirectUri(), response_type: 'code', scope: 'openid email profile',
    state, nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account', access_type: 'online',
  }).toString();
  return { url: url.toString(), cookie: JSON.stringify({ state, nonce, verifier, next }) };
}

export interface GoogleProfile { sub: string; email: string; name: string; picture?: string }

/** Échange le code contre l'identité Google, après avoir vérifié l'état, le nonce et la signature de Google. */
export async function googleFinish(code: string, state: string, cookieValue: string | undefined): Promise<{ profile: GoogleProfile; next: string | null }> {
  let saved: { state?: string; nonce?: string; verifier?: string; next?: string | null } = {};
  try { saved = JSON.parse(cookieValue ?? '{}'); } catch { /* cookie absent ou altéré */ }
  if (!saved.state || !saved.verifier || !state || saved.state !== state)
    throw new Error('La demande de connexion a expiré. Recommencez.');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: googleRedirectUri(), grant_type: 'authorization_code', code_verifier: saved.verifier }),
  });
  const data = (await res.json().catch(() => ({}))) as { id_token?: string; error?: string };
  if (!res.ok || !data.id_token) throw new Error('Google n’a pas confirmé la connexion. Réessayez.');
  const { payload } = await jwtVerify(data.id_token, JWKS, { issuer: ['https://accounts.google.com', 'accounts.google.com'], audience: process.env.GOOGLE_CLIENT_ID! });
  if (payload.nonce !== saved.nonce) throw new Error('La demande de connexion n’est pas valide. Recommencez.');
  const email = String(payload.email ?? '').toLowerCase();
  if (!email || payload.email_verified !== true) throw new Error('Votre adresse Google n’est pas vérifiée.');
  return { profile: { sub: String(payload.sub), email, name: String(payload.name ?? email.split('@')[0]).slice(0, 100), picture: typeof payload.picture === 'string' ? payload.picture : undefined }, next: safeNext(saved.next) };
}
