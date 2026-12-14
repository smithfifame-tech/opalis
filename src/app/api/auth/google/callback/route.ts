import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { GOOGLE_COOKIE, googleFinish } from '@/lib/google';
import { isAdmin, loginWithGoogle } from '@/lib/auth';
import { siteUrl } from '@/lib/settings';
import { clientIp } from '@/lib/security';
import { assertIpAllowed } from '@/lib/guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Retour de Google : vérifie l'identité, ouvre la session (ou demande le code de double authentification). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const jar = await cookies();
  const saved = jar.get(GOOGLE_COOKIE)?.value;
  jar.delete({ name: GOOGLE_COOKIE, path: '/api/auth/google' });
  const fail = (msg: string) => NextResponse.redirect(`${siteUrl()}/connexion?erreur=${encodeURIComponent(msg)}`);
  if (u.searchParams.get('error')) return fail('Connexion avec Google annulée.');
  try {
    await assertIpAllowed(req.headers);
    const { profile, next } = await googleFinish(u.searchParams.get('code') ?? '', u.searchParams.get('state') ?? '', saved);
    const r = await loginWithGoogle(profile, { ip: clientIp(req.headers), ua: req.headers.get('user-agent') ?? '' });
    if (r.twofa) return NextResponse.redirect(`${siteUrl()}/connexion?etape=code${next ? `&next=${encodeURIComponent(next)}` : ''}`);
    const dest = next ?? (isAdmin(r.user) ? '/admin' : '/compte');
    return NextResponse.redirect(`${siteUrl()}${dest}`);
  } catch (e) {
    console.error('[google]', e);
    return fail((e as Error).message?.length < 160 ? (e as Error).message : 'Connexion avec Google impossible pour le moment.');
  }
}
