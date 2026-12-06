import Link from 'next/link';
import { ArrowRight, BadgeCheck, Camera, Plus, Rocket, Wallet } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { AreaChart, BarList, StatCard } from '@/components/admin/Charts';
import { requireSeller, sellerWallet, marketplaceConfig } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { formatDateTime, formatPrice } from '@/lib/format';

export const metadata = { title: 'Espace vendeur' };

export default async function SellerHome() {
  const { seller } = await requireSeller();
  const [{ rows: products }, { rows: items }, wallet, cfg] = await Promise.all([
    store().list('products', { eq: { seller_id: seller.id } }),
    store().list('order_items', { eq: { seller_id: seller.id } }),
    sellerWallet(seller.id), marketplaceConfig(),
  ]);
  const sales = wallet.entries.filter((e) => e.kind === 'sale');
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 29 + i); return d; });
  const series = days.map((d) => ({ label: d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }), value: sales.filter((e) => { const t = new Date(e.created_at); return t >= d && t < new Date(d.getTime() + 86_400_000); }).reduce((t, e) => t + e.amount, 0) }));
  const month = series.reduce((t, x) => t + x.value, 0);
  const views = products.reduce((t, p) => t + (p.views ?? 0), 0);
  const soldUnits = products.reduce((t, p) => t + p.sales_count, 0);
  const top = products.map((p) => ({ label: p.title, value: items.filter((i) => i.product_id === p.id).reduce((t, i) => t + i.seller_amount, 0), sub: `${p.sales_count} vente(s)` })).sort((a, b) => b.value - a.value).slice(0, 5);
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title={`Bonjour, ${seller.shop_name}`} intro={`Commission plateforme : ${seller.commission_percent ?? cfg.commission} % · Vous recevez ${100 - (seller.commission_percent ?? cfg.commission)} % de chaque vente.`}
        action={<Link href="/vendeur/produits/nouveau" className="btn-violet btn-sm"><Plus size={15} />Ajouter un produit</Link>} />
      <div className="mb-6 overflow-hidden rounded-2xl bg-violet-deep p-6 text-white md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex items-center gap-2 text-sm text-violet-200"><Wallet size={16} />Solde disponible au retrait</p>
            <p className="mt-2 text-4xl font-semibold tabular md:text-5xl">{formatPrice(wallet.available)}</p>
            <p className="mt-2 text-sm text-white/60">{wallet.pending > 0 ? `${formatPrice(wallet.pending)} en cours de libération${wallet.nextRelease ? ` (prochaine le ${formatDateTime(wallet.nextRelease)})` : ''}` : 'Aucun montant en attente.'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/vendeur/portefeuille" className="btn-white">Retirer sur mon Mobile Money <ArrowRight size={16} /></Link>
            <Link href="/vendeur/boosts" className="btn border border-white/30 text-white hover:bg-white/10"><Rocket size={16} />Booster mes ventes</Link>
          </div>
        </div>
      </div>
      {(!seller.logo || !seller.banner) && (
        <Link href="/vendeur/boutique" className="group mb-6 flex items-center gap-4 rounded-xl border border-violet-200 bg-violet-50 p-4 transition hover:border-violet">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet text-white"><Camera size={19} /></span>
          <span className="min-w-0 flex-1"><span className="block font-semibold text-violet-deep">{!seller.logo && !seller.banner ? 'Ajoutez votre photo de profil et la couverture de votre boutique' : !seller.logo ? 'Ajoutez votre photo de profil' : 'Ajoutez la couverture de votre boutique'}</span>
            <span className="block text-sm text-neutral-600">Une boutique avec un visage inspire confiance : elle apparaît sur vos produits, votre page et les liens partagés.</span></span>
          <ArrowRight size={18} className="shrink-0 text-violet transition-transform group-hover:translate-x-1" />
        </Link>
      )}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Gains sur 30 jours" value={formatPrice(month)} />
        <StatCard label="Gains totaux" value={formatPrice(wallet.earned)} />
        <StatCard label="Ventes" value={String(items.length)} />
        <StatCard label="Vues des fiches" value={views.toLocaleString('fr-FR')} />
        <StatCard label="Taux de conversion" value={views ? `${((soldUnits / views) * 100).toFixed(1)} %` : '—'} />
        <StatCard label="Produits publiés" value={`${products.filter((p) => p.status === 'published').length} / ${products.length}`} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="card p-6"><h2 className="mb-4 font-semibold">Gains des 30 derniers jours</h2><AreaChart data={series} /></section>
        <section className="card p-6"><h2 className="mb-4 font-semibold">Meilleurs produits</h2>{top.some((t) => t.value) ? <BarList items={top} /> : <p className="text-sm text-neutral-500">Vos premières ventes apparaîtront ici.</p>}</section>
      </div>
      {!products.length && (
        <section className="card mt-6 flex flex-col items-center p-10 text-center">
          <BadgeCheck size={36} className="text-violet" />
          <h2 className="mt-4 text-xl font-semibold">Votre boutique est certifiée</h2>
          <p className="mt-2 max-w-md text-neutral-600">Ajoutez votre premier produit : titre, prix, photo de couverture, fichier et extrait gratuit.</p>
          <Link href="/vendeur/produits/nouveau" className="btn-violet mt-6"><Plus size={16} />Créer mon premier produit</Link>
        </section>
      )}
    </div>
  );
}
