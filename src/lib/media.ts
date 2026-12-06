/* Adresse publique de la photo de couverture d'un produit (utilisable côté navigateur et serveur).
   Le paramètre v change à chaque nouvelle photo : les navigateurs et le CDN gardent l'image en cache sans risque. */
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
export function coverSrc(p: { id: string; cover_image?: string | null } | null | undefined): string | null {
  if (!p?.cover_image) return null;
  if (/^https?:\/\//.test(p.cover_image) && !p.cover_image.includes('.blob.vercel-storage.com')) return p.cover_image;
  return `/api/cover/${p.id}?v=${hash(p.cover_image)}`;
}

export function shopBannerSrc(s: { id: string; banner?: string | null } | null | undefined): string | null {
  return s?.banner ? `/api/shop-logo/${s.id}?kind=banner&v=${hash(s.banner)}` : null;
}

/** Couverture automatique quand le vendeur n'a pas encore ajouté la sienne : une photo choisie selon son domaine. */
const AUTO_BANNERS: [RegExp, string][] = [
  [/couture|mode|textile|pagne|styl/i, 'photo-1558769132-cb1aea458c5e'],
  [/cuisine|recette|food|pâtiss|restaur/i, 'photo-1556910103-1c02745aae4d'],
  [/design|graph|figma|créa|photo/i, 'photo-1561070791-2526d30994b5'],
  [/code|dev|tech|web|informat|program/i, 'photo-1498050108023-c5249f4df085'],
  [/marketing|vente|business|entrepre|commerce|freelance/i, 'photo-1556761175-b413da4baf72'],
  [/finance|compta|argent|invest/i, 'photo-1554224155-6726b3ff858f'],
  [/santé|sport|fitness|bien-être|yoga/i, 'photo-1518611012118-696072aa579a'],
  [/langue|anglais|éducation|cours|école|formation/i, 'photo-1524995997946-a1c2e315a42f'],
];
export function autoBannerSrc(s: { id: string; specialty?: string | null; shop_name?: string }): string {
  const text = `${s.specialty ?? ''} ${s.shop_name ?? ''}`;
  const found = AUTO_BANNERS.find(([re]) => re.test(text));
  const fallback = ['photo-1497032628192-86f99bcd76bc', 'photo-1499750310107-5fef28a66643', 'photo-1612299273045-362a39972259'];
  const id = found ? found[1] : fallback[[...s.id].reduce((t, c) => t + c.charCodeAt(0), 0) % fallback.length];
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&h=500&q=75`;
}

export function shopLogoSrc(s: { id: string; logo?: string | null } | null | undefined): string | null {
  return s?.logo ? `/api/shop-logo/${s.id}?v=${hash(s.logo)}` : null;
}
