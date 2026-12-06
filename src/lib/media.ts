/* Adresse publique de la photo de couverture d'un produit (utilisable côté navigateur et serveur).
   Le paramètre v change à chaque nouvelle photo : les navigateurs et le CDN gardent l'image en cache sans risque. */
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
export function coverSrc(p: { id: string; cover_image?: string | null } | null | undefined): string | null {
  if (!p?.cover_image) return null;
  if (/^https?:\/\//.test(p.cover_image) && !p.cover_image.includes('.blob.vercel-storage.com')) return p.cover_image;
  return `/api/cover/${p.id}?v=${hash(p.cover_image)}`;
}

export function shopLogoSrc(s: { id: string; logo?: string | null } | null | undefined): string | null {
  return s?.logo ? `/api/shop-logo/${s.id}?v=${hash(s.logo)}` : null;
}
