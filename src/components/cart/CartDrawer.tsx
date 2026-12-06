'use client';
import Link from 'next/link';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { useCart } from './CartProvider';
import { ProductCover } from '../illustrations/ProductCover';
import { EmptyArt } from '../illustrations/Art';
import { formatPrice } from '@/lib/format';

export function CartDrawer() {
  const { open, setOpen, items, remove, setQty } = useCart();
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  return (
    <Modal open={open} onClose={() => setOpen(false)} title={`Panier (${items.length})`} side>
      {items.length === 0 ? (
        <div className="flex flex-col items-center px-8 py-16 text-center">
          <EmptyArt className="w-48" />
          <p className="mt-6 text-lg font-semibold text-violet-deep">Votre panier est vide</p>
          <p className="mt-2 text-sm text-neutral-500">Explorez nos ebooks, formations et services.</p>
          <Link href="/boutique" onClick={() => setOpen(false)} className="btn-primary mt-6">Explorer la boutique</Link>
        </div>
      ) : (
        <div className="flex h-full flex-col">
          <ul className="flex-1 divide-y divide-neutral-200 px-5">
            {items.map((i) => (
              <li key={i.productId} className="flex gap-4 py-5">
                <div className="h-20 w-15 w-[60px] shrink-0 overflow-hidden rounded-sm shadow-soft"><ProductCover variant={i.coverVariant} image={i.coverImage} title={i.title} type={i.type} className="h-full w-full" /></div>
                <div className="min-w-0 flex-1">
                  <Link href={`/produit/${i.slug}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-medium hover:text-violet">{i.title}</Link>
                  <p className="mt-1 text-sm text-neutral-500 tabular">{formatPrice(i.price)}</p>
                  <div className="mt-2 flex items-center gap-3">
                    {i.type === 'service' && (
                      <div className="flex items-center rounded-md border border-neutral-300">
                        <button className="grid h-8 w-8 place-items-center" onClick={() => setQty(i.productId, i.quantity - 1)} aria-label="Diminuer"><Minus size={14} /></button>
                        <span className="w-6 text-center text-sm tabular">{i.quantity}</span>
                        <button className="grid h-8 w-8 place-items-center" onClick={() => setQty(i.productId, i.quantity + 1)} aria-label="Augmenter"><Plus size={14} /></button>
                      </div>
                    )}
                    <button onClick={() => remove(i.productId)} className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-ink"><Trash2 size={13} /> Retirer</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="sticky bottom-0 border-t hairline bg-white p-5">
            <div className="flex justify-between text-sm"><span className="text-neutral-600">Sous-total estimé</span><span className="font-semibold tabular">{formatPrice(subtotal)}</span></div>
            <p className="mt-1 text-xs text-neutral-500">Codes promo et total définitif à l’étape suivante.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/panier" onClick={() => setOpen(false)} className="btn-outline">Voir le panier</Link>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn-primary">Commander</Link>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
