'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { AlertCircle, ArrowRight, Globe, Link2, Rocket } from 'lucide-react';
import { publishSellerProductAction } from '@/app/vendeur/actions';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';

/** Dernière étape : publier simplement, ou publier puis booster. */
export function PublishPanel({ productId, missing, published, boostFrom }: { productId: string; missing: string[]; published: boolean; boostFrom: string | null }) {
  const router = useRouter(); const toast = useToast();
  const [pending, start] = useTransition();
  const [choice, setChoice] = useState<'publish' | 'boost' | null>(null);
  const ready = missing.length === 0;
  const go = (mode: 'publish' | 'boost') => {
    setChoice(mode);
    start(async () => {
      const r = await publishSellerProductAction(productId);
      if (r?.error) { toast({ kind: 'error', title: 'Publication impossible', description: r.error }); setChoice(null); return; }
      router.push(`/vendeur/produits/${productId}/en-ligne${mode === 'boost' ? '?booster=1#booster' : ''}`);
    });
  };

  if (published) {
    return (
      <div className="flex flex-col gap-4 rounded-xl bg-violet-deep p-6 text-white md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-white/10"><Globe size={20} /></span>
          <div><p className="font-semibold">Votre produit est en ligne</p><p className="text-sm text-white/65">Partagez son lien ou boostez-le pour vendre davantage.</p></div></div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/vendeur/produits/${productId}/en-ligne`} className="btn-white btn-sm"><Link2 size={15} />Lien et QR code</Link>
          <Link href={`/vendeur/produits/${productId}/en-ligne#booster`} className="btn btn-sm border border-white/30 text-white hover:bg-white/10"><Rocket size={15} />Booster</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {!ready && (
        <div className="mb-5 flex items-start gap-3 rounded-lg border border-violet-200 bg-violet-50 p-4 text-sm text-violet-deep">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div><p className="font-medium">Encore un petit effort avant la mise en ligne :</p><ul className="mt-1 list-disc pl-5">{missing.map((m) => <li key={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</li>)}</ul></div>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <button type="button" disabled={!ready || pending} onClick={() => go('publish')}
          className="group flex flex-col items-start rounded-xl border-2 border-neutral-200 p-5 text-left transition hover:border-violet hover:shadow-soft disabled:cursor-not-allowed disabled:opacity-50">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-violet-50 text-violet"><Globe size={19} /></span>
          <span className="mt-4 text-lg font-semibold">Publier</span>
          <span className="mt-1 text-sm text-neutral-600">Votre produit apparaît dans la boutique. Vous recevez aussitôt son lien à partager et son QR code.</span>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-violet">{pending && choice === 'publish' ? <Spinner size={14} /> : null}Publier gratuitement <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" /></span>
        </button>
        <button type="button" disabled={!ready || pending} onClick={() => go('boost')}
          className="group relative flex flex-col items-start overflow-hidden rounded-xl border-2 border-violet bg-gradient-to-br from-violet to-violet-deep p-5 text-left text-white transition hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-50">
          <span className="absolute right-4 top-4 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium">Recommandé</span>
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/15"><Rocket size={19} /></span>
          <span className="mt-4 text-lg font-semibold">Publier et booster</span>
          <span className="mt-1 text-sm text-white/75">Mise en avant « À la une » sur l’accueil et en tête de la boutique pour vendre plus vite.</span>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium">{pending && choice === 'boost' ? <Spinner size={14} /> : null}{boostFrom !== null ? `Dès ${boostFrom}` : 'Choisir un forfait'} <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" /></span>
        </button>
      </div>
    </div>
  );
}
