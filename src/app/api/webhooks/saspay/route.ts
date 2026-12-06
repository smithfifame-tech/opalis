import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { isSaspayReady, recordWebhookEvent, saspayConfig, saspayVerifyPayment, settleTransaction, verifySignature } from '@/lib/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Webhook SaaSPay : https://VOTRE-DOMAINE/api/webhooks/saspay — événements transaction.success / transaction.failed.
 * 1. Signature HMAC contrôlée sur le corps BRUT. 2. La transaction est TOUJOURS relue via l'API authentifiée
 * (GET /payments/{id}/verify/) avant toute mise à jour : un faux message ne peut rien valider.
 */
export async function POST(req: Request) {
  const cfg = await saspayConfig();
  if (!isSaspayReady(cfg)) return NextResponse.json({ ok: false, error: 'not_configured' }, { status: 503 });
  const raw = await req.text();
  if (raw.length > 256 * 1024) return NextResponse.json({ ok: false }, { status: 413 });
  const signed = verifySignature(cfg.webhookSecret, raw, req.headers.get('x-webhook-signature'), req.headers.get('x-webhook-timestamp'));
  if (!signed) return NextResponse.json({ ok: false, error: 'bad_signature' }, { status: 401 });

  let event: { event?: string; data?: { id?: string; status?: string; type?: string } };
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const name = typeof event.event === 'string' ? event.event : 'unknown';
  const paymentId = typeof event.data?.id === 'string' && /^[0-9a-zA-Z-]{8,64}$/.test(event.data.id) ? event.data.id : undefined;
  const eventId = `${name}:${paymentId ?? 'none'}:${String(event.data?.status ?? '').slice(0, 20)}`;
  const fresh = await recordWebhookEvent('saspay', eventId, event).catch(() => true);

  if (!['transaction.success', 'transaction.failed'].includes(name) || !paymentId) return NextResponse.json({ ok: true, ignored: name });
  if (!fresh) return NextResponse.json({ ok: true, duplicate: true });
  try {
    const trx = await saspayVerifyPayment(paymentId);
    if (!trx.txRef) return NextResponse.json({ ok: true, ignored: 'foreign_transaction' });
    const tx = await store().findOne('payment_transactions', { public_id: trx.txRef, provider: 'saspay' });
    if (!tx) return NextResponse.json({ ok: true, ignored: 'unknown_transaction' });
    const r = await settleTransaction(tx.public_id, { status: trx.status, amount: trx.amount, currency: trx.currency ?? null, raw: trx.raw, reason: trx.status === 'failed' ? 'Paiement refusé par l’opérateur' : undefined });
    await store().update('webhook_events', { eq: { provider: 'saspay', event_id: eventId } }, { processed_at: new Date().toISOString() });
    return NextResponse.json({ ok: true, outcome: r.outcome });
  } catch (e) {
    console.error('[saspay-webhook]', (e as Error).message);
    // Autorise une nouvelle tentative de SaaSPay (jusqu'à 5)
    await store().remove('webhook_events', { provider: 'saspay', event_id: eventId }).catch(() => {});
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
