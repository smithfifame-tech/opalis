import Link from 'next/link';
import { CheckCircle2, Clock, Eye, Megaphone, Rocket, ShoppingBag, XCircle } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { StatCard } from '@/components/admin/Charts';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { BoostPicker } from '@/components/seller/BoostPicker';
import { FacebookGlyph } from '@/components/seller/FacebookPage';
import { requireSeller, sellerWallet } from '@/lib/marketplace';
import { boostConfig, sellerBoosts } from '@/lib/boosts';
import { refreshOrderPayment } from '@/lib/payments';
import { store } from '@/lib/store';
import { coverSrc } from '@/lib/media';
import { formatDateTime, formatPrice } from '@/lib/format';

export const metadata = { title: 'Booster mes ventes' };
export const dynamic = 'force-dynamic';

const LABEL = { pending: 'En attente de paiement', active: 'À la une', expired: 'Terminé', cancelled: 'Annulé' } as const;

export default async function SellerBoostsPage({ searchParams }: { searchParams: Promise<{ commande?: string; produit?: string }> }) {
  const sp = await searchParams;
  const { user, seller } = await requireSeller();

  // Retour de paiement Mobile Money : on vérifie la transaction sans attendre le webhook
  let banner: { ok: boolean; text: string } | null = null;
  if (sp.commande) {
    const order = await store().findOne('orders', { number: sp.commande.slice(0, 40) });
    if (order && order.kind === 'boost' && order.user_id === user.id) {
      const r = order.payment_status === 'paid' ? { outcome: 'already_paid' as const } : await refreshOrderPayment(order).catch(() => null);
      const fresh = await store().get('orders', order.id);
      if (fresh?.payment_status === 'paid' || r?.outcome === 'paid' || r?.outcome === 'already_paid') banner = { ok: true, text: `Paiement reçu (${order.number}) : votre boost est actif.` };
      else if (fresh?.payment_status === 'failed') banner = { ok: false, text: `Le paiement ${order.number} n’a pas abouti. Aucun montant n’a été prélevé : vous pouvez réessayer.` };
      else banner = { ok: true, text: `Paiement ${order.number} en cours de confirmation : le boost s’activera automatiquement dès réception.` };
    }
  }

  const [boosts, wallet, cfg, { rows: published }] = await Promise.all([
    sellerBoosts(seller.id), sellerWallet(seller.id), boostConfig(),
    store().list('products', { eq: { seller_id: seller.id, status: 'published' }, order: { column: 'created_at', ascending: false } }),
  ]);
  const done = boosts.filter((b) => b.status === 'active' || b.status === 'expired');
  const spent = done.reduce((t, b) => t + b.price, 0);
  const views = done.reduce((t, b) => t + b.viewsGained, 0);
  const sales = done.reduce((t, b) => t + b.salesGained, 0);

  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Booster mes ventes" intro="Mettez vos produits « À la une » : en tête de l’accueil et de la boutique, avec un badge visible par tous les visiteurs." />
      {banner && <p className={`mb-6 flex items-center gap-2 rounded-lg px-4 py-3 text-sm ${banner.ok ? 'bg-violet-50 text-violet-deep' : 'bg-ink text-white'}`}>{banner.ok ? <CheckCircle2 size={17} /> : <XCircle size={17} />}{banner.text}</p>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Boosts actifs" value={String(boosts.filter((b) => b.status === 'active').length)} />
        <StatCard label="Investi en boosts" value={formatPrice(spent)} />
        <StatCard label="Vues pendant les boosts" value={views.toLocaleString('fr-FR')} />
        <StatCard label="Ventes pendant les boosts" value={String(sales)} />
      </div>

      <section className="card mb-6 p-6 md:p-8">
        <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold"><Rocket size={18} className="text-violet" />Nouveau boost</h2>
        {cfg.enabled
          ? <BoostPicker products={published.map((p) => ({ id: p.id, title: p.title }))} packages={cfg.packages} walletAvailable={wallet.available} defaultProductId={sp.produit} />
          : <p className="text-sm text-neutral-500">Le boost est momentanément indisponible.</p>}
        <p className="mt-5 text-sm text-neutral-600">Pour booster vos pages Facebook, Instagram, TikTok, YouTube… : <Link href="/vendeur/reseaux" className="font-medium text-violet underline">Mes réseaux sociaux</Link>.</p>
      </section>

      <section className="card overflow-hidden">
        <h2 className="border-b hairline px-6 py-4 font-semibold">Historique</h2>
        {boosts.length ? (
          <ul className="divide-y divide-neutral-100">
            {boosts.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <span className="grid h-14 w-10 shrink-0 place-items-center overflow-hidden rounded-[3px] bg-violet-50 text-violet shadow-soft">{b.target === 'facebook' && <FacebookGlyph size={18} />}{b.target === 'social' && <Megaphone size={18} />}{b.product && <ProductCover variant={b.product.cover_variant} image={coverSrc(b.product)} title={b.product.title} type={b.product.type} className="h-full w-full" />}</span>
                <div className="min-w-0 flex-1">
                  {b.target === 'facebook' || b.target === 'social' ? <Link href="/vendeur/reseaux" className="block truncate font-medium hover:text-violet">{b.target === 'social' ? 'Page de réseau social' : 'Ma page Facebook'}</Link>
                    : b.product ? <Link href={`/vendeur/produits/${b.product.id}/en-ligne`} className="block truncate font-medium hover:text-violet">{b.product.title}</Link> : <span className="text-neutral-500">Produit supprimé</span>}
                  <p className="text-sm text-neutral-500">{b.days} jours · {formatPrice(b.price)} · {b.paid_with === 'wallet' ? 'payé avec le solde' : b.paid_with === 'mobile_money' ? 'payé par Mobile Money' : b.paid_with === 'admin' ? 'offert' : 'paiement en attente'}
                    {b.starts_at && b.ends_at ? ` · du ${formatDateTime(b.starts_at)} au ${formatDateTime(b.ends_at)}` : ` · demandé le ${formatDateTime(b.created_at)}`}</p>
                </div>
                {b.status !== 'pending' && (b.target ?? 'product') === 'product' && <div className="flex gap-4 text-sm text-neutral-600"><span className="inline-flex items-center gap-1"><Eye size={14} />+{b.viewsGained}</span><span className="inline-flex items-center gap-1"><ShoppingBag size={14} />+{b.salesGained}</span></div>}
                <span className={`badge ${b.status === 'active' ? 'bg-violet text-white' : b.status === 'pending' ? 'badge-violet' : 'bg-neutral-100 text-neutral-600'}`}>{b.status === 'pending' ? <Clock size={12} /> : null}{LABEL[b.status]}</span>
              </li>
            ))}
          </ul>
        ) : <p className="px-6 py-10 text-center text-sm text-neutral-500">Aucun boost pour l’instant. Votre premier boost peut faire décoller un produit en quelques jours.</p>}
      </section>
    </div>
  );
}
