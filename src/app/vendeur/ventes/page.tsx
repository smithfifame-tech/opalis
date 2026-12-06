import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { StatCard } from '@/components/admin/Charts';
import { requireSeller } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { formatDateTime, formatPrice } from '@/lib/format';

export const metadata = { title: 'Ventes' };

export default async function SellerSales() {
  const { seller } = await requireSeller();
  const { rows: items } = await store().list('order_items', { eq: { seller_id: seller.id } });
  const orderIds = [...new Set(items.map((i) => i.order_id))];
  const { rows: orders } = orderIds.length ? await store().list('orders', { in: { id: orderIds } }) : { rows: [] };
  const lines = items.map((i) => ({ i, o: orders.find((o) => o.id === i.order_id)! })).filter((x) => x.o).sort((a, b) => (b.o.paid_at ?? '').localeCompare(a.o.paid_at ?? ''));
  const paid = lines.filter((x) => x.o.status === 'paid');
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Ventes" intro="Chaque vente payée est créditée dans votre portefeuille, commission déduite." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Montant payé par vos clients" value={formatPrice(paid.reduce((t, x) => t + x.i.seller_amount + x.i.commission, 0))} />
        <StatCard label="Commission plateforme" value={formatPrice(paid.reduce((t, x) => t + x.i.commission, 0))} />
        <StatCard label="Vos gains nets" value={formatPrice(paid.reduce((t, x) => t + x.i.seller_amount, 0))} />
      </div>
      <DataTable headers={['Date', 'Commande', 'Produit', 'Client', 'Payé', 'Commission', 'Net', 'Statut']} empty="Aucune vente pour l’instant."
        rows={lines.map(({ i, o }) => ({
          id: i.id, search: `${o.number} ${i.title}`,
          cells: [<span key="d" className="text-neutral-500">{formatDateTime(o.paid_at ?? o.created_at)}</span>, <span key="n" className="font-mono text-xs">{o.number}</span>, i.title,
            i.type === 'service' ? <div key="cl"><p>{o.name}</p><p className="text-xs text-neutral-500">{o.email} · {o.phone}</p></div> : o.name.split(' ')[0], <span key="g" className="tabular">{formatPrice(i.seller_amount + i.commission)}</span>, <span key="c" className="tabular text-neutral-500">−{formatPrice(i.commission)}</span>,
            <strong key="net" className="tabular text-violet-deep">{formatPrice(i.seller_amount)}</strong>,
            <span key="s" className={o.status === 'paid' ? 'badge-violet' : 'badge-ink'}>{o.status === 'paid' ? 'Payée' : o.status === 'refunded' ? 'Remboursée' : o.status}</span>],
        }))} />
    </div>
  );
}
