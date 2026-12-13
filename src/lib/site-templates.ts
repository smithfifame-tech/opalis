/* Modèles de mini-site vendeur.
   Offre gratuite : 3 modèles. Offre Pro : les 30.
   Chaque modèle fixe une mise en page (en-tête, accueil, cartes produits), une typographie,
   une ambiance de couleurs et des valeurs par défaut que le vendeur peut ensuite changer
   (couleur, fond clair/sombre, style d'écriture, textes, logo, bannière). */

export type HeaderStyle = 'bar' | 'center' | 'float' | 'line';
export type HeroStyle = 'banner' | 'split' | 'centered' | 'editorial' | 'minimal' | 'poster' | 'framed' | 'covers';
export type CardStyle = 'shelf' | 'flat' | 'overlay' | 'row' | 'tile' | 'outline';
export type Tone = 'blanc' | 'creme' | 'pierre' | 'nuit' | 'teinte' | 'sable' | 'encre';
export type Deco = 'none' | 'grid' | 'dots' | 'glow' | 'stripes' | 'arcs';
export type FontKey = 'geist' | 'bricolage' | 'fraunces' | 'manrope' | 'unbounded' | 'outfit' | 'playfair' | 'syne' | 'space' | 'dmserif' | 'cormorant' | 'sora' | 'archivo';

export interface SiteTemplate {
  id: string; name: string; tier: 'free' | 'pro'; pitch: string;
  header: HeaderStyle; hero: HeroStyle; cards: CardStyle;
  tone: Tone; mode: 'light' | 'dark'; color: string; deco: Deco;
  title: FontKey; body: FontKey; weight: number; tracking: string; radius: number; pill?: boolean;
}

const T = (id: string, name: string, tier: 'free' | 'pro', pitch: string, header: HeaderStyle, hero: HeroStyle, cards: CardStyle, tone: Tone, mode: 'light' | 'dark', color: string, deco: Deco, title: FontKey, body: FontKey, weight: number, tracking: string, radius: number, pill = false): SiteTemplate =>
  ({ id, name, tier, pitch, header, hero, cards, tone, mode, color, deco, title, body, weight, tracking, radius, pill });

