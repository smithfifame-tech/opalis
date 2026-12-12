'use client';
import Link from 'next/link';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { useCart } from '@/components/cart/CartProvider';
import { useSavedList } from '@/components/engage/store';
import { useToast } from '@/components/ui/Toast';
import { formatPrice, typeLabel } from '@/lib/format';

/** Favoris du visiteur sur CE site (gardés dans son navigateur), limités aux produits du vendeur. */
export function SiteFavorites({ base, productIds, dark }: { base: string; productIds: string[]; dark: boolean }) {
  const { items, ready, remove } = useSavedList('opl_favs');
  const { add, setOpen } = useCart();
  const toast = useToast();
  const mine = items.filter((p) => productIds.includes(p.id));
  const card = dark ? 'border-white/10 bg-white/5' : 'border-neutral-200 bg-white';
  return (
    <div className="container py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Mes favoris</h1><p className="mt-2 opacity-70">Gardés sur cet appareil. Ajoutez-les au panier quand vous êtes prêt.</p></div>
        {mine.length > 1 && (
          <button className="inline-flex h-11 items-center gap-2 rounded-md bg-[var(--brand)] px-5 font-medium text-[var(--on-brand)] hover:opacity-90"
            onClick={() => { mine.forEach((p) => add({ productId: p.id, slug: p.slug, title: p.title, type: p.type, price: p.price, coverVariant: p.coverVariant, coverImage: p.coverImage })); toast({ kind: 'success', title: `${mine.length} produits ajoutés au panier` }); setOpen(true); }}>
            <ShoppingBag size={17} />Tout ajouter au panier
          </button>
        )}
      </div>
      {ready && !mine.length && (
        <div className={`mt-12 flex flex-col items-center rounded-2xl border border-dashed px-6 py-20 text-center ${dark ? 'border-white/20' : 'border-neutral-300'}`}>
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[var(--brand)] text-[var(--on-brand)]"><Heart size={28} /></span>
          <h2 className="mt-6 text-xl font-semibold">Aucun favori pour l’instant</h2>
          <p className="mt-2 max-w-sm opacity-70">Touchez le cœur sur un produit pour le retrouver ici.</p>
          <Link href={`${base}#produits`} className="mt-6 inline-flex h-11 items-center rounded-md bg-[var(--brand)] px-5 font-medium text-[var(--on-brand)]">Voir les produits</Link>
        </div>
      )}
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {mine.map((p) => (
          <li key={p.id} className={`group relative overflow-hidden rounded-xl border ${card}`}>
            <button onClick={() => remove(p.id)} className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white text-ink shadow-soft transition hover:rotate-90" aria-label="Retirer des favoris"><X size={15} /></button>
            <Link href={`${base}/p/${p.slug}`} className="block bg-[color-mix(in_srgb,var(--brand)_10%,transparent)] p-6"><div className="mx-auto w-32 overflow-hidden rounded-sm shadow-lift"><ProductCover variant={p.coverVariant} image={p.coverImage} title={p.title} type={p.type} className="w-full" /></div></Link>
            <div className="p-5">
              <p className="text-xs opacity-60">{typeLabel[p.type]}</p>
              <Link href={`${base}/p/${p.slug}`} className="mt-1 line-clamp-2 font-semibold hover:text-[var(--brand)]">{p.title}</Link>
              <div className="mt-4 flex items-center justify-between">
                <span className="font-semibold tabular">{formatPrice(p.price)}</span>
                <button onClick={() => { add({ productId: p.id, slug: p.slug, title: p.title, type: p.type, price: p.price, coverVariant: p.coverVariant, coverImage: p.coverImage }); toast({ kind: 'success', title: 'Ajouté au panier', description: p.title }); }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--brand)] px-3 text-sm font-medium text-[var(--on-brand)]"><ShoppingBag size={15} />Panier</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
