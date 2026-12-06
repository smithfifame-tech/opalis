import Link from 'next/link';
import { FileText } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { PageTitle } from '@/components/account/Shell';
import { StatusBadge } from '@/components/ui/Basics';
import { EmptyArt } from '@/components/illustrations/Art';
import { formatDateTime, formatPrice, typeLabel } from '@/lib/format';
import { CopyCode, RetryPayment } from '@/app/(site)/confirmation/ConfirmationClient';

export const metadata = { title: 'Mes commandes' };

export default async function OrdersPage() {
  const user = await requireUser();
  const { rows: orders } = await store().list('orders', { eq: { user_id: user.id }, neq: { kind: 'boost' }, order: { column: 'created_at', ascending: false } });
  const ids = orders.map((o) => o.id);
  const [{ rows: items }, { rows: codes }] = ids.length
    ? await Promise.all([store().list('order_items', { in: { order_id: ids } }), store().list('access_codes', { in: { order_id: ids } })])
    : [{ rows: [] }, { rows: [] }];
  return (
    <>
      <PageTitle title="Commandes" intro="Historique de vos achats, codes d’accès et statuts de paiement." />
      {!orders.length && <div className="card flex flex-col items-center py-16 text-center"><EmptyArt className="w-40" /><p className="mt-4 font-semibold">Aucune commande</p><Link href="/boutique" className="btn-primary mt-5">Commencer mes achats</Link></div>}
      <div className="space-y-4">
        {orders.map((o) => (
          <details key={o.id} className="card group overflow-hidden" open={o === orders[0]}>
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-2 p-5 hover:bg-neutral-50">
              <span className="font-semibold">{o.number}</span><span className="text-sm text-neutral-500">{formatDateTime(o.created_at)}</span>
              <StatusBadge status={o.status} />{o.is_test && <span className="badge-outline">Test</span>}
              <span className="ml-auto font-semibold tabular">{formatPrice(o.total)}</span>
            </summary>
            <div className="border-t hairline p-5">
              <ul className="divide-y divide-neutral-100">
                {items.filter((i) => i.order_id === o.id).map((i) => {
                  const c = codes.find((x) => x.order_id === o.id && x.product_id === i.product_id);
                  return (
                    <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                      <span><span className="font-medium">{i.title}</span> <span className="text-neutral-500">· {typeLabel[i.type]} · ×{i.quantity}</span></span>
                      <span className="flex items-center gap-3">{o.status === 'paid' && c && <CopyCode code={c.code} />}<span className="tabular">{formatPrice(i.unit_price * i.quantity)}</span></span>
                    </li>
                  );
                })}
              </ul>
              {o.discount > 0 && <p className="mt-2 text-sm text-violet">Réduction {o.coupon_code} : − {formatPrice(o.discount)}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                {o.status === 'paid' && <Link href={`/compte/factures/${o.id}`} className="btn-outline btn-sm"><FileText size={15} />Facture</Link>}
                {(o.status === 'pending_payment' || o.status === 'failed') && <RetryPayment order={o.number} token={o.access_token} label="Payer cette commande" />}
              </div>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
