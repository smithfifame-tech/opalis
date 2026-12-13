import { Archivo, Cormorant_Garamond, DM_Serif_Display, Fraunces, Manrope, Outfit, Playfair_Display, Sora, Space_Grotesk, Syne, Unbounded } from 'next/font/google';

/* Polices des modèles de mini-site. Chargées seulement sur les pages qui les utilisent (pas de préchargement). */
const o = { subsets: ['latin' as const], display: 'swap' as const, preload: false };
const fraunces = Fraunces({ ...o, variable: '--f-fraunces' });
const manrope = Manrope({ ...o, variable: '--f-manrope' });
const unbounded = Unbounded({ ...o, variable: '--f-unbounded' });
const outfit = Outfit({ ...o, variable: '--f-outfit' });
const playfair = Playfair_Display({ ...o, variable: '--f-playfair' });
const syne = Syne({ ...o, variable: '--f-syne' });
const space = Space_Grotesk({ ...o, variable: '--f-space' });
const dmserif = DM_Serif_Display({ ...o, weight: '400', variable: '--f-dmserif' });
const cormorant = Cormorant_Garamond({ ...o, weight: ['500', '600', '700'], variable: '--f-cormorant' });
const sora = Sora({ ...o, variable: '--f-sora' });
const archivo = Archivo({ ...o, variable: '--f-archivo' });

export const siteFontVars = [fraunces, manrope, unbounded, outfit, playfair, syne, space, dmserif, cormorant, sora, archivo].map((f) => f.variable).join(' ');
