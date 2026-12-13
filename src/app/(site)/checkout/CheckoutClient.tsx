'use client';
import Link from 'next/link';
import { ArrowLeft, Check, Gift, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import clsx from 'clsx';
import { useCart } from '@/components/cart/CartProvider';
import { useQuote } from '@/components/cart/useQuote';
import { CouponField, Totals } from '@/components/cart/Summary';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { EmptyArt } from '@/components/illustrations/Art';
import { Logo, Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';
import { readAffiliate } from '@/components/layout/AffiliateTracker';
import { formatPrice } from '@/lib/format';

export function CheckoutClient({ user, mode }: { user: { name: string; email: string; phone: string | null } | null; mode: 'saspay' | 'test' | 'none' }) {
  const { items, ready } = useCart();
  const { quote, loading, coupon, setCoupon } = useQuote(items, ready);
  const toast = useToast();
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', acceptTerms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const set = (k: keyof typeof form, v: string | boolean) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })); };
  const [isGift, setIsGift] = useState(false);
  const [gift, setGift] = useState({ name: '', email: '', message: '' });
  const setG = (k: keyof typeof gift, v: string) => { setGift((g) => ({ ...g, [k]: v })); setErrors((e) => ({ ...e, ['gift_' + k]: '' })); };
  const hasService = items.some((i) => i.type === 'service');

  function validate() {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = 'Indiquez votre nom complet.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) e.email = 'Adresse e-mail invalide.';
    if (!/^\+?[0-9\s().-]{8,20}$/.test(form.phone.trim())) e.phone = 'Numéro Mobile Money invalide (ex. +229 01 97 00 00 00).';
    if (!form.acceptTerms) e.acceptTerms = 'Vous devez accepter les conditions générales de vente.';
    if (isGift) {
      if (gift.name.trim().length < 2) e.gift_name = 'Indiquez le prénom du destinataire.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(gift.email)) e.gift_email = 'Adresse e-mail du destinataire invalide.';
      else if (gift.email.trim().toLowerCase() === form.email.trim().toLowerCase()) e.gift_email = 'Indiquez l’adresse du destinataire, pas la vôtre.';
    }
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault(); setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })), coupon, affiliate: readAffiliate(), gift: isGift ? gift : null }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Paiement impossible.');
      toast({ kind: 'info', title: 'Redirection vers le paiement sécurisé…' });
      window.location.href = data.redirectUrl;
    } catch (err) {
      setServerError((err as Error).message); setSubmitting(false);
    }
  }

  if (ready && !items.length) return (
    <div className="container flex flex-col items-center py-24 text-center">
      <EmptyArt className="w-56" /><h1 className="mt-6 text-2xl font-semibold">Aucun article à payer</h1>
      <Link href="/boutique" className="btn-primary mt-6">Retour à la boutique</Link>
    </div>
  );

  return (
    <div className="bg-violet-50/50">
      <div className="container py-10 md:py-14">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-6">
          <Link href="/panier" className="btn-ghost -ml-3"><ArrowLeft size={16} /> Panier</Link>
          <ol className="flex items-center gap-3 text-sm">
            {['Panier', 'Informations & paiement', 'Confirmation'].map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span className={clsx('grid h-7 w-7 place-items-center rounded-full text-xs font-semibold', i === 0 ? 'bg-violet text-white' : i === 1 ? 'bg-ink text-white' : 'border border-neutral-300 text-neutral-500')}>{i === 0 ? <Check size={14} /> : i + 1}</span>
                <span className={clsx('hidden sm:inline', i === 1 ? 'font-medium' : 'text-neutral-500')}>{s}</span>
                {i < 2 && <span className="h-px w-8 bg-neutral-300" />}
              </li>
            ))}
          </ol>
        </div>

        <form onSubmit={pay} noValidate className="grid gap-8 lg:grid-cols-[1fr_420px]">
          <div className="space-y-6">
            <section className="card p-6 md:p-8">
              <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">1. Identification</h2>
                {!user && <Link href="/connexion?next=/checkout" className="text-sm font-medium text-violet hover:underline">J’ai déjà un compte</Link>}</div>
              {user ? (
                <div className="mt-5 flex items-center gap-4 rounded-lg bg-violet-50 p-4">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-violet font-semibold text-white">{user.name[0]}</span>
                  <div><p className="font-medium">{user.name}</p><p className="text-sm text-neutral-600">{user.email}</p></div>
                  <span className="ml-auto badge-solid">Connecté</span>
                </div>
              ) : <p className="mt-2 text-sm text-neutral-500">Commande en invité possible : vos achats seront rattachés à votre compte si vous en créez un avec la même adresse.</p>}
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div><label htmlFor="name" className="field-label">Nom complet</label><input id="name" className="input" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name} />{errors.name && <p className="field-error">{errors.name}</p>}</div>
                <div><label htmlFor="email" className="field-label">Adresse e-mail</label><input id="email" type="email" className="input" autoComplete="email" value={form.email} disabled={!!user} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errors.email} />
                  {errors.email ? <p className="field-error">{errors.email}</p> : <p className="field-hint">Vos codes d’accès y seront envoyés.</p>}</div>
              </div>
            </section>

            {!hasService && (
              <section className={clsx('card overflow-hidden transition-colors', isGift && 'ring-2 ring-violet')}>
                <label className="flex cursor-pointer items-center gap-4 p-6 md:px-8">
                  <span className={clsx('grid h-12 w-12 shrink-0 place-items-center rounded-xl transition-all duration-300', isGift ? 'rotate-[-8deg] bg-violet text-white' : 'bg-violet-50 text-violet')}><Gift size={22} /></span>
                  <span className="flex-1"><span className="block font-semibold">C’est un cadeau</span><span className="text-sm text-neutral-500">Le destinataire reçoit son code d’accès par e-mail avec votre message.</span></span>
                  <input type="checkbox" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} className="h-5 w-5 accent-violet" />
                </label>
                <AnimatePresence initial={false}>
                  {isGift && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }} className="overflow-hidden">
                      <div className="grid gap-5 border-t hairline p-6 sm:grid-cols-2 md:px-8">
                        <div><label htmlFor="gift_name" className="field-label">Prénom du destinataire</label><input id="gift_name" className="input" value={gift.name} onChange={(e) => setG('name', e.target.value)} aria-invalid={!!errors.gift_name} />{errors.gift_name && <p className="field-error">{errors.gift_name}</p>}</div>
                        <div><label htmlFor="gift_email" className="field-label">Son adresse e-mail</label><input id="gift_email" type="email" className="input" value={gift.email} onChange={(e) => setG('email', e.target.value)} aria-invalid={!!errors.gift_email} />{errors.gift_email ? <p className="field-error">{errors.gift_email}</p> : <p className="field-hint">Le code lui est envoyé dès la confirmation du paiement.</p>}</div>
                        <div className="sm:col-span-2"><label htmlFor="gift_message" className="field-label">Votre message (facultatif)</label>
                          <textarea id="gift_message" rows={3} maxLength={500} className="input h-auto py-3" placeholder="Joyeux anniversaire ! J’ai pensé que cette formation te plairait…" value={gift.message} onChange={(e) => setG('message', e.target.value)} />
                          <p className="field-hint text-right tabular">{gift.message.length}/500</p></div>
                        <p className="sm:col-span-2 rounded-md bg-violet-50 px-4 py-3 text-sm text-violet-deep">Vous recevez aussi une copie des codes. Le contenu n’est pas ajouté à votre propre bibliothèque.</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            )}

            <section className="card p-6 md:p-8">
              <h2 className="text-xl font-semibold">2. Méthode de paiement</h2>
              <label className="mt-5 flex cursor-pointer items-start gap-4 rounded-lg border-2 border-violet bg-violet-50/60 p-5">
                <input type="radio" checked readOnly className="mt-1 h-4 w-4 accent-violet" />
                <div className="flex-1">
                  <p className="flex items-center gap-2 font-semibold"><Smartphone size={18} className="text-violet" />Mobile Money</p>
                  <p className="mt-1 text-sm text-neutral-600">MTN MoMo, Moov Money, Celtiis Cash… via la page sécurisée SaaSPay.</p>
                  <div className="mt-3 flex flex-wrap gap-2">{['MTN MoMo', 'Moov Money', 'Celtiis Cash'].map((o) => <span key={o} className="badge border border-neutral-300 bg-white text-ink">{o}</span>)}</div>
                </div>
              </label>
              <div className="mt-5"><label htmlFor="phone" className="field-label">Numéro Mobile Money</label>
                <input id="phone" type="tel" inputMode="tel" className="input" autoComplete="tel" placeholder="+229 01 97 00 00 00" value={form.phone} onChange={(e) => set('phone', e.target.value)} aria-invalid={!!errors.phone} />
                {errors.phone ? <p className="field-error">{errors.phone}</p> : <p className="field-hint">Vous validerez le paiement sur votre téléphone.</p>}</div>
              {mode === 'test' && <p className="mt-5 rounded-md border border-dashed border-violet-300 bg-white p-3 text-sm text-violet-deep"><strong>Mode test</strong> — vous serez redirigé vers une passerelle simulée. Aucun débit réel.</p>}
              {mode === 'none' && <p className="mt-5 rounded-md bg-ink p-3 text-sm text-white">Le paiement Mobile Money ouvre très bientôt. Revenez dans quelques instants ou écrivez-nous depuis la page Contact.</p>}
            </section>

            <section className="card p-6 md:p-8">
              <h2 className="text-xl font-semibold">3. Conditions de vente</h2>
              <label className="mt-4 flex items-start gap-3 text-sm">
                <input type="checkbox" checked={form.acceptTerms} onChange={(e) => set('acceptTerms', e.target.checked)} className="mt-0.5 h-4 w-4 accent-violet" aria-invalid={!!errors.acceptTerms} />
                <span>J’accepte les <Link href="/legal/cgv" target="_blank" className="link">conditions générales de vente</Link> et la <Link href="/legal/remboursement" target="_blank" className="link">politique de remboursement</Link>. Je reconnais que l’accès aux contenus numériques commence dès la confirmation du paiement.</span>
              </label>
              {errors.acceptTerms && <p className="field-error">{errors.acceptTerms}</p>}
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="card overflow-hidden">
              <div className="border-b hairline p-6"><h2 className="text-lg font-semibold">Récapitulatif</h2></div>
              <ul className="max-h-72 divide-y divide-neutral-100 overflow-y-auto px-6">
                {(quote?.lines ?? []).map((l) => (
                  <li key={l.productId} className="flex items-center gap-4 py-4">
                    <div className="h-14 w-[42px] shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={l.coverVariant} image={l.coverImage} title={l.title} type={l.type} className="h-full w-full" /></div>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{l.title}</p><p className="text-xs text-neutral-500">Qté {l.quantity}</p></div>
                    <span className="text-sm font-medium tabular">{formatPrice(l.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="space-y-6 border-t hairline p-6">
                <CouponField quote={quote} coupon={coupon} setCoupon={setCoupon} loading={loading} />
                <Totals quote={quote} loading={loading} />
                {serverError && <p className="rounded-md bg-ink p-3 text-sm text-white" role="alert">{serverError}</p>}
                <button className="btn-primary btn-lg w-full" disabled={submitting || loading || !quote?.lines.length || mode === 'none'}>
                  {submitting ? <><Spinner /> Création du paiement…</> : <><Lock size={16} /> Payer {quote ? formatPrice(quote.total) : ''}</>}
                </button>
                <p className="flex items-center justify-center gap-2 text-xs text-neutral-500"><ShieldCheck size={14} />Vos produits sont livrés uniquement après vérification du paiement.</p>
              </div>
            </div>
            <div className="mt-6 flex justify-center opacity-60"><Logo /></div>
          </aside>
        </form>
      </div>
    </div>
  );
}
