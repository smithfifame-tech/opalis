'use client';
import { useEffect, useRef } from 'react';

/** Fait apparaître un bloc en douceur quand il entre dans l'écran.
    Le contenu est rendu visible côté serveur : seul ce qui est encore hors de l'écran est masqué, puis révélé. */
export function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }: { children: React.ReactNode; className?: string; delay?: number; as?: 'div' | 'li' | 'section' }) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    el.classList.add('reveal-wait');
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.style.transitionDelay = `${delay}ms`;
      el.classList.add('reveal-in'); el.classList.remove('reveal-wait');
      io.disconnect();
    }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [delay]);
  return <Tag ref={ref as never} className={className}>{children}</Tag>;
}
