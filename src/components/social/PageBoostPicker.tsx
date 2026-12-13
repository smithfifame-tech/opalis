'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Smartphone, Sparkles, Wallet } from 'lucide-react';
import { boostSocialPageAction } from '@/app/reseaux-actions';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';
import { formatPrice } from '@/lib/format';
import type { BoostPackage } from '@/lib/types';

/** Choix de la durée du boost d'une page sociale et du moyen de paiement. */
export function PageBoostPicker({ pageId, packages, walletAvailable }: { pageId: string; packages: BoostPackage[]; walletAvailable: number | null }) {
  const router = useRouter(); const toast = useToast();
  const [days, setDays] = useState(packages[Math.min(1, packages.length - 1)]?.days ?? 7);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const pkg = packages.find((p) => p.days === days);
  if (!packages.length) return <p className="text-sm text-neutral-500">Le boost est momentanément indisponible.</p>;

  const pay = (method: 'wallet' | 'mobile_money' | 'free') => {
    setBusy(method);
    start(async () => {
      const r = await boostSocialPageAction(pageId, days, method);
      if (r?.error) { toast({ kind: 'error', title: 'Boost impossible', description: r.error }); setBusy(null); return; }
      if (r?.redirectUrl) { window.location.href = r.redirectUrl; return; }
      toast({ kind: 'success', title: r?.message ?? 'Boost activé' }); setBusy(null); router.refresh();
    });
  };
  const free = (pkg?.price ?? 0) === 0;

  return (
    <div className="mt-4 rounded-xl bg-neutral-50 p-4">
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Durée du boost">
        {packages.map((p) => {
          const on = p.days === days;
          return (
            <button key={p.days} type="button" role="radio" aria-checked={on} onClick={() => setDays(p.days)}
              className={`rounded-lg border-2 px-2 py-2.5 text-center transition ${on ? 'border-violet bg-white' : 'border-transparent bg-white/60 hover:border-violet-200'}`}>
              <span className="flex items-center justify-center gap-1 text-sm font-semibold">{p.days} jours{on && <Check size={13} className="text-violet" />}</span>
              <span className="block text-[13px] tabular text-violet-deep">{p.price ? formatPrice(p.price) : 'Offert'}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {free ? (
          <button type="button" disabled={!!busy} onClick={() => pay('free')} className="btn-violet btn-sm">{busy ? <Spinner size={14} /> : <Sparkles size={15} />}Activer le boost</button>
        ) : (<>
          <button type="button" disabled={!!busy || !pkg} onClick={() => pay('mobile_money')} className="btn-violet btn-sm">{busy === 'mobile_money' ? <Spinner size={14} /> : <Smartphone size={15} />}Payer par Mobile Money</button>
          {walletAvailable !== null && <button type="button" disabled={!!busy || walletAvailable < (pkg?.price ?? 0)} onClick={() => pay('wallet')} className="btn-outline btn-sm" title={`Solde disponible : ${formatPrice(walletAvailable)}`}>{busy === 'wallet' ? <Spinner size={14} /> : <Wallet size={15} />}Payer avec mon solde</button>}
        </>)}
      </div>
    </div>
  );
}
