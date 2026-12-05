import Link from 'next/link';
import { Eye } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { DetailButton } from '@/components/admin/DetailButton';
import { ActionButton } from '@/components/admin/ActionButton';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { formatDateTime, formatPrice, typeLabel } from '@/lib/format';
import { orderAction } from '../actions';

export const metadata = { title: 'Commandes' };

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ q?: string; statut?: string }> }) {
  const sp = await searchParams;
  const [{ rows: orders }, { rows: items }, { rows: txs }, { rows: codes }] = await Promise.all([
    store().list('orders', { order: { column: 'created_at', ascending: false } }), store().list('order_items'), store().list('payment_transactions'), store().list('access_codes'),
  ]);
  return (
    <>
      <AdminTitle title="Commandes" intro="Toutes les commandes, leur statut de paiement et leur livraison." action={<Link href="/api/admin/export?type=orders" className="btn-outline btn-sm">Exporter (CSV)</Link>} />
      <DataTable headers={['Commande', 'Client', 'Articles', 'Total', 'Date', 'Statut']} pageSize={15} initialQuery={sp.q ?? ''} initialFilter={sp.statut ?? ''} placeholder="N° de commande, e-mail, nom…"
        filters={[{ value: 'paid', label: 'Payées' }, { value: 'pending_payment', label: 'En attente' }, { value: 'failed', label: 'Échouées' }, { value: 'refunded', label: 'Remboursées' }, { value: 'cancelled', label: 'Annulées' }]}
        rows={orders.map((o) => {
          const its = items.filter((i) => i.order_id === o.id), t = txs.filter((x) => x.order_id === o.id), cs = codes.filter((c) => c.order_id === o.id);
          return {
            id: o.id, filter: o.status, search: `${o.number} ${o.email} ${o.name} ${o.phone}`,
            cells: [
              <span key="n" className="font-medium">{o.number}{o.is_test && <span className="badge-outline ml-2">test</span>}</span>,
              <div key="c"><p>{o.name}</p><p className="text-xs text-neutral-500">{o.email}</p></div>,
              <span key="i" className="text-neutral-600">{its.length} article{its.length > 1 ? 's' : ''}</span>,
              <span key="t" className="font-medium tabular">{formatPrice(o.total)}</span>, <span key="d" className="text-neutral-500">{formatDateTime(o.created_at)}</span>, <StatusBadge key="s" status={o.status} />,
            ],
            actions: (
              <DetailButton title={`Commande ${o.number}`} label={<><Eye size={15} />Détail</>}>
                <div className="grid gap-4 text-sm sm:grid-cols-3">
                  <div><p className="text-neutral-500">Client</p><p className="font-medium">{o.name}</p><p>{o.email}</p><p>{o.phone}</p></div>
                  <div><p className="text-neutral-500">Statut</p><StatusBadge status={o.status} /><p className="mt-1 text-neutral-500">Payée le {formatDateTime(o.paid_at)}</p></div>
                  <div><p className="text-neutral-500">Montants</p><p>Sous-total {formatPrice(o.subtotal)}</p>{o.discount > 0 && <p>Remise {o.coupon_code} −{formatPrice(o.discount)}</p>}<p className="font-semibold">Total {formatPrice(o.total)}</p>{o.affiliate_code && <p className="text-violet">Affilié : {o.affiliate_code}</p>}</div>
                </div>
                <h3 className="mt-6 text-sm font-semibold">Articles & codes</h3>
                <ul className="mt-2 divide-y divide-neutral-100 rounded-md border border-neutral-200 text-sm">{its.map((i) => { const c = cs.find((x) => x.product_id === i.product_id); return <li key={i.id} className="flex flex-wrap justify-between gap-2 p-3"><span>{i.title} <span className="text-neutral-500">· {typeLabel[i.type]} ×{i.quantity}</span></span><span className="flex gap-3">{c && <span className="font-mono text-xs">{c.code} <StatusBadge status={c.status} /></span>}<span className="tabular">{formatPrice(i.unit_price * i.quantity)}</span></span></li>; })}</ul>
                <h3 className="mt-6 text-sm font-semibold">Transactions</h3>
                <ul className="mt-2 space-y-1 text-xs">{t.map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-2 rounded-md bg-neutral-50 p-2.5"><span className="font-mono">{x.public_id} · {x.provider}</span><span>{formatDateTime(x.created_at)}</span><StatusBadge status={x.status} />{x.failure_reason && <span className="w-full text-neutral-500">{x.failure_reason}</span>}</li>)}{!t.length && <li className="text-neutral-500">Aucune transaction.</li>}</ul>
                <div className="mt-6 flex flex-wrap gap-2 border-t hairline pt-5">
                  {o.status === 'paid' && <ActionButton action={orderAction.bind(null, o.id, 'resend')}>Renvoyer l’e-mail de livraison</ActionButton>}
                  {o.status === 'paid' && <ActionButton action={orderAction.bind(null, o.id, 'refund')} className="btn-danger btn-sm" confirm="Marquer cette commande comme remboursée ? Les accès et codes associés seront révoqués. Le reversement s’effectue depuis votre compte SaaSPay." confirmLabel="Rembourser">Rembourser</ActionButton>}
                  {o.status !== 'paid' && o.status !== 'refunded' && <ActionButton action={orderAction.bind(null, o.id, 'mark_paid')} className="btn-primary btn-sm" confirm="Valider manuellement le paiement (encaissement constaté hors ligne) ? Les produits seront livrés immédiatement. Action tracée." confirmLabel="Valider et livrer">Valider manuellement</ActionButton>}
                  {o.status === 'pending_payment' && <ActionButton action={orderAction.bind(null, o.id, 'cancel')} confirm="Annuler cette commande ?" confirmLabel="Annuler la commande">Annuler</ActionButton>}
                  {o.status === 'paid' && <Link href={`/compte/factures/${o.id}`} className="btn-ghost btn-sm">Facture</Link>}
                </div>
              </DetailButton>
            ),
          };
        })} />
    </>
  );
}
