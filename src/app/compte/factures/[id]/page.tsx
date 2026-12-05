import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { isAdmin, requireUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { getSettings } from '@/lib/settings';
import { formatDate, formatPrice, typeLabel } from '@/lib/format';
import { Logo } from '@/components/ui/Basics';
import { PrintButton } from './PrintButton';

export const metadata = { title: 'Facture' };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([requireUser(), params]);
  const order = await store().get('orders', id);
  if (!order || order.status !== 'paid' || (order.user_id !== user.id && !isAdmin(user))) notFound();
  const [{ rows: items }, s] = await Promise.all([store().list('order_items', { eq: { order_id: order.id } }), getSettings()]);
  return (
    <>
      <div className="no-print mb-6 flex items-center justify-between"><Link href="/compte/factures" className="btn-ghost -ml-3"><ArrowLeft size={16} />Factures</Link><PrintButton /></div>
      <article className="mx-auto max-w-3xl rounded-lg border border-neutral-200 bg-white p-8 md:p-12 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b hairline pb-8">
          <div><Logo /><p className="mt-4 text-sm text-neutral-600">{s.address}<br />{s.contact_email}<br />{s.contact_phone}</p></div>
          <div className="text-right"><p className="text-2xl font-semibold text-violet-deep">Facture</p><p className="mt-1 font-mono text-sm">FAC-{order.number.replace('OPL-', '')}</p><p className="mt-3 text-sm text-neutral-600">Émise le {formatDate(order.paid_at)}<br />Commande {order.number}</p></div>
        </header>
        <section className="grid gap-6 py-8 sm:grid-cols-2">
          <div><p className="text-xs uppercase tracking-wider text-neutral-500">Facturé à</p><p className="mt-2 font-semibold">{order.name}</p><p className="text-sm text-neutral-600">{order.email}<br />{order.phone}</p></div>
          <div className="sm:text-right"><p className="text-xs uppercase tracking-wider text-neutral-500">Paiement</p><p className="mt-2 font-semibold">Mobile Money · SaaSPay{order.is_test ? ' (test)' : ''}</p><p className="text-sm text-neutral-600">Statut : payée</p></div>
        </section>
        <table className="w-full text-sm">
          <thead><tr className="border-y border-ink text-left text-xs uppercase tracking-wider"><th className="py-3">Désignation</th><th className="py-3 text-center">Qté</th><th className="py-3 text-right">Prix unitaire</th><th className="py-3 text-right">Total</th></tr></thead>
          <tbody>{items.map((i) => <tr key={i.id} className="border-b border-neutral-200"><td className="py-3"><p className="font-medium">{i.title}</p><p className="text-xs text-neutral-500">{typeLabel[i.type]}</p></td><td className="py-3 text-center tabular">{i.quantity}</td><td className="py-3 text-right tabular">{formatPrice(i.unit_price)}</td><td className="py-3 text-right tabular">{formatPrice(i.unit_price * i.quantity)}</td></tr>)}</tbody>
        </table>
        <dl className="ml-auto mt-6 w-full max-w-xs space-y-2 text-sm">
          <div className="flex justify-between"><dt>Sous-total</dt><dd className="tabular">{formatPrice(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between"><dt>Réduction ({order.coupon_code})</dt><dd className="tabular">− {formatPrice(order.discount)}</dd></div>}
          <div className="flex justify-between border-t border-ink pt-3 text-base font-semibold"><dt>Total TTC</dt><dd className="tabular">{formatPrice(order.total)}</dd></div>
        </dl>
        <p className="mt-12 text-xs text-neutral-500">Contenus numériques livrés le {formatDate(order.paid_at)}. Merci pour votre confiance.</p>
      </article>
    </>
  );
}
