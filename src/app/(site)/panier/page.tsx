'use client';
import Link from 'next/link';
import { ArrowRight, Lock, Minus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useCart } from '@/components/cart/CartProvider';
import { useQuote } from '@/components/cart/useQuote';
import { CouponField, Totals } from '@/components/cart/Summary';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { EmptyArt, ErrorArt } from '@/components/illustrations/Art';
import { Breadcrumb } from '@/components/ui/Basics';
import { formatPrice, typeLabel } from '@/lib/format';

export default function CartPage() {
  const { items, ready, remove, setQty } = useCart();
  const { quote, loading, error, coupon, setCoupon } = useQuote(items, ready);
  const unavailable = quote ? items.filter((i) => !quote.lines.some((l) => l.productId === i.productId)) : [];

  return (
    <div className="container py-10 md:py-14">
      <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Panier' }]} />
      <h1 className="mt-6 text-display-md">Votre panier</h1>
      {!ready ? (
        <div className="mt-10 space-y-4">{[0, 1].map((i) => <div key={i} className="skeleton h-28" />)}</div>
      ) : items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-xl border border-dashed border-neutral-300 py-20 text-center">
          <EmptyArt className="w-56" />
          <h2 className="mt-6 text-xl font-semibold">Votre panier est vide</h2>
          <p className="mt-2 text-neutral-500">Ajoutez un ebook, une formation ou un service pour commencer.</p>
          <Link href="/boutique" className="btn-primary mt-6">Explorer la boutique <ArrowRight size={16} /></Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            {error && (
              <div className="mb-6 flex items-center gap-4 rounded-lg border border-neutral-200 p-4"><ErrorArt className="w-16" /><p className="text-sm">Impossible de vérifier les prix pour le moment. Rechargez la page.</p></div>
            )}
            <div className="hidden grid-cols-[1fr_120px_140px_40px] gap-4 border-b hairline pb-3 text-xs font-medium uppercase tracking-wider text-neutral-500 md:grid">
              <span>Produit</span><span className="text-center">Quantité</span><span className="text-right">Prix</span><span />
            </div>
            <ul className="divide-y divide-neutral-200">
              {items.map((i) => {
                const line = quote?.lines.find((l) => l.productId === i.productId);
                return (
                  <li key={i.productId} className="grid grid-cols-[72px_1fr] gap-4 py-6 md:grid-cols-[1fr_120px_140px_40px] md:items-center">
                    <div className="flex gap-4 md:col-span-1 col-span-2">
                      <Link href={`/produit/${i.slug}`} className="h-24 w-[72px] shrink-0 overflow-hidden rounded-sm shadow-soft"><ProductCover variant={i.coverVariant} image={i.coverImage} title={i.title} type={i.type} className="h-full w-full" /></Link>
                      <div className="min-w-0">
                        <span className="badge-violet">{typeLabel[i.type]}</span>
                        <Link href={`/produit/${i.slug}`} className="mt-2 block font-semibold hover:text-violet">{i.title}</Link>
                        <p className="mt-1 text-sm text-neutral-500 tabular">Prix unitaire : {formatPrice(line?.unitPrice ?? i.price)}{line?.compareAt ? <span className="ml-2 line-through">{formatPrice(line.compareAt)}</span> : null}</p>
                        {quote && !line && <p className="mt-1 text-sm font-medium text-violet">Ce produit n’est plus disponible.</p>}
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center justify-between md:col-span-1 md:justify-center">
                      {i.type === 'service' ? (
                        <div className="flex items-center rounded-md border border-ink/80">
                          <button className="grid h-10 w-10 place-items-center" onClick={() => setQty(i.productId, i.quantity - 1)} aria-label="Diminuer"><Minus size={15} /></button>
                          <span className="w-8 text-center tabular">{i.quantity}</span>
                          <button className="grid h-10 w-10 place-items-center" onClick={() => setQty(i.productId, i.quantity + 1)} aria-label="Augmenter"><Plus size={15} /></button>
                        </div>
                      ) : <span className="text-sm text-neutral-500">1 · accès numérique</span>}
                      <span className="font-semibold tabular md:hidden">{formatPrice(line?.lineTotal ?? i.price * i.quantity)}</span>
                    </div>
                    <span className="hidden text-right font-semibold tabular md:block">{formatPrice(line?.lineTotal ?? i.price * i.quantity)}</span>
                    <button onClick={() => remove(i.productId)} className="hidden h-10 w-10 place-items-center rounded-md text-neutral-400 hover:bg-neutral-50 hover:text-ink md:grid" aria-label={`Retirer ${i.title}`}><Trash2 size={17} /></button>
                    <button onClick={() => remove(i.productId)} className="col-span-2 text-left text-sm text-neutral-500 underline md:hidden">Retirer</button>
                  </li>
                );
              })}
            </ul>
            <Link href="/boutique" className="btn-ghost mt-4">← Continuer mes achats</Link>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="card p-6">
              <h2 className="text-lg font-semibold">Récapitulatif</h2>
              <div className="mt-5"><CouponField quote={quote} coupon={coupon} setCoupon={setCoupon} loading={loading} /></div>
              <div className="mt-6"><Totals quote={quote} loading={loading} /></div>
              <Link href="/checkout" aria-disabled={!quote?.lines.length || unavailable.length > 0}
                className={`btn-primary btn-lg mt-6 w-full ${!quote?.lines.length || unavailable.length > 0 ? 'pointer-events-none opacity-50' : ''}`}>
                <Lock size={16} /> Continuer vers le paiement
              </Link>
              {unavailable.length > 0 && <p className="mt-2 text-center text-xs text-violet">Retirez les produits indisponibles pour continuer.</p>}
            </div>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-neutral-500"><ShieldCheck size={14} />Paiement Mobile Money sécurisé · SaaSPay</p>
          </aside>
        </div>
      )}
    </div>
  );
}
