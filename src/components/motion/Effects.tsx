'use client';
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/* Barre de lecture fine sous l'en-tête (fiches produit, pages longues). */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  return <motion.div aria-hidden style={{ scaleX }} className="fixed inset-x-0 top-[var(--header-h)] z-40 h-[2px] origin-left bg-gradient-to-r from-violet-deep via-violet to-violet-300" />;
}

/* Halo lumineux qui suit la souris sur les éléments .spotlight (un seul écouteur pour toute la page). */
export function SpotlightTracker() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.spotlight');
      if (!el) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    };
    document.addEventListener('pointermove', move, { passive: true });
    return () => { document.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);
  return null;
}

/* Bouton « aimanté » : se déplace légèrement vers le curseur. */
export function Magnetic({ children, strength = 0.28, className = '' }: { children: React.ReactNode; strength?: number; className?: string }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 18 }), sy = useSpring(y, { stiffness: 260, damping: 18 });
  return (
    <motion.div className={`inline-flex ${className}`} style={{ x: sx, y: sy }}
      onPointerMove={(e) => { if (reduce || e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left - r.width / 2) * strength); y.set((e.clientY - r.top - r.height / 2) * strength); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.div>
  );
}

/* Retour en haut avec anneau de progression de lecture. */
export function BackToTop() {
  const { scrollYProgress } = useScroll();
  const [show, setShow] = useState(false);
  const ring = useRef<SVGCircleElement>(null);
  useEffect(() => scrollYProgress.on('change', (v) => {
    setShow(window.scrollY > 900);
    if (ring.current) ring.current.style.strokeDashoffset = String(119.4 * (1 - v));
  }), [scrollYProgress]);
  return (
    <button type="button" aria-label="Revenir en haut de la page" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={`fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-full bg-white text-ink shadow-lift transition-all duration-300 hover:-translate-y-1 hover:text-violet ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48" aria-hidden>
        <circle cx="24" cy="24" r="19" fill="none" stroke="#F4F0FC" strokeWidth="3" />
        <circle ref={ring} cx="24" cy="24" r="19" fill="none" stroke="#6428C8" strokeWidth="3" strokeLinecap="round" strokeDasharray="119.4" strokeDashoffset="119.4" />
      </svg>
      <ArrowUp size={18} className="relative" />
    </button>
  );
}

/* Titre qui se dévoile mot par mot (texte simple uniquement). */
export function WordReveal({ text, className = '', as: Tag = 'h2' }: { text: string; className?: string; as?: 'h1' | 'h2' | 'h3' | 'p' }) {
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span className="inline-block" initial={{ y: '105%' }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.7, delay: i * 0.06, ease: [0.2, 0.7, 0.2, 1] }}>{w}{i < words.length - 1 ? ' ' : ''}</motion.span>
        </span>
      ))}
    </Tag>
  );
}
