/* Page Facebook des vendeurs.
   On ne stocke QUE l'adresse publique de la page : jamais d'e-mail ni de mot de passe Facebook
   (les conditions de Meta l'interdisent et ce serait un risque énorme pour les vendeurs).
   L'affichage passe par le « Page Plugin » officiel de Facebook (iframe), qui ne demande aucun identifiant. */

const HOSTS = /^(?:www\.|m\.|web\.|business\.)?(?:facebook\.com|fb\.com|fb\.me)$/i;
const RESERVED = /^(?:login|share|sharer|dialog|plugins|groups|events|marketplace|watch|gaming|help|policies|settings|messages|notifications|home\.php)$/i;

/** Vérifie et normalise l'adresse d'une page Facebook. Renvoie null si l'adresse n'est pas celle d'une page. */
export function normalizeFacebookUrl(input: string): string | null {
  let raw = input.trim();
  if (!raw) return null;
  if (/^@?[a-z0-9.]{5,50}$/i.test(raw) && !raw.includes('/')) raw = `https://www.facebook.com/${raw.replace(/^@/, '')}`;
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (!HOSTS.test(u.hostname)) return null;
  const parts = u.pathname.split('/').filter(Boolean);
  if (!parts.length) return null;
  // facebook.com/profile.php?id=123 (pages « nouvelle expérience ») ou facebook.com/people/Nom/123
  if (parts[0] === 'profile.php') {
    const id = u.searchParams.get('id');
    return id && /^\d{5,25}$/.test(id) ? `https://www.facebook.com/profile.php?id=${id}` : null;
  }
  if (parts[0] === 'pages' || parts[0] === 'people') {
    const slug = parts.slice(1, 3).join('/');
    return slug && /^[\p{L}\p{N}._\-/%]+$/u.test(slug) ? `https://www.facebook.com/${parts[0]}/${slug}` : null;
  }
  if (RESERVED.test(parts[0]) || !/^[a-z0-9.\-]{2,80}$/i.test(parts[0])) return null;
  return `https://www.facebook.com/${parts[0]}`;
}

/** Adresse de l'iframe officielle « Page Plugin ». */
export function facebookEmbedSrc(pageUrl: string, opts: { height?: number; tabs?: boolean; smallHeader?: boolean } = {}) {
  const q = new URLSearchParams({
    href: pageUrl, tabs: opts.tabs === false ? '' : 'timeline', width: '500', height: String(opts.height ?? 560),
    small_header: opts.smallHeader ? 'true' : 'false', adapt_container_width: 'true', hide_cover: 'false', show_facepile: 'true',
  });
  return `https://www.facebook.com/plugins/page.php?${q.toString()}`;
}
