'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Rocket, Smartphone, Wallet } from 'lucide-react';
import { boostProductAction } from '@/app/vendeur/actions';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';
import { formatPrice } from '@/lib/format';
import type { BoostPackage } from '@/lib/types';

/** Choix du forfait de boost et du moyen de paiement (solde vendeur ou Mobile Money). */
export function BoostPicker({ products, packages, walletAvailable, defaultProductId }: {
  products: { id: string; title: string }[]; packages: BoostPackage[]; walletAvailable: number; defaultProductId?: string;
}) {
  const router = useRouter(); const toast = useToast();
  const [productId, setProductId] = useState(defaultProductId ?? products[0]?.id ?? '');
  const [days, setDays] = useState(packages[Math.min(1, packages.length - 1)]?.days ?? 7);
  const [busy, setBusy] = useState<'wallet' | 'mobile_money' | null>(null);
  const [, start] = useTransition();
  const pkg = packages.find((p) => p.days === days);
  if (!products.length) return <p className="text-sm text-neutral-500">Publiez d’abord un produit : seuls les produits en ligne peuvent être boostés.</p>;
  if (!packages.length) return <p className="text-sm text-neutral-500">Le boost est momentanément indisponible.</p>;
  const pay = (method: 'wallet' | 'mobile_money') => {
    setBusy(method);
    start(async () => {
      const r = await boostProductAction(productId, days, method);
      if (r?.error) { toast({ kind: 'error', title: 'Boost impossible', description: r.error }); setBusy(null); return; }
      if (r?.redirectUrl) { window.location.href = r.redirectUrl; return; }
      toast({ kind: 'success', title: r?.message ?? 'Boost activé' }); setBusy(null); router.refresh();
    });
  };
  const perDay = (p: BoostPackage) => Math.round(p.price / p.days);
  const best = packages.reduce((a, b) => (perDay(b) < perDay(a) ? b : a), packages[0]);
  return (
    <div>
      {products.length > 1 && (
        <div className="mb-5"><label htmlFor="boost-product" className="field-label">Que voulez-vous booster ?</label>
          <select id="boost-product" className="input" value={productId} onChange={(e) => setProductId(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
      )}
      <fieldset>
        <legend className="field-label">Durée de la mise en avant</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {packages.map((p) => {
            const on = p.days === days;
            return (
              <label key={p.days} className={`relative cursor-pointer rounded-xl border-2 p-4 transition ${on ? 'border-violet bg-violet-50' : 'border-neutral-200 hover:border-violet-300'}`}>
                <input type="radio" name="boost-days" value={p.days} checked={on} onChange={() => setDays(p.days)} className="sr-only" />
                {p.days === best.days && packages.length > 1 && <span className="absolute -top-2.5 right-3 rounded-full bg-violet px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Meilleur prix</span>}
                <span className="flex items-center justify-between"><span className="text-lg font-semibold">{p.days} jours</span>{on && <Check size={16} className="text-violet" />}</span>
                <span className="mt-1 block text-xl font-semibold tabular text-violet-deep">{p.price ? formatPrice(p.price) : 'Offert'}</span>
                <span className="text-xs text-neutral-500">{p.price ? `soit ${formatPrice(perDay(p))} / jour` : 'Offre de lancement'}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <ul className="mt-5 grid gap-2 text-sm text-neutral-600 sm:grid-cols-3">
        {(productId === 'facebook'
          ? ['Section « Pages à suivre » de l’accueil', 'Fil de votre page affiché sur OPALIS', 'Bouton « Suivre » vers votre page']
          : ['Section « À la une » de l’accueil', 'En tête de la boutique et de sa catégorie', 'Badge « À la une » sur la fiche produit']
        ).map((t) => <li key={t} className="flex gap-2"><Rocket size={16} className="shrink-0 text-violet" />{t}</li>)}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" disabled={!!busy || !pkg || walletAvailable < (pkg?.price ?? 0)} onClick={() => pay('wallet')} className="btn-violet">
          {busy === 'wallet' ? <Spinner size={15} /> : <Wallet size={16} />}Payer avec mon solde
        </button>
        {(pkg?.price ?? 0) > 0 && <button type="button" disabled={!!busy || !pkg} onClick={() => pay('mobile_money')} className="btn-outline">
          {busy === 'mobile_money' ? <Spinner size={15} /> : <Smartphone size={16} />}Payer par Mobile Money
        </button>}
        <span className="text-sm text-neutral-500">Solde disponible : <strong className="tabular text-ink">{formatPrice(walletAvailable)}</strong></span>
      </div>
    </div>
  );
}