export const SITE_TEMPLATES: SiteTemplate[] = [
  // ── Offre gratuite ──
  T('atelier', 'Atelier', 'free', 'Grande photo d’accueil, produits présentés sur étagère.', 'bar', 'banner', 'shelf', 'blanc', 'light', '#6428C8', 'none', 'bricolage', 'geist', 650, '-0.025em', 12),
  T('boutique', 'Boutique', 'free', 'Texte et photo côte à côte, ambiance chaleureuse et soignée.', 'center', 'split', 'flat', 'creme', 'light', '#B4502D', 'none', 'fraunces', 'manrope', 560, '-0.02em', 6),
  T('neon', 'Néon', 'free', 'Fond nuit, grand titre centré et halo de couleur.', 'float', 'centered', 'overlay', 'nuit', 'dark', '#6D5BFF', 'glow', 'unbounded', 'outfit', 640, '-0.03em', 20, true),
  // ── Offre Pro ──
  T('magazine', 'Magazine', 'pro', 'Mise en page de revue : grand titre, filets et lecture en liste.', 'line', 'editorial', 'row', 'blanc', 'light', '#111111', 'none', 'playfair', 'geist', 600, '-0.02em', 0),
  T('savane', 'Savane', 'pro', 'Affiche couleur soleil, typographie large et tuiles franches.', 'bar', 'poster', 'tile', 'sable', 'light', '#D99A06', 'none', 'syne', 'manrope', 720, '-0.03em', 4),
  T('epure', 'Épure', 'pro', 'Noir sur blanc, beaucoup d’espace, cartes à contour.', 'line', 'minimal', 'outline', 'encre', 'light', '#111111', 'none', 'space', 'space', 600, '-0.04em', 0),
  T('couverture', 'Couverture', 'pro', 'Vos couvertures d’ebooks en éventail dès l’accueil.', 'bar', 'covers', 'shelf', 'teinte', 'light', '#7B2D6B', 'none', 'dmserif', 'outfit', 400, '-0.01em', 10),
  T('galerie', 'Galerie', 'pro', 'Photo encadrée façon galerie d’art, fond sombre élégant.', 'float', 'framed', 'overlay', 'pierre', 'dark', '#2FA37C', 'none', 'cormorant', 'manrope', 600, '-0.01em', 2, true),
  T('studio', 'Studio', 'pro', 'Quadrillage d’architecte, bleu cobalt, lignes nettes.', 'line', 'split', 'flat', 'blanc', 'light', '#1F4FD8', 'grid', 'sora', 'sora', 620, '-0.035em', 14),
  T('kente', 'Kente', 'pro', 'Bandes colorées et titres massifs, énergie de marché.', 'center', 'poster', 'tile', 'creme', 'light', '#B3122E', 'stripes', 'unbounded', 'outfit', 700, '-0.03em', 0),
  T('lagune', 'Lagune', 'pro', 'Photo plein écran et cartes arrondies, fraîcheur côtière.', 'float', 'banner', 'flat', 'nuit', 'light', '#0E8A8A', 'none', 'outfit', 'outfit', 640, '-0.03em', 24, true),
  T('coton', 'Coton', 'pro', 'Douceur des pois, titre centré, produits en liste claire.', 'center', 'centered', 'row', 'creme', 'light', '#C2306B', 'dots', 'fraunces', 'manrope', 520, '-0.02em', 18),
  T('ebene', 'Ébène', 'pro', 'Noir profond et or, mise en page de revue de luxe.', 'bar', 'editorial', 'overlay', 'encre', 'dark', '#C9A227', 'none', 'cormorant', 'manrope', 600, '0em', 0),
  T('pixel', 'Pixel', 'pro', 'Grille technique et vert vif, pour le numérique et le code.', 'line', 'centered', 'outline', 'encre', 'dark', '#A3D600', 'grid', 'space', 'space', 600, '-0.04em', 0),
  T('academie', 'Académie', 'pro', 'Sérieux et lisible, idéal pour les formations.', 'center', 'split', 'row', 'nuit', 'light', '#0B6FA4', 'none', 'archivo', 'manrope', 680, '-0.025em', 8),
  T('marche', 'Marché', 'pro', 'Couvertures mises en avant, orange chaleureux, tuiles vives.', 'bar', 'covers', 'tile', 'teinte', 'light', '#E2620E', 'none', 'bricolage', 'geist', 700, '-0.03em', 16),
  T('velours', 'Velours', 'pro', 'Prune profonde, halo doux, photo encadrée.', 'center', 'framed', 'shelf', 'teinte', 'dark', '#B0479A', 'glow', 'playfair', 'outfit', 600, '-0.015em', 12),
  T('horizon', 'Horizon', 'pro', 'Ciel clair, grande photo et cartes aérées.', 'line', 'banner', 'flat', 'pierre', 'light', '#2B8BD6', 'none', 'sora', 'sora', 600, '-0.03em', 6),
  T('signature', 'Signature', 'pro', 'Serif de créateur, noir et crème, sobriété absolue.', 'center', 'minimal', 'flat', 'creme', 'light', '#1B1B1B', 'none', 'dmserif', 'manrope', 400, '-0.01em', 0),
  T('aurore', 'Aurore', 'pro', 'Lueur corail au lever du jour, formes rondes.', 'float', 'centered', 'shelf', 'teinte', 'light', '#E0533D', 'glow', 'syne', 'outfit', 700, '-0.035em', 22, true),
  T('foret', 'Forêt', 'pro', 'Vert sous-bois, serif organique, cartes à contour.', 'bar', 'split', 'outline', 'pierre', 'light', '#2F5D3A', 'none', 'fraunces', 'archivo', 560, '-0.02em', 4),
  T('metropole', 'Métropole', 'pro', 'Affiche urbaine, bleu nuit et liste dense.', 'line', 'poster', 'row', 'blanc', 'light', '#1446A0', 'none', 'archivo', 'archivo', 800, '-0.04em', 0),
  T('cristal', 'Cristal', 'pro', 'Couvertures flottantes dans un halo bleu glacier.', 'float', 'covers', 'overlay', 'nuit', 'dark', '#22A6C9', 'glow', 'outfit', 'outfit', 650, '-0.03em', 18, true),
  T('bazar', 'Bazar', 'pro', 'Revue joyeuse à pois, vert menthe et tuiles.', 'center', 'editorial', 'tile', 'sable', 'light', '#13996F', 'dots', 'unbounded', 'manrope', 640, '-0.03em', 10),
  T('prestige', 'Prestige', 'pro', 'Cadre doré sur fond noir, pour les offres haut de gamme.', 'line', 'framed', 'outline', 'encre', 'dark', '#D4AF37', 'none', 'cormorant', 'manrope', 600, '0.01em', 0),
  T('zen', 'Zen', 'pro', 'Calme, vert sauge, formes très arrondies.', 'float', 'minimal', 'row', 'pierre', 'light', '#5E8C6A', 'none', 'manrope', 'manrope', 600, '-0.03em', 28, true),
  T('energie', 'Énergie', 'pro', 'Orange électrique et diagonales, pour vendre vite.', 'center', 'banner', 'tile', 'nuit', 'dark', '#FF6B1A', 'stripes', 'unbounded', 'space', 700, '-0.03em', 6),
  T('papier', 'Papier', 'pro', 'Le charme d’un livre imprimé : crème, encre bleue, filets.', 'line', 'editorial', 'shelf', 'creme', 'light', '#1F2A44', 'none', 'playfair', 'manrope', 560, '-0.015em', 2),
  T('pop', 'Pop', 'pro', 'Rose franc, pois et cartes bien rondes, très accrocheur.', 'float', 'poster', 'flat', 'teinte', 'light', '#E5307A', 'dots', 'syne', 'outfit', 760, '-0.035em', 24, true),
  T('carbone', 'Carbone', 'pro', 'Noir mat, rouge vif et quadrillage, style performance.', 'bar', 'split', 'overlay', 'encre', 'dark', '#E11D2E', 'grid', 'space', 'space', 650, '-0.04em', 8),
];

