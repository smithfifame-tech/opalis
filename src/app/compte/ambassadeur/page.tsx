import Link from 'next/link';
import { BadgeCheck, Banknote, Clock, Gift, Link2, MousePointerClick, ShoppingBag, Wallet } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { PageTitle } from '@/components/account/Shell';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { ActionButton } from '@/components/admin/ActionButton';
import { ShareLinks } from '@/components/share/ShareLinks';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { ambassadorConfig, ambassadorDashboard, ambassadorLink, MIN_WITHDRAWAL_FCFA, MIN_WITHDRAWAL_MESSAGE, rateFor } from '@/lib/ambassadors';
import { saspayNetworks, FALLBACK_NETWORKS } from '@/lib/payments';
import { store } from '@/lib/store';
import { coverSrc } from '@/lib/media';
import { formatDateTime, formatPrice } from '@/lib/format';
import { ambassadorWithdrawAction, joinAmbassadorAction } from '@/app/ambassadeur-actions';

export const metadata = { title: 'Programme Ambassadeurs' };
export const dynamic = 'force-dynamic';

const WD: Record<string, string> = { requested: 'En attente', processing: 'Envoi en cours', paid: 'Envoyé', rejected: 'Refusé', failed: 'Échoué' };

export default async function AmbassadorPage() {
  const user = await requireUser('/compte/ambassadeur');
  const [dash, cfg] = await Promise.all([ambassadorDashboard(user.id), ambassadorConfig()]);

  if (!dash) {
    return (
      <>
        <PageTitle title="Programme Ambassadeurs" intro="Recommandez les produits d’OPALIS et gagnez de l’argent sur chaque vente que vous apportez." />
        <div className="overflow-hidden rounded-3xl bg-[#1E0A3C] p-8 text-white md:p-12">
          <p className="font-display max-w-xl text-3xl font-semibold leading-tight text-white md:text-4xl">Partagez un lien. Touchez jusqu’à {cfg.defaultPercent} % de chaque vente.</p>
          <ul className="mt-8 grid gap-5 text-white/80 md:grid-cols-3">
            <li className="flex gap-3"><Link2 size={20} className="shrink-0 text-violet-200" />Un lien personnel pour chaque produit, prêt pour WhatsApp, Facebook ou TikTok.</li>
            <li className="flex gap-3"><Clock size={20} className="shrink-0 text-violet-200" />Votre lien reste valable 30 jours : vous êtes payé même si la personne achète plus tard.</li>
            <li className="flex gap-3"><Banknote size={20} className="shrink-0 text-violet-200" />Gains retirés sur votre Mobile Money dès {MIN_WITHDRAWAL_FCFA.toLocaleString('fr-FR')} FCFA.</li>
          </ul>
          <ActionButton action={joinAmbassadorAction} className="btn btn-lg mt-10 bg-white text-ink hover:bg-violet-50"><Gift size={18} />Devenir ambassadeur, c’est gratuit</ActionButton>
        </div>
      </>
    );
  }

  const { a, wallet, withdrawals } = dash;
  const [{ rows: products }, { rows: sellers }, networks] = await Promise.all([
    store().list('products', { eq: { status: 'published' }, order: { column: 'sales_count', ascending: false }, limit: 60 }),
    store().list('sellers', { eq: { status: 'approved' }, limit: 500 }),
    saspayNetworks().catch(() => FALLBACK_NETWORKS),
  ]);
  const own = sellers.find((x) => x.user_id === user.id);
  const items = products.filter((p) => !own || p.seller_id !== own.id).map((p) => {
    const seller = p.seller_id ? sellers.find((x) => x.id === p.seller_id) ?? null : null;
    const rate = rateFor(seller, cfg.defaultPercent);
    return { p, rate, gain: Math.round((p.price * rate) / 100) };
  }).filter((x) => x.rate > 0).sort((x, y) => y.gain - x.gain);
  const open = withdrawals.find((w) => w.status === 'requested' || w.status === 'processing');
  const canWithdraw = wallet.available >= MIN_WITHDRAWAL_FCFA;

  return (
    <>
      <PageTitle title="Programme Ambassadeurs" intro={<>Votre code : <strong className="font-mono text-ink">{a.code}</strong>. Partagez vos liens : chaque vente apportée vous rapporte une commission.</>} />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[[MousePointerClick, 'Visites via vos liens', a.clicks.toLocaleString('fr-FR')], [ShoppingBag, 'Ventes apportées', a.conversions.toLocaleString('fr-FR')], [Wallet, 'Disponible', formatPrice(wallet.available)], [Clock, 'En attente', formatPrice(wallet.pending)]].map(([I, l, v]) => {
          const Icon = I as typeof Wallet;
          return <div key={l as string} className="card p-5"><Icon size={18} className="text-violet" /><p className="mt-3 text-sm text-neutral-500">{l as string}</p><p className="font-display mt-1 text-2xl font-semibold tabular">{v as string}</p></div>;
        })}
      </div>

      <section className="card mb-8 p-6">
        <h2 className="font-semibold">Votre lien général</h2>
        <p className="mb-4 mt-1 text-sm text-neutral-600">Il mène à l’accueil d’OPALIS. Toute vente réalisée dans les 30 jours vous est attribuée.</p>
        <ShareLinks url={ambassadorLink(a.code)} text="Découvre OPALIS : ebooks, formations et services numériques, payables en Mobile Money." />
      </section>

      <section className="mb-8">
        <h2 className="mb-1 text-lg font-semibold">Produits à recommander</h2>
        <p className="mb-5 text-sm text-neutral-600">Gain estimé pour une vente au prix actuel. Les plus rémunérateurs en premier.</p>
        {items.length ? (
          <ul className="grid gap-4 xl:grid-cols-2">
            {items.slice(0, 30).map(({ p, rate, gain }) => (
              <li key={p.id} className="card flex gap-4 p-4">
                <div className="w-16 shrink-0 overflow-hidden rounded-[3px]"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="w-full" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.title}</p>
                  <p className="text-sm text-neutral-500">{formatPrice(p.price)} · <strong className="text-violet-deep">+{formatPrice(gain)}</strong> par vente ({rate} %)</p>
                  <div className="mt-3"><ShareLinks compact url={ambassadorLink(a.code, `/produit/${p.slug}`)} text={`Je te recommande « ${p.title} » sur OPALIS :`} /></div>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="card p-6 text-sm text-neutral-500">Aucun produit ouvert aux ambassadeurs pour le moment.</p>}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-semibold"><Banknote size={17} className="text-violet" />Retirer mes gains</h2>
          {open ? <p className="mt-3 rounded-lg bg-violet-50 p-4 text-sm text-violet-deep">Retrait de {formatPrice(open.amount)} {WD[open.status].toLowerCase()} vers le {open.phone}.</p>
            : !canWithdraw ? <p className="mt-3 rounded-lg bg-neutral-50 p-4 text-sm text-neutral-600">{MIN_WITHDRAWAL_MESSAGE} Solde disponible : {formatPrice(wallet.available)}.</p>
            : (
              <ActionForm action={ambassadorWithdrawAction} className="mt-4 grid gap-3 sm:grid-cols-2">
                <div><label htmlFor="amount" className="field-label">Montant (FCFA)</label><input id="amount" name="amount" type="number" min={MIN_WITHDRAWAL_FCFA} max={wallet.available} defaultValue={wallet.available} required className="input tabular" /></div>
                <div><label htmlFor="network" className="field-label">Opérateur</label><select id="network" name="network" required className="input">{networks.map((n) => <option key={n.code} value={n.code}>{n.name}</option>)}</select></div>
                <div className="sm:col-span-2"><label htmlFor="phone" className="field-label">Numéro Mobile Money</label><input id="phone" name="phone" required defaultValue={user.phone ?? ''} placeholder="+229 01 97 00 00 00" className="input" inputMode="tel" /></div>
                <div className="sm:col-span-2"><Submit className="btn-violet">Demander le retrait</Submit></div>
              </ActionForm>
            )}
          <p className="mt-4 text-xs text-neutral-500">Les commissions deviennent disponibles {cfg.holdDays ? `${cfg.holdDays} jour(s) après la vente` : 'dès la vente'}, le temps d’écarter les remboursements. Un retrait refusé ou échoué revient intégralement dans votre solde.</p>
        </section>

        <section className="card overflow-hidden">
          <h2 className="border-b hairline px-6 py-4 font-semibold">Historique</h2>
          {wallet.entries.length ? (
            <ul className="max-h-[420px] divide-y divide-neutral-100 overflow-y-auto">
              {wallet.entries.slice(0, 50).map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-4 px-6 py-3 text-sm">
                  <div className="min-w-0"><p className="truncate">{e.note}</p><p className="text-xs text-neutral-500">{formatDateTime(e.created_at)}{Number(e.amount) > 0 && new Date(e.available_at) > new Date() ? ` · disponible le ${formatDateTime(e.available_at)}` : ''}</p></div>
                  <span className={`shrink-0 font-semibold tabular ${Number(e.amount) >= 0 ? 'text-violet-deep' : 'text-neutral-500'}`}>{Number(e.amount) >= 0 ? '+' : ''}{formatPrice(Number(e.amount))}</span>
                </li>
              ))}
            </ul>
          ) : <p className="px-6 py-10 text-center text-sm text-neutral-500">Vos commissions apparaîtront ici dès votre première vente.</p>}
        </section>
      </div>
      <p className="mt-8 flex items-center gap-2 text-sm text-neutral-500"><BadgeCheck size={16} className="text-violet" />Pas de commission sur vos propres achats ni sur vos propres produits. <Link href="/ambassadeurs" className="underline">Règles du programme</Link></p>
    </>
  );
}
