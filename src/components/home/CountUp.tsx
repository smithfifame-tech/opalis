'use client';
import { animate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/* Compte jusqu'à la valeur affichée quand elle entre à l'écran. « 12 400+ », « 4,8/5 », « < 1 min » */
export function CountUp({ value, className = '' }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  const m = value.match(/^(\D*?)(\d[\d\s ]*(?:,\d+)?)(.*)$/);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!m || !inView || reduce) return;
    const [, pre, num, post] = m;
    const decimals = num.includes(',') ? num.split(',')[1].length : 0;
    const target = Number(num.replace(/[\s ]/g, '').replace(',', '.'));
    const fmt = (n: number) => pre + n.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + post;
    setShown(fmt(0));
    const c = animate(0, target, { duration: 1.6, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => setShown(fmt(v)) });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, value]);
  return <span ref={ref} className={className}>{shown}</span>;
}
