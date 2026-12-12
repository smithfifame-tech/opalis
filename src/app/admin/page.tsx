import Link from 'next/link';
import { AlertTriangle, ArrowRight, Plus } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { AreaChart, BarList, StatCard } from '@/components/admin/Charts';
import { StatusBadge } from '@/components/ui/Basics';
import { computeStats } from '@/lib/admin/data';
import { store } from '@/lib/store';
import { formatPrice, relativeTime } from '@/lib/format';
import { getPaymentMode } from '@/lib/payments';
import { healthScore } from '@/lib/monitor';
import { Sparkles } from 'lucide-react';

export const metadata = { title: 'Tableau de bord' };

export default async function AdminDashboard() {
  const [s, { rows: recent }, { rows: tickets }, { rows: requests }, mode, health, { rows: urgent }] = await Promise.all([
    computeStats(30), store().list('orders', { order: { column: 'created_at', ascending: false }, limit: 7 }),
    store().list('tickets', { eq: { status: 'open' }, limit: 4 }), store().list('service_requests', { eq: { status: 'new' }, limit: 4 }), getPaymentMode(),
    healthScore().catch(() => null), store().list('site_issues', { eq: { status: 'open' }, in: { severity: ['critical', 'high'] }, limit: 3 }).catch(() => ({ rows: [] as { id: string; title: string }[] })),
  ]);
  return (
    <>
      <AdminTitle title="Tableau de bord" intro="Activité des 30 derniers jours." action={<><Link href="/admin/produits/nouveau" className="btn-primary btn-sm"><Plus size={15} />Nouveau produit</Link><Link href="/admin/statistiques" className="btn-outline btn-sm">Statistiques</Link></>} />
      {mode !== 'saspay' && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-deep">
          <AlertTriangle size={17} />{mode === 'test' ? 'Paiements en MODE TEST : SaaSPay n’est pas configuré.' : 'Paiement fermé : configurez SaaSPay.'}
          <Link href="/admin/parametres" className="ml-auto font-medium underline">Configurer</Link>
        </div>
      )}
      {health !== null && (
        <Link href="/admin/ia" className={`mb-6 flex flex-wrap items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${urgent.length ? 'bg-ink text-white hover:bg-violet-deep' : 'border border-neutral-200 bg-white hover:border-violet'}`}>
          <Sparkles size={17} className={urgent.length ? '' : 'text-violet'} />
          <span className="font-medium">Assistant IA : santé du site {health}/100</span>
          <span className={urgent.length ? 'text-white/75' : 'text-neutral-500'}>{urgent.length ? `${urgent.length} problème(s) prioritaire(s) — ${urgent[0].title}` : 'Aucun problème prioritaire.'}</span>
          <span className="ml-auto font-medium underline">Ouvrir</span>
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Chiffre d’affaires" value={formatPrice(s.revenue)} delta={s.revenueDelta} hint="vs 30 j précédents" />
        <StatCard label="Commandes payées" value={String(s.orders)} delta={s.ordersDelta} hint="vs 30 j précédents" />
        <StatCard label="Panier moyen" value={formatPrice(s.aov)} />
        <StatCard label="Taux de paiement" value={`${s.conversion} %`} hint={`${s.newCustomers} nouveaux clients`} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Revenus quotidiens</h2><span className="text-sm text-neutral-500 tabular">{formatPrice(s.revenue)}</span></div>
          <div className="mt-4"><AreaChart data={s.series} /></div>
        </section>
        <section className="card p-6"><h2 className="mb-5 font-semibold">Meilleurs produits</h2><BarList items={s.top.map((t) => ({ label: t.label, value: t.value, sub: `×${t.count}` }))} /></section>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b hairline p-5"><h2 className="font-semibold">Dernières commandes</h2><Link href="/admin/commandes" className="inline-flex items-center gap-1 text-sm text-violet">Tout voir <ArrowRight size={14} /></Link></div>
          <ul className="divide-y divide-neutral-100">
            {recent.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <Link href={`/admin/commandes?q=${o.number}`} className="font-medium hover:text-violet">{o.number}</Link>
                <span className="min-w-0 flex-1 truncate text-neutral-500">{o.name} · {o.email}</span>
                <StatusBadge status={o.status} /><span className="w-28 text-right font-medium tabular">{formatPrice(o.total)}</span>
                <span className="w-20 text-right text-xs text-neutral-400">{relativeTime(o.created_at)}</span>
              </li>
            ))}
          </ul>
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <div className="flex items-center justify-between"><h2 className="font-semibold">Tickets ouverts</h2><Link href="/admin/support" className="text-sm text-violet">Gérer</Link></div>
            <ul className="mt-3 space-y-2 text-sm">{tickets.map((t) => <li key={t.id} className="flex justify-between gap-3"><span className="truncate">{t.subject}</span>{t.priority === 'high' && <span className="badge-ink">Urgent</span>}</li>)}{!tickets.length && <li className="text-neutral-500">Aucun ticket ouvert.</li>}</ul>
          </section>
          <section className="card p-5">
            <div className="flex items-center justify-between"><h2 className="font-semibold">Demandes de prestation</h2><Link href="/admin/services" className="text-sm text-violet">Gérer</Link></div>
            <ul className="mt-3 space-y-2 text-sm">{requests.map((r) => <li key={r.id} className="flex justify-between gap-3"><span className="truncate">{r.name}</span><span className="text-xs text-neutral-400">{relativeTime(r.created_at)}</span></li>)}{!requests.length && <li className="text-neutral-500">Aucune nouvelle demande.</li>}</ul>
          </section>
        </div>
      </div>
    </>
  );
}
