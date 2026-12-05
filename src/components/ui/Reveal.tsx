'use client';
import { motion } from 'framer-motion';

/* Apparition douce au défilement (respecte prefers-reduced-motion via CSS global). */
export function Reveal({ children, delay = 0, className = '', y = 18 }: { children: React.ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
