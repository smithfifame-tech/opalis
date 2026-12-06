'use client';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { Breadcrumb } from '@/components/ui/Basics';
import { useCart } from '@/components/cart/CartProvider';
import { useSavedList } from '@/components/engage/store';
import { useToast } from '@/components/ui/Toast';
import { formatPrice, typeLabel } from '@/lib/format';

export function FavoritesClient() {
  const { items, ready, remove } = useSavedList('opl_favs');
  const { add } = useCart();
  const toast = useToast();
  return (
    <div className="container py-10 md:py-14">
      <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Mes favoris' }]} />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-display-md">Mes favoris</h1><p className="mt-2 text-neutral-600">Gardés sur cet appareil. Ajoutez-les au panier quand vous êtes prêt.</p></div>
        {items.length > 1 && (
          <button className="btn-primary" onClick={() => { items.forEach((p) => add({ productId: p.id, slug: p.slug, title: p.title, type: p.type, price: p.price, coverVariant: p.coverVariant, coverImage: p.coverImage })); toast({ kind: 'success', title: `${items.length} produits ajoutés au panier` }); }}>
            <ShoppingBag size={17} />Tout ajouter au panier
          </button>
        )}
      </div>
      {ready && !items.length && (
        <div className="mt-12 flex flex-col items-center rounded-2xl border border-dashed border-neutral-300 px-6 py-20 text-center">
          <span className="grid h-16 w-16 animate-float place-items-center rounded-full bg-violet-50 text-violet"><Heart size={28} /></span>
          <h2 className="mt-6 text-xl font-semibold">Aucun favori pour l’instant</h2>
          <p className="mt-2 max-w-sm text-neutral-600">Touchez le cœur sur un produit pour le retrouver ici.</p>
          <Link href="/boutique" className="btn-violet mt-6">Parcourir la boutique</Link>
        </div>
      )}
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence>
          {items.map((p) => (
            <motion.li key={p.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} className="group card card-hover relative overflow-hidden">
              <button onClick={() => remove(p.id)} className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/95 shadow-soft transition hover:rotate-90" aria-label="Retirer des favoris"><X size={15} /></button>
              <Link href={`/produit/${p.slug}`} className="block bg-violet-50 p-6"><div className="mx-auto w-32 overflow-hidden rounded-sm shadow-lift transition-transform duration-500 group-hover:-translate-y-1"><ProductCover variant={p.coverVariant} image={p.coverImage} title={p.title} type={p.type} className="w-full" /></div></Link>
              <div className="p-5">
                <p className="text-xs text-neutral-500">{typeLabel[p.type as keyof typeof typeLabel] ?? ''}</p>
                <Link href={`/produit/${p.slug}`} className="mt-1 line-clamp-2 block font-semibold hover:text-violet">{p.title}</Link>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-semibold tabular">{formatPrice(p.price)}</span>
                  <button className="btn-outline btn-sm" onClick={() => { add({ productId: p.id, slug: p.slug, title: p.title, type: p.type, price: p.price, coverVariant: p.coverVariant, coverImage: p.coverImage }); toast({ kind: 'success', title: 'Ajouté au panier' }); }}><ShoppingBag size={14} />Panier</button>
                </div>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
