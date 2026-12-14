import { NextResponse } from 'next/server';
import { GOOGLE_COOKIE, googleConfigured, googleStart, safeNext } from '@/lib/google';
import { siteUrl } from '@/lib/settings';
import { clientIp, rateLimit } from '@/lib/security';
import { ipBlock } from '@/lib/guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Démarre « Continuer avec Google ». */
export async function GET(req: Request) {
  const back = (msg: string) => NextResponse.redirect(`${siteUrl()}/connexion?erreur=${encodeURIComponent(msg)}`);
  if (!googleConfigured()) return back('La connexion avec Google n’est pas encore disponible.');
  const ip = clientIp(req.headers);
  if (!rateLimit(`g:${ip}`, 15, 60_000) || (await ipBlock(ip))) return back('Trop de tentatives. Réessayez dans un instant.');
  const { url, cookie } = googleStart(safeNext(new URL(req.url).searchParams.get('next')));
  const res = NextResponse.redirect(url);
  res.cookies.set(GOOGLE_COOKIE, cookie, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth/google', maxAge: 600 });
  return res;
}
