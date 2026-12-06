import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, Clock, KeyRound, Mail, PackageCheck, Receipt, Gift } from 'lucide-react';
import { ErrorArt, SuccessArt } from '@/components/illustrations/Art';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { getCurrentUser, isAdmin } from '@/lib/auth';
import { getOrderForViewer } from '@/lib/orders';
import { refreshOrderPayment } from '@/lib/payments';
import { formatDateTime, formatPrice, typeLabel } from '@/lib/format';
import { store } from '@/lib/store';
import { AutoRefresh, ClearCart, CopyCode, RetryPayment } from './ConfirmationClient';
import { coverSrc } from '@/lib/media';

export const metadata: Metadata = { title: 'Confirmation de commande', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ commande?: string; t?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  let data = sp.commande ? await getOrderForViewer(sp.commande, sp.t ?? null, user?.id ?? null, isAdmin(user)) : null;
  if (!data) return (
    <div className="container flex flex-col items-center py-24 text-center">
      <ErrorArt className="w-48" /><h1 className="mt-6 text-2xl font-semibold">Commande introuvable</h1>
      <p className="mt-2 max-w-md text-neutral-600">Le lien est incomplet ou a expiré. Retrouvez vos commandes dans votre espace client.</p>
      <Link href="/compte/commandes" className="btn-primary mt-6">Mes commandes</Link>
    </div>
  );
  // Vérification RÉELLE auprès de la passerelle (sans attendre le webhook)
  if (data.order.payment_status !== 'paid' && data.order.status === 'pending_payment') {
    const r = await refreshOrderPayment(data.order);
    if (r && r.outcome !== 'pending') data = await getOrderForViewer(data.order.number, data.order.access_token, null, true);
  }
  const { order, items, codes } = data!;
  const products = items.length ? (await store().list('products', { in: { id: items.map((i) => i.product_id) } })).rows : [];

  if (order.status === 'pending_payment') return (
    <div className="container flex flex-col items-center py-24 text-center">
      <div className="relative grid h-28 w-28 place-items-center"><span className="absolute inset-0 animate-ping rounded-full bg-violet-200" /><span className="relative grid h-20 w-20 place-items-center rounded-full bg-violet text-white"><Clock size={32} /></span></div>
      <h1 className="mt-8 text-display-md">Paiement en cours de vérification</h1>
      <p className="mt-4 max-w-lg text-neutral-600">Validez le paiement sur votre téléphone si ce n’est pas déjà fait. Cette page se met à jour automatiquement dès que la passerelle confirme la transaction.</p>
      <p className="mt-2 text-sm text-neutral-500">Commande {order.number} · {formatPrice(order.total)}</p>
      <AutoRefresh />
      <div className="mt-8 flex gap-3"><RetryPayment order={order.number} token={order.access_token} label="Reprendre le paiement" /><Link href="/contact" className="btn-ghost">Besoin d’aide ?</Link></div>
    </div>
  );

  if (order.status !== 'paid') return (
    <div className="container flex flex-col items-center py-24 text-center">
      <ErrorArt className="w-52" />
      <h1 className="mt-6 text-display-md">Paiement non abouti</h1>
      <p className="mt-4 max-w-lg text-neutral-600">La passerelle n’a pas confirmé le paiement de la commande {order.number}. Aucun produit n’a été débloqué et aucun montant n’a été encaissé par notre plateforme.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3"><RetryPayment order={order.number} token={order.access_token} /><Link href="/panier" className="btn-outline">Modifier le panier</Link></div>
    </div>
  );

  return (
    <div className="bg-violet-50/50">
      <ClearCart />
      <div className="container max-w-4xl py-14 md:py-20">
        <div className="text-center">
          <SuccessArt className="mx-auto w-44" />
          <p className="eyebrow mt-6 justify-center">Paiement vérifié</p>
          <h1 className="mt-3 text-display-md">{order.gift_email ? `Merci ${order.name.split(' ')[0]}, votre cadeau est confirmé.` : `Merci ${order.name.split(' ')[0]}, votre commande est confirmée.`}</h1>
          <p className="mt-4 text-neutral-600">La transaction a été vérifiée auprès de la passerelle {order.is_test ? '(mode test)' : 'SaaSPay'} le {formatDateTime(order.paid_at)}.</p>
        </div>

        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 sm:grid-cols-3">
          {[[Receipt, 'Référence', order.number], [Mail, order.gift_email ? 'Offert à' : 'E-mail destinataire', order.gift_email ? `${order.gift_name} · ${order.gift_email}` : order.email], [PackageCheck, 'Livraison', 'Numérique · immédiate']].map(([I, k, v]) => {
            const Icon = I as typeof Mail;
            return <div key={k as string} className="bg-white p-5"><p className="flex items-center gap-2 text-xs text-neutral-500"><Icon size={14} />{k as string}</p><p className="mt-1.5 truncate font-semibold">{v as string}</p></div>;
          })}
        </div>

        <section className="card mt-8 p-6 md:p-8">
          <h2 className="text-xl font-semibold">Produits achetés</h2>
          <ul className="mt-4 divide-y divide-neutral-100">
            {items.map((it) => {
              const p = products.find((x) => x.id === it.product_id);
              const code = codes.find((c) => c.product_id === it.product_id);
              return (
                <li key={it.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-4">
                    <div className="h-16 w-12 shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={p?.cover_variant ?? 0} image={coverSrc(p)} title={it.title} type={it.type} className="h-full w-full" /></div>
                    <div><p className="font-medium">{it.title}</p><p className="text-sm text-neutral-500">{typeLabel[it.type]} · {formatPrice(it.unit_price * it.quantity)}</p></div>
                  </div>
                  {it.type === 'service' ? <span className="badge-violet">Un expert vous contacte sous 24 h</span> : code ? <CopyCode code={code.code} /> : null}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex justify-between border-t hairline pt-4 font-semibold"><span>Total payé</span><span className="tabular">{formatPrice(order.total)}</span></div>
        </section>

        {order.gift_email ? (
          <section className="mt-8 rounded-xl bg-violet-deep p-6 text-white md:p-8">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-white"><Gift size={20} />Votre cadeau est parti</h2>
            <p className="mt-3 text-white/80"><strong className="text-white">{order.gift_name}</strong> vient de recevoir un e-mail à <strong className="text-white">{order.gift_email}</strong> avec {codes.length > 1 ? 'ses codes' : 'son code'} d’accès{order.gift_message ? ' et votre message' : ''}. En créant son compte avec cette adresse, le contenu s’ajoute tout seul à sa bibliothèque.</p>
            <p className="mt-3 text-sm text-white/60">Les codes ci-dessus restent visibles ici et dans votre e-mail de confirmation, au cas où il faudrait les lui transmettre autrement (WhatsApp, SMS…).</p>
          </section>
        ) : (
        <section className="mt-8 rounded-xl bg-violet-deep p-6 text-white md:p-8">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-white"><KeyRound size={20} />Accéder à vos produits</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              user ? 'Vos produits sont déjà dans votre bibliothèque.' : 'Créez votre compte (ou connectez-vous) avec ' + order.email + '.',
              'Vos codes uniques sont aussi envoyés par e-mail. Chaque code est utilisable une fois.',
              'Lisez et visionnez depuis l’espace client, sur tous vos appareils.',
            ].map((t, i) => <li key={i} className="rounded-lg bg-white/10 p-4 text-sm text-white/85"><span className="mb-2 block font-mono text-violet-200">0{i + 1}</span>{t}</li>)}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            {user ? <Link href="/compte/bibliotheque" className="btn-white"><BookOpen size={16} /> Ouvrir ma bibliothèque</Link>
              : <><Link href={`/connexion?mode=inscription&email=${encodeURIComponent(order.email)}&next=/compte/bibliotheque`} className="btn-white">Créer mon compte</Link><Link href="/deblocage" className="btn border border-white/40 text-white hover:bg-white/10">Utiliser un code</Link></>}
          </div>
        </section>
        )}
      </div>
    </div>
  );
}
