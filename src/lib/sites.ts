import type { Seller, SellerSite } from './types';

/* Mini-site gratuit de chaque vendeur : https://…/s/<slug>
   Tout ce qui est réglable par le vendeur vit dans sellers.site (jsonb). */

export const SITE_COLORS = [
  { name: 'Violet', hex: '#6428C8' }, { name: 'Nuit', hex: '#1F2A44' }, { name: 'Émeraude', hex: '#0F7B5F' }, { name: 'Océan', hex: '#0B6FA4' },
  { name: 'Corail', hex: '#E0533D' }, { name: 'Or', hex: '#B7791F' }, { name: 'Rose', hex: '#C2306B' }, { name: 'Noir', hex: '#111111' },
];
export const SITE_FONTS = { moderne: 'var(--font-geist-sans), system-ui, sans-serif', elegant: 'Georgia, "Times New Roman", serif', arrondi: 'ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif' } as const;

export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export interface SiteTheme extends Required<Pick<SellerSite, 'color' | 'theme' | 'font'>> { site: SellerSite; fontFamily: string; onColor: string }

/** Texte lisible (blanc ou noir) sur la couleur choisie. */
function contrastOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? '#111111' : '#FFFFFF';
}

export function siteTheme(s: Pick<Seller, 'site'>): SiteTheme {
  const site = (s.site ?? {}) as SellerSite;
  const color = isHex(site.color) ? site.color : '#6428C8';
  const font = site.font && site.font in SITE_FONTS ? site.font : 'moderne';
  return { site, color, theme: site.theme === 'dark' ? 'dark' : 'light', font, fontFamily: SITE_FONTS[font], onColor: contrastOn(color) };
}

export const sitePath = (slug: string) => `/s/${slug}`;

/** Nettoie les champs envoyés par le formulaire du vendeur. */
export function cleanSite(input: Record<string, unknown>, prev: SellerSite = {}): SellerSite {
  const t = (k: string, max: number) => (typeof input[k] === 'string' ? (input[k] as string).trim().slice(0, max) : undefined);
  const handle = (v?: string) => v?.replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\//i, '').replace(/^@/, '').replace(/[^\w.]/g, '').slice(0, 40) || undefined;
  const phone = (v?: string) => { const d = v?.replace(/[^\d+]/g, ''); return d && /^\+?\d{8,15}$/.test(d) ? d : undefined; };
  const email = (v?: string) => (v && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? v : undefined);
  const color = t('color', 7);
  const font = t('font', 10);
  return {
    ...prev,
    tagline: t('tagline', 120) ?? prev.tagline, hero_title: t('hero_title', 80) ?? prev.hero_title, cta_label: t('cta_label', 30) ?? prev.cta_label,
    about: t('about', 3000) ?? prev.about, announcement: t('announcement', 140) ?? prev.announcement,
    color: isHex(color) ? color : prev.color, theme: input.theme === 'dark' ? 'dark' : input.theme === 'light' ? 'light' : prev.theme,
    font: font === 'elegant' || font === 'arrondi' || font === 'moderne' ? font : prev.font,
    whatsapp: 'whatsapp' in input ? phone(t('whatsapp', 30)) : prev.whatsapp,
    instagram: 'instagram' in input ? handle(t('instagram', 80)) : prev.instagram,
    tiktok: 'tiktok' in input ? handle(t('tiktok', 80)) : prev.tiktok,
    email: 'email' in input ? email(t('email', 120)) : prev.email,
    featured_product_id: 'featured_product_id' in input ? (t('featured_product_id', 64) || null) : prev.featured_product_id,
    show_reviews: 'show_reviews' in input ? input.show_reviews === true || input.show_reviews === 'on' : prev.show_reviews,
  };
}
