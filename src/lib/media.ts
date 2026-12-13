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

/** Photo de couverture automatique d'un produit sans couverture : choisie d'après son titre, puis son type. */
const COVER_PHOTOS: [RegExp, string][] = [
  [/audit|stratégie/i, 'photo-1552664730-d307ca884978'],
  [/meta|facebook|instagram|tiktok|réseaux|ads\b|publicit/i, 'photo-1563986768609-322da13575f3'],
  [/financ|argent|budget|épargne|invest/i, 'photo-1553729459-efe14ef6055d'],
  [/notion|organis|planning|agenda/i, 'photo-1517842645767-c639042777db'],
  [/productiv|habitude|focus/i, 'photo-1499951360447-b19be8fe80f5'],
  [/boutique|e-commerce|ecommerce|vendre en ligne/i, 'photo-1556742049-0cfed4f6a45d'],
  [/copywrit|rédac|écrire|écriture/i, 'photo-1455390582262-044cdead277a'],
  [/identité|logo|branding|graphi/i, 'photo-1561070791-2526d30994b5'],
  [/next|react|code|dévelop|program|javascript|python/i, 'photo-1498050108023-c5249f4df085'],
  [/business plan|plan d.affaires|prévisionnel/i, 'photo-1454165804606-c3d57bc86b40'],
  [/site|vitrine|web/i, 'photo-1467232004584-a241de8bcf5d'],
  [/contrat|juridique|légal|droit/i, 'photo-1450101499163-c8848c66ca85'],
  [/excel|donnée|data|analyse|tableau/i, 'photo-1551288049-bebda4e38f71'],
  [/figma|design|ui\b|ux\b|maquette/i, 'photo-1581291518857-4e27b48ff24e'],
  [/freelance|indépendant/i, 'photo-1522202176988-66273c2fd55f'],
  [/marketing|digital|vente|client/i, 'photo-1460925895917-afdab827c52f'],
  [/entrepren|business|startup|lancer/i, 'photo-1556761175-b413da4baf72'],
];
const COVER_BY_TYPE: Record<string, string> = {
  ebook: 'photo-1544716278-ca5e3f4abd8c', course: 'photo-1434030216411-0b793f4b4173',
  document: 'photo-1484480974693-6ca0a78fb36b', service: 'photo-1507679799987-c73779587ccf',
};
export function autoCoverPhoto(title: string, type: string, w = 600): string {
  const id = COVER_PHOTOS.find(([re]) => re.test(title))?.[1] ?? COVER_BY_TYPE[type] ?? COVER_BY_TYPE.ebook;
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${Math.round(w * 4 / 3)}&q=70`;
}
