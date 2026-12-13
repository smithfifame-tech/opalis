'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Smartphone, Sparkles, Wallet, Wand2 } from 'lucide-react';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';
import { formatPrice } from '@/lib/format';
import { aiDesignSiteAction, aiReplyAction, aiWriteProductAction, applyProductDraftAction, applySiteDraftAction, subscribeProAction } from '@/app/vendeur/site-actions';
import type { ProductDraft, SiteDraft } from '@/lib/seller-ai';
import { findTemplate } from '@/lib/site-templates';

/* Outils de l'offre Pro : l'IA propose, le vendeur relit puis applique. */

export function SiteDesigner() {
  const [brief, setBrief] = useState('');
  const [draft, setDraft] = useState<SiteDraft | null>(null);
  const [busy, start] = useTransition();
  const toast = useToast(); const router = useRouter();
  const generate = () => start(async () => {
    const r = await aiDesignSiteAction(brief);
    if (r.error) toast({ kind: 'error', title: 'IA indisponible', description: r.error }); else setDraft(r.draft ?? null);
  });
  const apply = () => start(async () => {
    if (!draft) return;
    const r = await applySiteDraftAction(draft);
    if (r?.error) toast({ kind: 'error', title: 'Impossible', description: r.error });
    else { toast({ kind: 'success', title: r?.message ?? 'Site mis à jour' }); setDraft(null); router.refresh(); }
  });
  return (
    <div className="mt-3 space-y-3">
      <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={3} maxLength={800} className="input h-auto py-3"
        placeholder="Ex. Je vends des formations de couture pour débutantes, je veux un site chaleureux et féminin." />
      <button type="button" onClick={generate} disabled={busy} className="btn-violet btn-sm">{busy && !draft ? <Spinner size={14} /> : <Wand2 size={15} />}Proposer mon site</button>
      {draft && (
        <div className="rounded-lg border border-violet-200 bg-white p-4 text-sm">
          <div className="mb-3 flex items-center gap-2"><span className="h-6 w-6 rounded-full" style={{ background: draft.color }} /><span className="text-xs text-neutral-500">{draft.theme === 'dark' ? 'Fond sombre' : 'Fond clair'}{draft.template ? ` · modèle « ${findTemplate(draft.template)?.name ?? draft.template} »` : ''}</span></div>
          <p className="text-lg font-semibold">{draft.hero_title}</p>
          <p className="text-neutral-600">{draft.tagline}</p>
          {draft.announcement && <p className="mt-2 rounded px-2 py-1 text-xs font-medium text-white" style={{ background: draft.color }}>{draft.announcement}</p>}
          <p className="mt-3 whitespace-pre-line text-neutral-700">{draft.about}</p>
          <div className="mt-4 flex gap-2"><button type="button" onClick={apply} disabled={busy} className="btn-primary btn-sm">{busy ? <Spinner size={14} /> : <Check size={15} />}Appliquer à mon site</button><button type="button" onClick={generate} disabled={busy} className="btn-ghost btn-sm">Autre proposition</button></div>
        </div>
      )}
    </div>
  );
}

