import Link from 'next/link';
import { CheckCircle2, CircleSlash, RefreshCw } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { StatCard } from '@/components/admin/Charts';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { formatDateTime, formatPrice } from '@/lib/format';
import { getPaymentMode, saspayConfig } from '@/lib/payments';
import { siteUrl } from '@/lib/settings';
import { reverifyTransaction } from '../actions';

export const metadata = { title: 'Paiements' };

export default async function PaymentsAdmin() {
  const [{ rows: txs }, { rows: orders }, { rows: hooks }, mode] = await Promise.all([
    store().list('payment_transactions', { order: { column: 'created_at', ascending: false } }), store().list('orders'),
    store().list('webhook_events', { order: { column: 'created_at', ascending: false }, limit: 8 }), getPaymentMode(),
  ]);
  const ok = txs.filter((t) => t.status === 'succeeded');
  const cfg = saspayConfig();
  return (
    <>
      <AdminTitle title="Paiements" intro="Transactions SaaSPay (Mobile Money). Une commande n’est livrée qu’après relecture de la transaction auprès de l’API." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <p className="text-sm text-neutral-500">Passerelle</p>
          <p className="mt-2 flex items-center gap-2 text-lg font-semibold">{mode === 'saspay' ? <><CheckCircle2 className="text-violet" size={20} />SaaSPay {cfg.env === 'live' ? 'production' : 'sandbox'}</> : mode === 'test' ? <><CircleSlash size={20} />Mode test</> : <><CircleSlash size={20} />Fermée</>}</p>
          <Link href="/admin/parametres#paiement" className="mt-1 inline-block text-xs text-violet">Configuration</Link>
        </div>
        <StatCard label="Transactions réussies" value={String(ok.length)} hint={`sur ${txs.length}`} />
        <StatCard label="Montant encaissé" value={formatPrice(ok.reduce((s, t) => s + t.amount, 0))} />
        <StatCard label="Échecs / annulations" value={String(txs.filter((t) => t.status === 'failed' || t.status === 'cancelled').length)} />
      </div>
      <DataTable headers={['Référence', 'Commande', 'Fournisseur', 'Montant', 'Date', 'Statut']} pageSize={15} placeholder="Référence, commande…"
        filters={[{ value: 'succeeded', label: 'Réussies' }, { value: 'pending', label: 'En attente' }, { value: 'failed', label: 'Échouées' }, { value: 'cancelled', label: 'Annulées' }]}
        rows={txs.map((t) => {
          const o = orders.find((x) => x.id === t.order_id);
          return {
            id: t.id, filter: t.status, search: `${t.public_id} ${o?.number} ${o?.email} ${t.provider_tx_id}`,
            cells: [
              <div key="r"><p className="font-mono text-xs">{t.public_id}</p>{t.failure_reason && <p className="max-w-[260px] truncate text-xs text-neutral-500">{t.failure_reason}</p>}</div>,
              o ? <Link key="o" href={`/admin/commandes?q=${o.number}`} className="hover:text-violet">{o.number}</Link> : '—',
              <span key="p" className="uppercase text-neutral-600">{t.provider === 'saspay' ? 'SaaSPay' : t.provider_tx_id?.startsWith('manual') ? 'Manuel' : 'Test'}</span>,
              <span key="a" className="tabular">{formatPrice(t.amount)}</span>, <span key="d" className="text-neutral-500">{formatDateTime(t.created_at)}</span>, <StatusBadge key="s" status={t.status} />,
            ],
            actions: t.provider === 'saspay' && ['created', 'pending'].includes(t.status) ? <ActionButton action={reverifyTransaction.bind(null, t.public_id)}><RefreshCw size={14} />Vérifier</ActionButton> : undefined,
          };
        })} />
      <section className="card mt-6 p-6">
        <h2 className="font-semibold">Webhook</h2>
        <p className="mt-1 text-sm text-neutral-600">URL à déclarer dans SaaSPay (événements <code className="font-mono">transaction.success</code> et <code className="font-mono">transaction.failed</code>) :</p>
        <p className="mt-2 rounded-md bg-neutral-50 p-3 font-mono text-sm">{siteUrl()}/api/webhooks/saspay</p>
        <h3 className="mt-5 text-sm font-semibold">Derniers événements reçus</h3>
        <ul className="mt-2 space-y-1 text-xs">{hooks.map((h) => <li key={h.id} className="flex flex-wrap justify-between gap-2 rounded bg-neutral-50 p-2"><span className="font-mono">{h.event_id}</span><span>{formatDateTime(h.created_at)}</span><span>{h.processed_at ? 'traité' : 'ignoré / en attente'}</span></li>)}{!hooks.length && <li className="text-neutral-500">Aucun événement reçu pour l’instant.</li>}</ul>
      </section>
    </>
  );
}
