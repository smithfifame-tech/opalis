'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { useToast } from '../ui/Toast';
import { useSavedList, type SavedProduct } from './store';

/* Cœur « favoris » : petite explosion de particules à l'ajout. */
export function FavoriteButton({ product, variant = 'icon', className = '' }: { product: SavedProduct; variant?: 'icon' | 'button'; className?: string }) {
  const { has, toggle, ready } = useSavedList('opl_favs');
  const toast = useToast();
  const on = ready && has(product.id);
  const click = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const added = toggle(product);
    toast(added ? { kind: 'success', title: 'Ajouté à vos favoris', description: 'Retrouvez-le via le cœur en haut de page.' } : { kind: 'info', title: 'Retiré de vos favoris' });
  };
  const heart = (
    <span className="relative grid place-items-center">
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>
        <Heart size={variant === 'icon' ? 17 : 18} className={on ? 'fill-violet text-violet' : ''} />
      </motion.span>
      <AnimatePresence>
        {on && Array.from({ length: 6 }).map((_, i) => (
          <motion.span key={i} className="absolute h-1 w-1 rounded-full bg-violet" initial={{ x: 0, y: 0, opacity: 1 }}
            animate={{ x: Math.cos((i / 6) * Math.PI * 2) * 14, y: Math.sin((i / 6) * Math.PI * 2) * 14, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
        ))}
      </AnimatePresence>
    </span>
  );
  if (variant === 'button') return (
    <button type="button" onClick={click} aria-pressed={on} className={`btn-outline btn-lg ${className}`}>{heart}{on ? 'Dans vos favoris' : 'Ajouter aux favoris'}</button>
  );
  return (
    <button type="button" onClick={click} aria-pressed={on} aria-label={on ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/95 text-ink shadow-soft backdrop-blur transition hover:scale-110 hover:text-violet ${className}`}>{heart}</button>
  );
}