export const DEFAULT_TEMPLATE = SITE_TEMPLATES[0];
export const FREE_TEMPLATES = SITE_TEMPLATES.filter((t) => t.tier === 'free');
export const PRO_TEMPLATES = SITE_TEMPLATES.filter((t) => t.tier === 'pro');
export const findTemplate = (id: unknown) => SITE_TEMPLATES.find((t) => t.id === id) ?? null;

/** Modèle réellement affiché : un modèle Pro n'est servi que si l'offre Pro est active. */
export function resolveTemplate(id: unknown, pro: boolean): SiteTemplate {
  const t = findTemplate(id);
  if (!t) return DEFAULT_TEMPLATE;
  return t.tier === 'pro' && !pro ? DEFAULT_TEMPLATE : t;
}

/* Ambiances de couleur, chacune en version claire et sombre (le vendeur peut inverser). */
type Palette = { bg: string; surface: string; ink: string; muted: string; line: string };
const TONES: Record<Tone, { light: Palette; dark: Palette }> = {
  blanc: { light: { bg: '#FFFFFF', surface: '#FFFFFF', ink: '#14151A', muted: '#5B6070', line: '#E5E6EB' }, dark: { bg: '#0E0F13', surface: '#17181E', ink: '#F4F5F7', muted: '#A2A7B4', line: '#2A2D36' } },
  creme: { light: { bg: '#F7F2EA', surface: '#FFFDF8', ink: '#2A2119', muted: '#6E6253', line: '#E4D9C8' }, dark: { bg: '#1B1712', surface: '#251F18', ink: '#F3ECE1', muted: '#B9AC99', line: '#3B3328' } },
  pierre: { light: { bg: '#EDF0EE', surface: '#F8FAF9', ink: '#18211D', muted: '#5A6661', line: '#D5DCD8' }, dark: { bg: '#101513', surface: '#18201C', ink: '#EAF0EC', muted: '#9DAAA3', line: '#27322D' } },
  nuit: { light: { bg: '#EEF2F9', surface: '#FFFFFF', ink: '#0F1A2E', muted: '#55627B', line: '#D8E0EE' }, dark: { bg: '#090E1C', surface: '#111A2E', ink: '#EEF2FB', muted: '#97A3BD', line: '#1F2A45' } },
  teinte: {
    light: { bg: 'color-mix(in srgb, var(--brand) 7%, #FFFFFF)', surface: '#FFFFFF', ink: 'color-mix(in srgb, var(--brand) 25%, #111111)', muted: 'color-mix(in srgb, var(--brand) 18%, #5E5E66)', line: 'color-mix(in srgb, var(--brand) 16%, #E8E8EC)' },
    dark: { bg: 'color-mix(in srgb, var(--brand) 16%, #0B0B10)', surface: 'color-mix(in srgb, var(--brand) 10%, #15151B)', ink: '#F6F2F8', muted: 'color-mix(in srgb, var(--brand) 25%, #A8A6B2)', line: 'color-mix(in srgb, var(--brand) 22%, #26262E)' },
  },
  sable: { light: { bg: '#F3E9DA', surface: '#FBF5EB', ink: '#33230F', muted: '#77634A', line: '#E2D2B9' }, dark: { bg: '#1C150C', surface: '#271E12', ink: '#F5EBDC', muted: '#BCA788', line: '#3D3020' } },
  encre: { light: { bg: '#FAFAFA', surface: '#FFFFFF', ink: '#000000', muted: '#4A4A4A', line: '#111111' }, dark: { bg: '#050505', surface: '#0D0D0D', ink: '#FFFFFF', muted: '#A3A3A3', line: '#2E2E2E' } },
};
export const tonePalette = (tone: Tone, mode: 'light' | 'dark') => TONES[tone][mode];

