'use client';
import { motion, useReducedMotion } from 'framer-motion';

/* Transition d'entrée commune à toutes les pages (site public, espace client, administration).
   La structure HTML reste identique côté serveur et navigateur, même si l'animation est désactivée. */
export function PageTransition({ children, variant = 'site' }: { children: React.ReactNode; variant?: 'site' | 'panel' }) {
  const reduce = useReducedMotion();
  const y = variant === 'site' ? 14 : 8;
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: variant === 'site' ? 0.5 : 0.35, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
