'use client';
import { motion } from 'framer-motion';
import { BadgeCheck, KeyRound } from 'lucide-react';
import { BookMockup, PhoneLibraryScreen, PhoneMockup } from './Mockups';

/* Composition Hero originale : orbes violettes, grille, livres en volume, smartphone et cartes d'état animées. */
export function HeroArt() {
  const float = (d: number) => ({ animate: { y: [0, -10, 0] }, transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' as const, delay: d } });
  return (
    <div className="relative mx-auto aspect-[1/1] w-full max-w-[600px]">
      <svg viewBox="0 0 600 600" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id="orb" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#8F62DB" /><stop offset=".55" stopColor="#6428C8" /><stop offset="1" stopColor="#351269" /></radialGradient>
          <pattern id="g" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#351269" strokeOpacity=".08" /></pattern>
        </defs>
        <rect x="40" y="40" width="520" height="520" rx="28" fill="url(#g)" />
        <circle cx="330" cy="280" r="210" fill="url(#orb)" />
        <circle cx="330" cy="280" r="250" fill="none" stroke="#6428C8" strokeOpacity=".25" strokeDasharray="2 10" />
        <circle cx="120" cy="470" r="46" fill="#111111" />
        <circle cx="520" cy="90" r="22" fill="#F4F0FC" stroke="#6428C8" strokeWidth="2" />
        <path d="M60 140 C 160 60, 260 60, 340 70" stroke="#111111" strokeWidth="2" fill="none" strokeDasharray="6 8" />
      </svg>

      <motion.div {...float(0)} className="absolute left-[8%] top-[20%] w-[34%] z-10">
        <BookMockup variant={0} title="Le Système Freelance" />
      </motion.div>
      <motion.div {...float(1.2)} className="absolute left-[30%] top-[46%] w-[28%] z-20">
        <BookMockup variant={1} title="Marketing Digital Essentiel" />
      </motion.div>
      <motion.div {...float(0.6)} className="absolute right-[4%] top-[12%] z-30 origin-top-right scale-[0.82] sm:scale-100">
        <PhoneMockup><PhoneLibraryScreen /></PhoneMockup>
      </motion.div>

      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8, duration: 0.6 }}
        className="absolute left-0 top-[6%] z-40 flex items-center gap-3 rounded-lg border border-neutral-200 bg-white/95 px-4 py-3 shadow-lift backdrop-blur">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-violet text-white"><BadgeCheck size={18} /></span>
        <div><p className="text-[13px] font-semibold text-ink">Paiement vérifié</p><p className="text-xs text-neutral-500">Mobile Money · 9 900 FCFA</p></div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.6 }}
        className="absolute bottom-[6%] right-[8%] z-40 rounded-lg bg-ink px-4 py-3 text-white shadow-lift">
        <p className="flex items-center gap-2 text-xs text-violet-200"><KeyRound size={14} /> Code d’accès unique</p>
        <p className="mt-1 font-mono text-lg tracking-[0.14em]">OPL-7KQ2-M9XA</p>
      </motion.div>
    </div>
  );
}
