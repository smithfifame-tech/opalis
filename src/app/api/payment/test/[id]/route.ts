import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { getPaymentMode, settleTransaction, signTestEvent, testWebhookSecret, verifySignature } from '@/lib/payments';
import { safeEqual } from '@/lib/security';
import { orderReturnPath } from '@/lib/boosts';

export const dynamic = 'force-dynamic';

/**
 * Passerelle SIMULÉE (mode démo / test uniquement).
 * Produit un événement signé HMAC, puis le vérifie exactement comme un webhook réel avant de régler la transaction.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if ((await getPaymentMode()) !== 'test') return NextResponse.json({ error: 'Passerelle de test désactivée.' }, { status: 403 });
  const { outcome, token } = (await req.json().catch(() => ({}))) as { outcome?: string; token?: string };
  const tx = await store().findOne('payment_transactions', { public_id: id, provider: 'test' });
  const order = tx ? await store().get('orders', tx.order_id) : null;
  if (!tx || !order || typeof token !== 'string' || !safeEqual(order.access_token, token)) return NextResponse.json({ error: 'Transaction introuvable.' }, { status: 404 });

  const body = JSON.stringify({ event: outcome === 'success' ? 'transaction.success' : 'transaction.failed', data: { id: tx.provider_tx_id, reference: tx.public_id, amount: String(tx.amount), currency: tx.currency } });
  const sig = signTestEvent(body);
  if (!verifySignature(testWebhookSecret(), body, sig.signature, sig.ts)) return NextResponse.json({ error: 'Signature invalide.' }, { status: 401 });
  const ev = JSON.parse(body);
  const r = await settleTransaction(tx.public_id, {
    status: ev.event === 'transaction.success' ? 'succeeded' : 'failed', amount: Number(ev.data.amount), currency: ev.data.currency, raw: ev,
    reason: 'Paiement refusé (simulation)',
  });
  return NextResponse.json({ outcome: r.outcome, redirect: orderReturnPath(order) });
}