export const FONT_STACK: Record<FontKey, string> = {
  geist: 'var(--font-geist-sans), system-ui, sans-serif', bricolage: 'var(--font-display), system-ui, sans-serif',
  fraunces: 'var(--f-fraunces), Georgia, serif', manrope: 'var(--f-manrope), system-ui, sans-serif', unbounded: 'var(--f-unbounded), system-ui, sans-serif',
  outfit: 'var(--f-outfit), system-ui, sans-serif', playfair: 'var(--f-playfair), Georgia, serif', syne: 'var(--f-syne), system-ui, sans-serif',
  space: 'var(--f-space), system-ui, sans-serif', dmserif: 'var(--f-dmserif), Georgia, serif', cormorant: 'var(--f-cormorant), Georgia, serif',
  sora: 'var(--f-sora), system-ui, sans-serif', archivo: 'var(--f-archivo), system-ui, sans-serif',
};

/** Styles d'écriture que le vendeur peut imposer à la place de ceux du modèle. */
export const WRITING_STYLES = {
  moderne: { label: 'Moderne', title: 'geist', body: 'geist', weight: 620 },
  elegant: { label: 'Élégant', title: 'fraunces', body: 'manrope', weight: 540 },
  arrondi: { label: 'Arrondi', title: 'outfit', body: 'outfit', weight: 620 },
  affiche: { label: 'Affiche', title: 'unbounded', body: 'outfit', weight: 680 },
  classique: { label: 'Classique', title: 'playfair', body: 'manrope', weight: 600 },
} as const satisfies Record<string, { label: string; title: FontKey; body: FontKey; weight: number }>;
export type WritingStyle = keyof typeof WRITING_STYLES;
export const isWritingStyle = (v: unknown): v is WritingStyle => typeof v === 'string' && v in WRITING_STYLES;
