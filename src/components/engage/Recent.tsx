'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { History } from 'lucide-react';
import { ProductCover } from '../illustrations/ProductCover';
import { formatPrice } from '@/lib/format';
import { useSavedList, type SavedProduct } from './store';

/* Enregistre la consultation d'une fiche produit. */
export function TrackView({ product }: { product: SavedProduct }) {
  const { push } = useSavedList('opl_recent');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    push(product);
    // Une vue comptée par produit et par jour sur ce navigateur
    try {
      const key = `opl_v_${product.id}`, today = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch { /* stockage indisponible : on compte quand même */ }
    fetch('/api/views', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: product.id }), keepalive: true }).catch(() => {});
  }, [product.id]);
  return null;
}

/* Bandeau « Récemment consultés » (rien n'est affiché tant qu'il n'y a pas d'historique). */
export function RecentlyViewed({ excludeId, title = 'Vous avez consulté récemment' }: { excludeId?: string; title?: string }) {
  const { items, ready, clear } = useSavedList('opl_recent');
  const list = items.filter((x) => x.id !== excludeId).slice(0, 6);
  if (!ready || !list.length) return null;
  return (
    <section className="border-t hairline py-12">
      <div className="container">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="flex items-center gap-2.5 text-xl font-semibold"><History size={20} className="text-violet" />{title}</h2>
          <button onClick={clear} className="text-sm text-neutral-500 underline-grow hover:text-ink">Effacer l’historique</button>
        </div>
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {list.map((p) => (
            <Link key={p.id} href={`/produit/${p.slug}`} className="group w-36 shrink-0 snap-start sm:w-40">
              <div className="overflow-hidden rounded-md shadow-soft transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
                <ProductCover variant={p.coverVariant} image={p.coverImage} title={p.title} type={p.type} className="w-full" />
              </div>
              <p className="mt-2.5 line-clamp-2 text-sm font-medium leading-snug group-hover:text-violet">{p.title}</p>
              <p className="text-sm text-neutral-500 tabular">{formatPrice(p.price)}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