export function ProductWriter({ products }: { products: { id: string; title: string }[] }) {
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [busy, start] = useTransition();
  const toast = useToast(); const router = useRouter();
  if (!products.length) return <p className="text-sm text-neutral-500">Ajoutez d’abord un produit pour que l’IA rédige sa fiche.</p>;
  const generate = () => start(async () => {
    const r = await aiWriteProductAction(productId, notes);
    if (r.error) toast({ kind: 'error', title: 'IA indisponible', description: r.error }); else setDraft(r.draft ?? null);
  });
  const apply = () => start(async () => {
    if (!draft) return;
    const r = await applyProductDraftAction(productId, draft);
    if (r?.error) toast({ kind: 'error', title: 'Impossible', description: r.error });
    else { toast({ kind: 'success', title: r?.message ?? 'Fiche mise à jour' }); setDraft(null); router.refresh(); }
  });
  return (
    <div className="space-y-3">
      <select value={productId} onChange={(e) => { setProductId(e.target.value); setDraft(null); }} className="input" aria-label="Produit">{products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={800} className="input h-auto py-3" placeholder="Précisions (facultatif) : à qui s’adresse le produit, ce qu’il contient, votre expérience…" />
      <button type="button" onClick={generate} disabled={busy} className="btn-violet btn-sm">{busy && !draft ? <Spinner size={14} /> : <Wand2 size={15} />}Rédiger la fiche</button>
      {draft && (
        <div className="space-y-3 rounded-lg border border-violet-200 bg-white p-4 text-sm">
          <p className="font-semibold">{draft.subtitle}</p>
          <p className="whitespace-pre-line text-neutral-700">{draft.description}</p>
          {draft.features.length > 0 && <ul className="list-disc space-y-1 pl-5">{draft.features.map((f) => <li key={f}>{f}</li>)}</ul>}
          {draft.faq.length > 0 && <div className="space-y-2 border-t hairline pt-3">{draft.faq.map((f) => <p key={f.q}><strong>{f.q}</strong><br />{f.a}</p>)}</div>}
          <div className="flex gap-2"><button type="button" onClick={apply} disabled={busy} className="btn-primary btn-sm">{busy ? <Spinner size={14} /> : <Check size={15} />}Remplacer la fiche</button><button type="button" onClick={generate} disabled={busy} className="btn-ghost btn-sm">Réécrire</button></div>
        </div>
      )}
    </div>
  );
}

export function ProSubscribe({ plans, walletAvailable }: { plans: { months: number; price: number }[]; walletAvailable: number }) {
  const [months, setMonths] = useState(plans[0]?.months ?? 1);
  const [busy, setBusy] = useState<'wallet' | 'mobile_money' | null>(null);
  const [, start] = useTransition();
  const toast = useToast(); const router = useRouter();
  const plan = plans.find((p) => p.months === months);
  const pay = (method: 'wallet' | 'mobile_money') => {
    setBusy(method);
    start(async () => {
      const r = await subscribeProAction(months, method);
      if (r?.error) { toast({ kind: 'error', title: 'Paiement impossible', description: r.error }); setBusy(null); return; }
      if (r?.redirectUrl) { window.location.href = r.redirectUrl; return; }
      toast({ kind: 'success', title: r?.message ?? 'Offre Pro activée' }); setBusy(null); router.refresh();
    });
  };
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {plans.map((p) => (
          <label key={p.months} className={`relative cursor-pointer rounded-xl border-2 p-4 transition ${p.months === months ? 'border-violet bg-violet-50' : 'border-neutral-200 hover:border-violet-300'}`}>
            <input type="radio" name="pro-months" checked={p.months === months} onChange={() => setMonths(p.months)} className="sr-only" />
            {p.months > 1 && <span className="absolute -top-2.5 right-3 rounded-full bg-violet px-2 py-0.5 text-[10px] font-semibold uppercase text-white">-{p.months === 12 ? 20 : 10} %</span>}
            <span className="text-lg font-semibold">{p.months} mois</span>
            <span className="mt-1 block text-xl font-semibold tabular text-violet-deep">{p.price ? formatPrice(p.price) : 'Offert'}</span>
            <span className="text-xs text-neutral-500">{p.price ? `soit ${formatPrice(Math.round(p.price / p.months))} / mois` : ''}</span>
          </label>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" disabled={!!busy || !plan || walletAvailable < (plan?.price ?? 0)} onClick={() => pay('wallet')} className="btn-violet">{busy === 'wallet' ? <Spinner size={15} /> : <Wallet size={16} />}Payer avec mon solde</button>
        {(plan?.price ?? 0) > 0 && <button type="button" disabled={!!busy} onClick={() => pay('mobile_money')} className="btn-outline">{busy === 'mobile_money' ? <Spinner size={15} /> : <Smartphone size={16} />}Payer par Mobile Money</button>}
        <span className="text-sm text-neutral-500">Solde disponible : <strong className="tabular text-ink">{formatPrice(walletAvailable)}</strong></span>
      </div>
    </div>
  );
}

/** Bouton « Suggérer une réponse » dans une conversation (remplit la zone de saisie). */
export function AiReplyButton({ conversationId }: { conversationId: string }) {
  const [busy, start] = useTransition();
  const toast = useToast();
  return (
    <button type="button" disabled={busy} className="btn-outline btn-sm" onClick={() => start(async () => {
      const r = await aiReplyAction(conversationId);
      if (r.error || !r.text) { toast({ kind: 'error', title: 'IA indisponible', description: r.error ?? 'Réessayez.' }); return; }
      const box = document.getElementById('msg-body') as HTMLTextAreaElement | null;
      if (box) { box.value = r.text; box.focus(); box.style.height = 'auto'; }
      toast({ kind: 'success', title: 'Réponse proposée', description: 'Relisez-la, modifiez si besoin, puis envoyez.' });
    })}>{busy ? <Spinner size={14} /> : <Sparkles size={14} />}Suggérer une réponse</button>
  );
}
