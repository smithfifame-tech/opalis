import { notFound } from 'next/navigation';
import { store } from '@/lib/store';
import { getPaymentMode } from '@/lib/payments';
import { safeEqual } from '@/lib/security';
import { formatPrice } from '@/lib/format';
import { TestGatewayActions } from './TestGatewayActions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Passerelle de test', robots: { index: false } };

/* Page de paiement SIMULÉE (mode démo). En production, le client est redirigé vers la page hébergée SaaSPay. */
export default async function TestGateway({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  if ((await getPaymentMode()) !== 'test') notFound();
  const tx = await store().findOne('payment_transactions', { public_id: id, provider: 'test' });
  const order = tx ? await store().get('orders', tx.order_id) : null;
  if (!tx || !order || !t || !safeEqual(order.access_token, t)) notFound();
  return (
    <div className="grid min-h-screen place-items-center bg-neutral-100 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lift">
        <div className="flex items-center justify-between bg-ink px-6 py-4 text-white">
          <span className="font-semibold tracking-wide">SaaSPay <span className="font-normal text-white/60">· bac à sable</span></span>
          <span className="rounded-full bg-violet px-2.5 py-0.5 text-xs">TEST</span>
        </div>
        <div className="p-6">
          <p className="text-sm text-neutral-500">Marchand</p><p className="font-semibold">OPALIS — commande {order.number}</p>
          <div className="mt-6 rounded-lg bg-violet-50 p-5 text-center">
            <p className="text-sm text-neutral-600">Montant à payer</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight text-violet-deep tabular">{formatPrice(tx.amount)}</p>
            <p className="mt-2 text-sm text-neutral-500">Mobile Money · {order.phone}</p>
          </div>
          <p className="mt-6 text-sm text-neutral-600">Simulation : choisissez l’issue de la transaction. Un événement signé HMAC est généré et vérifié exactement comme un webhook réel.</p>
          <TestGatewayActions id={id} token={t} />
        </div>
      </div>
    </div>
  );
}
