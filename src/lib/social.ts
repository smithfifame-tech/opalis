/* Réseaux sociaux : chaque utilisateur colle simplement le lien public de sa page ou de son profil.
   Aucun identifiant, aucun accès développeur : OPALIS n'enregistre que l'adresse publique.
   Le « boost » met la page en avant SUR OPALIS (accueil, page « Pages à découvrir », boutique) —
   ce n'est pas une publicité payante à l'intérieur du réseau concerné. */

import { normalizeFacebookUrl } from './facebook';

export type NetworkKey = 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'google' | 'linkedin' | 'x' | 'snapchat' | 'pinterest';

export interface NetworkInfo {
  key: NetworkKey; name: string; what: string;
  /** Fond de la tuile du logo (couleur officielle de la marque) et couleur du logo dessus */
  bg: string; glyph: 'white' | 'black';
  placeholder: string;
}

export const NETWORKS: NetworkInfo[] = [
  { key: 'facebook', name: 'Facebook', what: 'Page Facebook', bg: '#0866FF', glyph: 'white', placeholder: 'https://www.facebook.com/MaBoutique' },
  { key: 'instagram', name: 'Instagram', what: 'Compte Instagram', bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)', glyph: 'white', placeholder: 'https://www.instagram.com/maboutique' },
  { key: 'tiktok', name: 'TikTok', what: 'Compte TikTok', bg: '#000000', glyph: 'white', placeholder: 'https://www.tiktok.com/@maboutique' },
  { key: 'youtube', name: 'YouTube', what: 'Chaîne YouTube', bg: '#FF0000', glyph: 'white', placeholder: 'https://www.youtube.com/@MaChaine' },
  { key: 'google', name: 'Google', what: 'Fiche Google (établissement)', bg: '#4285F4', glyph: 'white', placeholder: 'https://maps.app.goo.gl/…' },
  { key: 'linkedin', name: 'LinkedIn', what: 'Page ou profil LinkedIn', bg: '#0A66C2', glyph: 'white', placeholder: 'https://www.linkedin.com/company/maboutique' },
  { key: 'x', name: 'X', what: 'Compte X (Twitter)', bg: '#000000', glyph: 'white', placeholder: 'https://x.com/maboutique' },
  { key: 'snapchat', name: 'Snapchat', what: 'Profil Snapchat', bg: '#FFFC00', glyph: 'black', placeholder: 'https://www.snapchat.com/add/maboutique' },
  { key: 'pinterest', name: 'Pinterest', what: 'Compte Pinterest', bg: '#E60023', glyph: 'white', placeholder: 'https://www.pinterest.com/maboutique' },
];

export const networkInfo = (k: string) => NETWORKS.find((n) => n.key === k) ?? null;
export const isNetworkKey = (k: string): k is NetworkKey => NETWORKS.some((n) => n.key === k);

/** Logo officiel de la marque, servi par la bibliothèque Simple Icons (version figée). */
export const networkLogoSrc = (k: NetworkKey) => `https://cdn.jsdelivr.net/npm/simple-icons@9.21.0/icons/${k}.svg`;

const HANDLE = /^@?[a-z0-9._-]{2,40}$/i;

function toUrl(raw: string): URL | null {
  let s = raw.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try { const u = new URL(s); return u.protocol === 'https:' || u.protocol === 'http:' ? u : null; } catch { return null; }
}
const host = (u: URL) => u.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.|web\.)/, '');
const parts = (u: URL) => u.pathname.split('/').filter(Boolean).map((p) => decodeURIComponent(p));
const clean = (h: string) => h.replace(/^@/, '').trim();
const okSeg = (s: string) => /^[\p{L}\p{N}._\-]{2,80}$/u.test(s);

/** Vérifie que le lien correspond bien au réseau choisi et le normalise. */
export function normalizeSocialUrl(network: NetworkKey, input: string): { url: string; handle: string } | null {
  const raw = input.trim().slice(0, 300);
  if (!raw) return null;
  const bare = HANDLE.test(raw) && !raw.includes('/') && !raw.includes('.com');

  switch (network) {
    case 'facebook': {
      const url = normalizeFacebookUrl(raw);
      if (!url) return null;
      const u = new URL(url);
      return { url, handle: u.searchParams.get('id') ? 'Page Facebook' : parts(u).slice(-1)[0] };
    }
    case 'instagram': case 'tiktok': case 'x': case 'pinterest': case 'snapchat': {
      const base: Record<string, string> = { instagram: 'https://www.instagram.com/', tiktok: 'https://www.tiktok.com/@', x: 'https://x.com/', pinterest: 'https://www.pinterest.com/', snapchat: 'https://www.snapchat.com/add/' };
      if (bare) { const h = clean(raw); return okSeg(h) ? { url: base[network] + h, handle: `@${h}` } : null; }
      const u = toUrl(raw); if (!u) return null;
      const h = host(u), p = parts(u);
      const hosts: Record<string, RegExp> = {
        instagram: /^instagram\.com$/, tiktok: /^tiktok\.com$/, x: /^(x\.com|twitter\.com)$/,
        pinterest: /^([a-z]{2}\.)?pinterest\.(com|fr|ca|co\.uk)$/, snapchat: /^snapchat\.com$/,
      };
      if (!hosts[network].test(h)) return null;
      let seg = p[0];
      if (network === 'snapchat') seg = p[0] === 'add' ? p[1] : p[0];
      if (!seg) return null;
      seg = clean(seg);
      const reserved = /^(p|reel|reels|explore|stories|share|intent|search|home|hashtag|i|video|discover|tag|pin|login|accounts)$/i;
      if (reserved.test(seg) || !okSeg(seg)) return null;
      return { url: base[network] + seg, handle: `@${seg}` };
    }
    case 'youtube': {
      if (bare) { const h = clean(raw); return okSeg(h) ? { url: `https://www.youtube.com/@${h}`, handle: `@${h}` } : null; }
      const u = toUrl(raw); if (!u) return null;
      if (!/^youtube\.com$/.test(host(u))) return null;
      const p = parts(u);
      if (p[0]?.startsWith('@') && okSeg(p[0].slice(1))) return { url: `https://www.youtube.com/${p[0]}`, handle: p[0] };
      if ((p[0] === 'channel' || p[0] === 'c' || p[0] === 'user') && p[1] && okSeg(p[1])) return { url: `https://www.youtube.com/${p[0]}/${p[1]}`, handle: p[0] === 'channel' ? 'Chaîne YouTube' : p[1] };
      return null;
    }
    case 'linkedin': {
      const u = toUrl(raw); if (!u) return null;
      if (!/^([a-z]{2}\.)?linkedin\.com$/.test(host(u))) return null;
      const p = parts(u);
      if (['company', 'in', 'school', 'showcase'].includes(p[0]) && p[1] && okSeg(p[1])) return { url: `https://www.linkedin.com/${p[0]}/${p[1]}`, handle: p[1] };
      return null;
    }
    case 'google': {
      const u = toUrl(raw); if (!u) return null;
      const h = host(u), p = parts(u);
      const ok = h === 'g.page' || h === 'maps.app.goo.gl' || h === 'goo.gl' && p[0] === 'maps' || h === 'business.google.com'
        || (/^google\.[a-z.]{2,6}$/.test(h) && (p[0] === 'maps' || u.searchParams.has('kgmid') || u.searchParams.has('ludocid')));
      if (!ok) return null;
      u.hash = '';
      return { url: u.toString().slice(0, 300), handle: 'Fiche Google' };
    }
  }
  return null;
}
