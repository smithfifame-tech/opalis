import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from './lib/session';

/* Première barrière (Edge) : sessions requises pour l'espace client, les lecteurs, l'administration
   et le paiement (un compte est obligatoire avant tout achat).
   Les pages revérifient côté serveur (rôle, statut du compte, droits sur le produit). */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // Mini-sites vendeurs : publics. « ?modele=… » affiche l'aperçu d'un modèle sans rien enregistrer.
  if (pathname.startsWith('/s/')) {
    const h = new Headers(req.headers);
    h.delete('x-site-preview');
    const m = req.nextUrl.searchParams.get('modele');
    if (m && /^[a-z]{2,20}$/.test(m)) h.set('x-site-preview', m);
    return NextResponse.next({ request: { headers: h } });
  }
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = '/connexion';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith('/admin') && session.role === 'customer') {
    const url = req.nextUrl.clone(); url.pathname = '/compte'; url.search = '?erreur=acces';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/compte/:path*', '/admin/:path*', '/lecteur/:path*', '/s/:path*', '/checkout', '/checkout/:path*', '/acheter/:path*'] };
