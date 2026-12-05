import Link from 'next/link';
import clsx from 'clsx';
import { AdminTitle } from '@/components/admin/AdminShell';
import { AreaChart, BarList, Donut, StatCard } from '@/components/admin/Charts';
import { computeStats } from '@/lib/admin/data';
import { formatPrice, orderStatusLabel, typeLabelPlural } from '@/lib/format';

export const metadata = { title: 'Statistiques' };

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const sp = await searchParams;
  const days = [7, 30, 90].includes(Number(sp.periode)) ? Number(sp.periode) : 30;
  const s = await computeStats(days);
  return (
    <>
      <AdminTitle title="Statistiques" intro={`Analyse des ventes sur ${days} jours.`} action={
        <div className="flex rounded-md border border-neutral-200 bg-white p-1">{[7, 30, 90].map((d) => <Link key={d} href={`/admin/statistiques?periode=${d}`} className={clsx('rounded px-3 py-1.5 text-sm', d === days ? 'bg-ink text-white' : 'text-neutral-600 hover:text-ink')}>{d} j</Link>)}</div>
      } />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Chiffre d’affaires" value={formatPrice(s.revenue)} delta={s.revenueDelta} hint="vs période précédente" />
        <StatCard label="Commandes payées" value={String(s.orders)} delta={s.ordersDelta} />
        <StatCard label="Panier moyen" value={formatPrice(s.aov)} />
        <StatCard label="CA cumulé (depuis le lancement)" value={formatPrice(s.allTimeRevenue)} />
      </div>
      <section className="card mt-6 p-6"><h2 className="font-semibold">Revenus par jour</h2><div className="mt-4"><AreaChart data={s.series} height={260} /></div></section>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card p-6"><h2 className="mb-5 font-semibold">Commandes par jour</h2><AreaChart data={s.series.map((x) => ({ label: x.label, value: x.orders }))} height={180} valueFormat="count" /></section>
        <section className="card p-6"><h2 className="mb-5 font-semibold">Statuts des commandes</h2><Donut label="commandes" parts={s.statusCounts.filter((x) => x.count).map((x) => ({ label: orderStatusLabel[x.status], value: x.count }))} /><p className="mt-4 text-sm text-neutral-500">Taux de paiement : <span className="font-semibold text-ink">{s.conversion} %</span></p></section>
        <section className="card p-6"><h2 className="mb-5 font-semibold">CA par type de produit</h2><BarList items={s.byType.map((t) => ({ label: typeLabelPlural[t.type], value: t.value }))} /></section>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-6"><h2 className="mb-5 font-semibold">Top produits</h2><BarList items={s.top.map((t) => ({ label: t.label, value: t.value, sub: `×${t.count}` }))} /></section>
        <section className="card p-6">
          <h2 className="font-semibold">Clients</h2>
          <dl className="mt-5 grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-violet-50 p-4"><dt className="text-sm text-neutral-600">Nouveaux clients</dt><dd className="mt-1 text-2xl font-semibold tabular text-violet-deep">{s.newCustomers}</dd></div>
            <div className="rounded-lg bg-violet-50 p-4"><dt className="text-sm text-neutral-600">Total clients</dt><dd className="mt-1 text-2xl font-semibold tabular text-violet-deep">{s.totalCustomers}</dd></div>
            <div className="rounded-lg bg-violet-50 p-4"><dt className="text-sm text-neutral-600">Produits publiés</dt><dd className="mt-1 text-2xl font-semibold tabular text-violet-deep">{s.publishedProducts}</dd></div>
            <div className="rounded-lg bg-violet-50 p-4"><dt className="text-sm text-neutral-600">CA / client</dt><dd className="mt-1 text-2xl font-semibold tabular text-violet-deep">{formatPrice(s.totalCustomers ? Math.round(s.allTimeRevenue / s.totalCustomers) : 0)}</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
