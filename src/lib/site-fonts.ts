import { Archivo, Cormorant_Garamond, DM_Serif_Display, Fraunces, Manrope, Outfit, Playfair_Display, Sora, Space_Grotesk, Syne, Unbounded } from 'next/font/google';

/* Polices des modèles de mini-site. Chargées seulement sur les pages qui les utilisent (pas de préchargement). */
const fraunces = Fraunces({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-fraunces' });
const manrope = Manrope({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-manrope' });
const unbounded = Unbounded({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-unbounded' });
const outfit = Outfit({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-outfit' });
const playfair = Playfair_Display({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-playfair' });
const syne = Syne({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-syne' });
const space = Space_Grotesk({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-space' });
const dmserif = DM_Serif_Display({ subsets: ['latin'], display: 'swap', preload: false, weight: '400', variable: '--f-dmserif' });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], display: 'swap', preload: false, weight: ['500', '600', '700'], variable: '--f-cormorant' });
const sora = Sora({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-sora' });
const archivo = Archivo({ subsets: ['latin'], display: 'swap', preload: false, variable: '--f-archivo' });

export const siteFontVars = [fraunces, manrope, unbounded, outfit, playfair, syne, space, dmserif, cormorant, sora, archivo].map((f) => f.variable).join(' ');
