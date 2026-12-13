import type { CSSProperties } from 'react';
import type { Seller, SellerSite } from './types';
import { FONT_STACK, WRITING_STYLES, findTemplate, isWritingStyle, resolveTemplate, tonePalette, type SiteTemplate } from './site-templates';

/* Mini-site gratuit de chaque vendeur : https://…/s/<slug>
   Tout ce qui est réglable par le vendeur vit dans sellers.site (jsonb).
   Le modèle donne la mise en page et les valeurs par défaut ; les choix du vendeur passent devant. */

export const SITE_COLORS = [
  { name: 'Violet', hex: '#6428C8' }, { name: 'Nuit', hex: '#1F2A44' }, { name: 'Émeraude', hex: '#0F7B5F' }, { name: 'Océan', hex: '#0B6FA4' },
  { name: 'Corail', hex: '#E0533D' }, { name: 'Or', hex: '#B7791F' }, { name: 'Rose', hex: '#C2306B' }, { name: 'Noir', hex: '#111111' },
];

const isPro = (s: Pick<Seller, 'plan' | 'pro_until'>) => Boolean(s.plan === 'pro' && s.pro_until && new Date(s.pro_until).getTime() > Date.now());

export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export interface SiteTheme {
  site: SellerSite; tpl: SiteTemplate; pro: boolean;
  color: string; onColor: string; theme: 'light' | 'dark'; dark: boolean;
  /** Le vendeur a-t-il imposé sa couleur / son fond / son style d'écriture ? */
  own: { color: boolean; theme: boolean; font: boolean };
  style: CSSProperties;
}

/** Texte lisible (blanc ou noir) sur la couleur choisie. */
export function contrastOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Le texte qui contraste le plus (rapport WCAG) avec la couleur.
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#111111' : '#FFFFFF';
}

/** Variables CSS d'un modèle (utilisées par le site et par les aperçus de l'éditeur). */
export function templateStyle(tpl: SiteTemplate, o: { color?: string; theme?: 'light' | 'dark'; font?: SellerSite['font'] } = {}): CSSProperties {
  const color = isHex(o.color) ? o.color : tpl.color;
  const mode = o.theme ?? tpl.mode;
  const pal = tonePalette(tpl.tone, mode);
  const w = o.font && isWritingStyle(o.font) ? WRITING_STYLES[o.font] : null;
  const v = (k: string, val: string | number) => [`--${k}`, String(val)] as const;
  return Object.fromEntries([
    v('brand', color), v('on-brand', contrastOn(color)),
    v('bg', pal.bg), v('surface', pal.surface), v('ink', pal.ink), v('muted', pal.muted), v('line', pal.line),
    v('soft', `color-mix(in srgb, ${color} ${mode === 'dark' ? 18 : 9}%, ${mode === 'dark' ? '#000' : '#fff'})`),
    v('radius', `${tpl.radius}px`), v('btn-radius', tpl.pill ? '999px' : `${Math.min(tpl.radius, 12)}px`),
    v('font-title', FONT_STACK[w?.title ?? tpl.title]), v('font-body', FONT_STACK[w?.body ?? tpl.body]),
    v('cover-ink', `color-mix(in srgb, ${color} 42%, #08070c)`), v('cover-accent', `color-mix(in srgb, ${color} 45%, #fff)`), v('cover-font', FONT_STACK[w?.title ?? tpl.title]),
    v('title-weight', w?.weight ?? tpl.weight), v('title-tracking', w ? '-0.02em' : tpl.tracking),
  ]) as CSSProperties;
}

export function siteTheme(s: Pick<Seller, 'site' | 'plan' | 'pro_until'>, preview?: string | null): SiteTheme {
  const site = (s.site ?? {}) as SellerSite;
  const pro = isPro(s);
  // L'aperçu d'un modèle (lien « Aperçu » de l'éditeur) montre n'importe quel modèle, sans rien enregistrer.
  const tpl = preview && findTemplate(preview) ? findTemplate(preview)! : resolveTemplate(site.template, pro);
  const own = { color: isHex(site.color), theme: site.theme === 'light' || site.theme === 'dark', font: isWritingStyle(site.font) };
  const color = own.color ? site.color! : tpl.color;
  const theme = own.theme ? site.theme! : tpl.mode;
  return { site, tpl, pro, color, onColor: contrastOn(color), theme, dark: theme === 'dark', own, style: templateStyle(tpl, { color, theme, font: site.font }) };
}

export const sitePath = (slug: string) => `/s/${slug}`;

/** Nettoie les champs envoyés par le formulaire du vendeur. « modele » remet la valeur du modèle. */
export function cleanSite(input: Record<string, unknown>, prev: SellerSite = {}, opts: { pro?: boolean } = {}): SellerSite {
  const t = (k: string, max: number) => (typeof input[k] === 'string' ? (input[k] as string).trim().slice(0, max) : undefined);
  const handle = (v?: string) => v?.replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\//i, '').replace(/^@/, '').replace(/[^\w.]/g, '').slice(0, 40) || undefined;
  const phone = (v?: string) => { const d = v?.replace(/[^\d+]/g, ''); return d && /^\+?\d{8,15}$/.test(d) ? d : undefined; };
  const email = (v?: string) => (v && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? v : undefined);
  const color = t('color', 10);
  const font = t('font', 12);
  let template = prev.template;
  if ('template' in input) {
    const tpl = findTemplate(t('template', 30));
    if (!tpl) throw new Error('Choisissez un modèle dans la liste.');
    if (tpl.tier === 'pro' && !opts.pro) throw new Error(`Le modèle « ${tpl.name} » fait partie de l’offre Pro. Passez Pro pour l’utiliser.`);
    template = tpl.id;
  }
  return {
    ...prev,
    template,
    tagline: t('tagline', 120) ?? prev.tagline, hero_title: t('hero_title', 80) ?? prev.hero_title, cta_label: t('cta_label', 30) ?? prev.cta_label,
    about: t('about', 3000) ?? prev.about, announcement: t('announcement', 140) ?? prev.announcement,
    color: color === 'modele' ? undefined : isHex(color) ? color : prev.color,
    theme: input.theme === 'dark' ? 'dark' : input.theme === 'light' ? 'light' : input.theme === 'modele' ? undefined : prev.theme,
    font: font === 'modele' ? undefined : isWritingStyle(font) ? font : prev.font,
    whatsapp: 'whatsapp' in input ? phone(t('whatsapp', 30)) : prev.whatsapp,
    instagram: 'instagram' in input ? handle(t('instagram', 80)) : prev.instagram,
    tiktok: 'tiktok' in input ? handle(t('tiktok', 80)) : prev.tiktok,
    email: 'email' in input ? email(t('email', 120)) : prev.email,
    featured_product_id: 'featured_product_id' in input ? (t('featured_product_id', 64) || null) : prev.featured_product_id,
    show_reviews: 'show_reviews' in input ? input.show_reviews === true || input.show_reviews === 'on' : prev.show_reviews,
  };
}
