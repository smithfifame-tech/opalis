import 'server-only';
import crypto from 'node:crypto';
import { store } from './store';
import { HttpError, safeEqual, sha256 } from './security';
import { getSettings, siteUrl } from './settings';
import { getStoredPayment } from './secrets';
import type { Order } from './types';

/* ==========================================================================
   Passerelle SaaSPay — https://docs.saspay.me (vérifié le 05/12/2026)
   - Auth : Authorization: Bearer sk_… (clé PAYIN ou BOTH), côté serveur uniquement.
   - Session hébergée : POST /checkout-sessions/ → { id, checkout_url }.
   - Statut de session : GET /checkout-sessions/{id}/status/ (PAID + transaction SUCCESS).
   - Vérification : GET /payments/{id}/verify/ → PENDING | SUCCESS | FAILED | CANCELLED.
   - Webhook : X-Webhook-Signature = HMAC-SHA256 hex de `${X-Webhook-Timestamp}.${corps brut}`, tolérance 5 min.
   RÈGLE : un retour navigateur ou un webhook ne valide JAMAIS seul un paiement ;
   la transaction est toujours relue via l'API authentifiée (statut, montant, devise, référence).
   ========================================================================== */

export type PaymentMode = 'saspay' | 'test' | 'none';
type ProviderStatus = 'succeeded' | 'failed' | 'pending';

export interface SaspayConfig { env: 'live' | 'sandbox'; baseUrl: string; secretKey: string; webhookSecret: string; source: 'env' | 'admin' | 'none' }

/** Configuration SaaSPay : variables d'environnement prioritaires, sinon clés saisies dans l'administration (chiffrées). */
export async function saspayConfig(): Promise<SaspayConfig> {
  const fromEnv = Boolean(process.env.SASPAY_SECRET_KEY);
  const stored = fromEnv ? null : await getStoredPayment();
  const env = ((fromEnv ? process.env.SASPAY_ENVIRONMENT : stored?.environment) === 'live' ? 'live' : 'sandbox') as 'live' | 'sandbox';
  const secretKey = fromEnv ? process.env.SASPAY_SECRET_KEY || '' : stored?.secretKey || '';
  return {
    env,
    baseUrl: (process.env.SASPAY_API_BASE_URL || (env === 'live' ? 'https://api.saspay.me/api/v1' : 'https://sandbox-api.saspay.me/api/v1')).replace(/\/$/, ''),
    secretKey,
    webhookSecret: fromEnv ? process.env.SASPAY_WEBHOOK_SECRET || '' : stored?.webhookSecret || '',
    source: fromEnv ? 'env' : secretKey ? 'admin' : 'none',
  };
}
export function saspayKeyMatchesEnv(c: SaspayConfig) {
  if (!c.secretKey) return false;
  if (process.env.SASPAY_API_BASE_URL) return true;
  return c.env === 'live' ? c.secretKey.startsWith('sk_live_') : c.secretKey.startsWith('sk_test_');
}
export const isSaspayReady = (c: SaspayConfig) => Boolean(c.secretKey && c.webhookSecret && saspayKeyMatchesEnv(c));
export const saspayConfigured = async () => isSaspayReady(await saspayConfig());

export async function getPaymentMode(): Promise<PaymentMode> {
  if (await saspayConfigured()) return 'saspay';
  // Site en ligne : jamais de paiement simulé. Sans SaaSPay configuré, le paiement est simplement fermé.
  if (process.env.VERCEL_ENV === 'production' || process.env.PAYMENT_TEST_MODE === 'off') return 'none';
  return (await getSettings()).payments_test_mode ? 'test' : 'none';
}

export async function saspayCall<T>(method: 'GET' | 'POST', path: string, body?: unknown, cfg?: SaspayConfig): Promise<T> {
  const c = cfg ?? await saspayConfig();
  if (!saspayKeyMatchesEnv(c)) throw new Error('Clé SaaSPay absente ou ne correspondant pas à l’environnement choisi (sk_test_ pour le test, sk_live_ pour la production).');
  const res = await fetch(`${c.baseUrl}${path}`, {
    method, cache: 'no-store', signal: AbortSignal.timeout(20_000),
    headers: { Authorization: `Bearer ${c.secretKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    const err = (json.error && typeof json.error === 'object' ? json.error : json) as Record<string, unknown>;
    throw new Error(`SaaSPay ${res.status}: ${typeof err.message === 'string' ? err.message : JSON.stringify(err).slice(0, 200)}`.slice(0, 300));
  }
  return (json.success === true && json.data && typeof json.data === 'object' ? json.data : json) as T;
}

export const toDecimalString = (amount: number) => (Math.round(amount * 100) / 100).toFixed(2);

const DIAL: Record<string, string> = { '229': 'BJ', '228': 'TG', '227': 'NE', '226': 'BF', '234': 'NG', '225': 'CI', '221': 'SN', '223': 'ML', '237': 'CM', '233': 'GH', '224': 'GN' };
export function normalizePhone(phone: string): string {
  let p = phone.replace(/[\s().-]/g, '');
  if (p.startsWith('00')) p = `+${p.slice(2)}`;
  if (/^01\d{8}$/.test(p)) p = `+229${p}`;
  if (/^\d{8}$/.test(p)) p = `+22901${p}`;
  const m = /^\+229(\d+)$/.exec(p);
  if (m && m[1].length === 8) return `+22901${m[1]}`;
  return p;
}
export const countryFromPhone = (phone: string) => DIAL[/^\+(\d{3})/.exec(phone)?.[1] ?? ''] || 'BJ';

const REF_RE = /OPL:(TX[A-Z0-9]{6,40})/;
export const extractTxRef = (text: unknown) => (typeof text === 'string' ? REF_RE.exec(text)?.[1] : undefined);

export function verifySignature(secret: string, rawBody: string, signature: string | null, timestamp: string | null, nowSec = Date.now() / 1000): boolean {
  if (!secret || !signature || !timestamp || !/^\d{1,16}$/.test(timestamp.trim())) return false;
  const ts = timestamp.trim();
  const expected = crypto.createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
  const candidates = signature.split(',').map((v) => v.trim().replace(/^(sha256|v1|s)=/i, '').toLowerCase()).filter(Boolean);
  if (!candidates.some((c) => safeEqual(c, expected))) return false;
  const seconds = ts.length >= 13 ? Math.floor(Number(ts) / 1000) : Number(ts);
  return Math.abs(nowSec - seconds) <= 300;
}

export async function saspaySessionStatus(sessionId: string): Promise<{ status: ProviderStatus; raw: unknown }> {
  const s = await saspayCall<{ status?: string; transaction_status?: string | null }>('GET', `/checkout-sessions/${encodeURIComponent(sessionId)}/status/`);
  if (s.status === 'PAID' && s.transaction_status === 'SUCCESS') return { status: 'succeeded', raw: s };
  if (s.status === 'EXPIRED' || s.status === 'CANCELLED') return { status: 'failed', raw: s };
  return { status: 'pending', raw: s };
}

export async function saspayVerifyPayment(paymentId: string) {
  const t = await saspayCall<{ id: string; status?: string; currency?: string; description?: string; requested_amount?: string; amount?: string; metadata?: { tx?: string } | null }>(
    'GET', `/payments/${encodeURIComponent(paymentId)}/verify/`);
  const rawAmount = t.requested_amount ?? t.amount;
  const amount = typeof rawAmount === 'string' && /^\d+(\.\d+)?$/.test(rawAmount) ? Number(rawAmount) : null;
  return {
    status: (t.status === 'SUCCESS' ? 'succeeded' : t.status === 'FAILED' || t.status === 'CANCELLED' ? 'failed' : 'pending') as ProviderStatus,
    currency: t.currency, amount, txRef: extractTxRef(t.description) ?? (typeof t.metadata?.tx === 'string' ? t.metadata.tx : undefined), raw: t,
  };
}

/* ── Passerelle de TEST (mode démo) : webhooks signés avec un secret dérivé, traités comme les vrais ── */
export const testWebhookSecret = () => crypto.createHmac('sha256', process.env.AUTH_SECRET || 'opalis-demo').update('opalis-test-gateway').digest('hex');
export function signTestEvent(body: string) {
  const ts = String(Math.floor(Date.now() / 1000));
  return { ts, signature: crypto.createHmac('sha256', testWebhookSecret()).update(`${ts}.${body}`).digest('hex') };
}

const newTxId = () => `TX${crypto.randomBytes(9).toString('hex').toUpperCase()}`;

/* ── Cycle de vie ── */

export async function initPayment(order: Order): Promise<{ redirectUrl: string; mode: PaymentMode }> {
  const mode = await getPaymentMode();
  if (mode === 'none') throw new HttpError(503, 'Le paiement en ligne n’est pas encore activé. Contactez le support.');
  if (order.payment_status === 'paid') throw new HttpError(409, 'Cette commande est déjà payée.');
  if (!['pending_payment', 'failed'].includes(order.status)) throw new HttpError(409, 'Cette commande ne peut plus être payée.');

  // Anti-double paiement : réutilise une session ouverte récente au même montant
  const { rows: open } = await store().list('payment_transactions', { eq: { order_id: order.id, provider: mode }, in: { status: ['created', 'pending'] }, order: { column: 'created_at', ascending: false }, limit: 1 });
  const recent = open[0];
  if (recent?.checkout_url && recent.amount === order.total && Date.now() - new Date(recent.created_at).getTime() < 30 * 60_000) return { redirectUrl: recent.checkout_url, mode };

  const publicId = newTxId();
  const tx = await store().insert('payment_transactions', { public_id: publicId, order_id: order.id, provider: mode, provider_tx_id: null, checkout_url: null, status: 'created', amount: order.total, currency: order.currency, failure_reason: null, raw: null });
  try {
    let providerTxId: string; let checkoutUrl: string;
    if (mode === 'saspay') {
      const phone = normalizePhone(order.phone);
      const ref = ` · Réf. OPL:${publicId}`;
      const session = await saspayCall<{ id: string; checkout_url: string }>('POST', '/checkout-sessions/', {
        amount: toDecimalString(order.total), currency: order.currency, country: countryFromPhone(phone),
        description: `${order.kind === 'boost' ? 'Boost vendeur' : order.kind === 'pro' ? 'Abonnement Pro vendeur' : 'Commande'} ${order.number} — OPALIS${ref}`.slice(0, 250),
        customer_email: order.email, customer_name: order.name.slice(0, 120), customer_phone: phone,
        return_url: `${siteUrl()}${(await import('./boosts')).orderReturnPath(order)}`,
        metadata: { tx: publicId, order_number: order.number, source: 'opalis' },
        expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      });
      if (!session?.id || !/^https:\/\//i.test(session.checkout_url ?? '')) throw new Error('Réponse SaaSPay incomplète.');
      providerTxId = String(session.id); checkoutUrl = session.checkout_url;
    } else {
      providerTxId = `test_${publicId}`;
      checkoutUrl = `/paiement/test/${publicId}?t=${encodeURIComponent(order.access_token)}`;
    }
    await store().update('payment_transactions', { eq: { id: tx.id } }, { provider_tx_id: providerTxId, checkout_url: checkoutUrl, status: 'pending' });
    await store().update('orders', { eq: { id: order.id }, neq: { payment_status: 'paid' } }, { payment_status: 'pending', status: 'pending_payment', is_test: mode === 'test' });
    return { redirectUrl: checkoutUrl, mode };
  } catch (e) {
    const reason = (e as Error).message.slice(0, 300);
    await store().update('payment_transactions', { eq: { id: tx.id } }, { status: 'failed', failure_reason: reason });
    if (e instanceof HttpError) throw e;
    console.error('[payment] création impossible', reason);
    throw new HttpError(502, 'La passerelle de paiement est momentanément indisponible. Réessayez dans un instant.');
  }
}

export interface SettleResult { orderId: string; outcome: 'paid' | 'already_paid' | 'failed' | 'pending' | 'mismatch' }

/** Applique un résultat VÉRIFIÉ. Idempotent grâce à des transitions conditionnelles atomiques. */
export async function settleTransaction(publicId: string, v: { status: ProviderStatus; amount?: number | null; currency?: string | null; raw?: unknown; reason?: string }): Promise<SettleResult> {
  const s = store();
  const tx = await s.findOne('payment_transactions', { public_id: publicId });
  if (!tx) throw new HttpError(404, 'Transaction inconnue.');
  const order = await s.get('orders', tx.order_id);
  if (!order) throw new HttpError(404, 'Commande introuvable.');
  if (tx.status === 'succeeded') return { orderId: order.id, outcome: 'already_paid' };

  if (v.status === 'pending') {
    await s.update('payment_transactions', { eq: { id: tx.id } }, { status: 'pending', raw: v.raw ?? tx.raw });
    return { orderId: order.id, outcome: 'pending' };
  }
  if (v.status === 'failed') {
    await s.update('payment_transactions', { eq: { id: tx.id }, in: { status: ['created', 'pending'] } }, { status: 'failed', failure_reason: v.reason || 'Paiement refusé ou annulé', raw: v.raw ?? tx.raw });
    const changed = await s.update('orders', { eq: { id: order.id }, neq: { payment_status: 'paid' } }, { status: 'failed', payment_status: 'failed' });
    if (changed.length) {
      const { sendPaymentFailedEmail } = await import('./emails');
      await sendPaymentFailedEmail(changed[0]).catch(() => {});
    }
    return { orderId: order.id, outcome: 'failed' };
  }

  // Succès : contrôle montant + devise avant toute livraison
  const amountOk = v.amount === undefined || v.amount === null || Math.round(v.amount) === Math.round(order.total);
  const currencyOk = !v.currency || v.currency.toUpperCase() === order.currency.toUpperCase();
  if (!amountOk || !currencyOk || tx.amount !== order.total) {
    await s.update('payment_transactions', { eq: { id: tx.id } }, { status: 'failed', failure_reason: 'Montant ou devise non conforme — vérification manuelle requise', raw: v.raw ?? tx.raw });
    return { orderId: order.id, outcome: 'mismatch' };
  }
  const claimedTx = await s.update('payment_transactions', { eq: { id: tx.id }, in: { status: ['created', 'pending', 'failed'] } }, { status: 'succeeded', raw: v.raw ?? tx.raw });
  if (!claimedTx.length) return { orderId: order.id, outcome: 'already_paid' };
  const paid = await s.update('orders', { eq: { id: order.id }, neq: { payment_status: 'paid' } }, { status: 'paid', payment_status: 'paid', paid_at: new Date().toISOString() });
  if (!paid.length) {
    await s.update('payment_transactions', { eq: { id: tx.id } }, { status: 'cancelled', failure_reason: 'Doublon : commande déjà payée — à rembourser' });
    return { orderId: order.id, outcome: 'already_paid' };
  }
  await fulfillOrder(paid[0]);
  return { orderId: order.id, outcome: 'paid' };
}

/** Livraison : codes uniques, droits d'accès, compteurs, affiliation, notifications, e-mails. */
async function fulfillOrder(order: Order) {
  const s = store();
  if (order.kind === 'boost') { await (await import('./boosts')).fulfillBoostOrder(order); return; }
  if (order.kind === 'pro') { await (await import('./pro')).fulfillProOrder(order); return; }
  const { issueCodesForOrder, grantEntitlement } = await import('./access');
  let userId = order.user_id;
  if (!userId) {
    const u = await s.findOne('users', { email: order.email });
    if (u && u.password_hash !== '!') { userId = u.id; await s.update('orders', { eq: { id: order.id } }, { user_id: u.id }); }
  }
  const codes = await issueCodesForOrder({ ...order, user_id: userId });
  const { rows: items } = await s.list('order_items', { eq: { order_id: order.id } });
  for (const it of items) {
    if (userId && it.type !== 'service' && !order.gift_email) await grantEntitlement(userId, it.product_id, order.id, 'purchase');
    const p = await s.get('products', it.product_id);
    if (p) await s.update('products', { eq: { id: p.id } }, { sales_count: p.sales_count + it.quantity });
    if (it.type === 'service') {
      await s.insert('service_requests', { service_id: it.product_id, name: order.name, email: order.email, phone: order.phone, message: `Prestation commandée et payée — commande ${order.number}.`, budget: null, status: 'new' });
    }
  }
  await (await import('./marketplace')).creditSellerSales(order).catch((e) => console.error('[marketplace] crédit vendeur', e));
  if (order.coupon_code) {
    const c = await s.findOne('coupons', { code: order.coupon_code });
    if (c) await s.update('coupons', { eq: { id: c.id } }, { uses: c.uses + 1 });
  }
  if (order.affiliate_code) {
    const a = await s.findOne('affiliates', { code: order.affiliate_code });
    // Les ambassadeurs (liés à un compte) sont crédités par creditSellerSales ; ici, seulement les anciens affiliés gérés à la main
    if (a && !a.user_id) await s.update('affiliates', { eq: { id: a.id } }, { conversions: a.conversions + 1, earnings: a.earnings + Math.round((order.total * a.commission_percent) / 100) });
  }
  if (userId) await s.insert('notifications', order.gift_email
    ? { user_id: userId, title: 'Cadeau envoyé', body: `Votre cadeau (commande ${order.number}) a été envoyé à ${order.gift_name}.`, link: '/compte/commandes', read: false }
    : { user_id: userId, title: 'Paiement confirmé', body: `Votre commande ${order.number} est confirmée. Vos produits sont disponibles.`, link: '/compte/bibliotheque', read: false });
  const { sendOrderPaidEmail, sendAdminOrderNotification, sendGiftEmail } = await import('./emails');
  if (order.gift_email) await sendGiftEmail(order, codes).catch((e) => console.error('[email]', e));
  await sendOrderPaidEmail(order, codes).catch((e) => console.error('[email]', e));
  await sendAdminOrderNotification(order).catch(() => {});
}

/** Page de retour : interroge la passerelle pour les transactions ouvertes (sans attendre le webhook). */
export async function refreshOrderPayment(order: Order): Promise<SettleResult | null> {
  if (order.payment_status === 'paid') return { orderId: order.id, outcome: 'already_paid' };
  const { rows } = await store().list('payment_transactions', { eq: { order_id: order.id, provider: 'saspay' }, in: { status: ['created', 'pending'] }, order: { column: 'created_at', ascending: false }, limit: 3 });
  let last: SettleResult | null = null;
  for (const t of rows) {
    if (!t.provider_tx_id) continue;
    try {
      const st = await saspaySessionStatus(t.provider_tx_id);
      if (st.status === 'pending') continue;
      last = await settleTransaction(t.public_id, { status: st.status, raw: st.raw, reason: st.status === 'failed' ? 'Session expirée ou annulée' : undefined });
      if (last.outcome === 'paid' || last.outcome === 'already_paid') break;
    } catch (e) { console.error('[payment] vérification impossible', (e as Error).message); }
  }
  return last;
}

export async function recordWebhookEvent(provider: string, eventId: string, payload: unknown): Promise<boolean> {
  try { await store().insert('webhook_events', { provider, event_id: eventId || sha256(JSON.stringify(payload)), payload, processed_at: null }); return true; }
  catch (e) { if ((e as { code?: string }).code === '23505') return false; throw e; }
}

/* ── Contrôle de la configuration (page Administration → Paiements) ── */
export interface SaspaySetupCheck {
  keyOk: boolean; keyError?: string;
  webhook: { found: boolean; active: boolean; envOk: boolean; events: string[] } | null;
}
type Paged<T> = { results?: T[] };
export async function checkSaspaySetup(cfg: SaspayConfig): Promise<SaspaySetupCheck> {
  if (!cfg.secretKey) return { keyOk: false, keyError: 'Aucune clé enregistrée.', webhook: null };
  if (!saspayKeyMatchesEnv(cfg)) return { keyOk: false, keyError: cfg.env === 'live' ? 'En production, la clé doit commencer par sk_live_.' : 'En test, la clé doit commencer par sk_test_.', webhook: null };
  try {
    const hooks = await saspayCall<Paged<{ id: string; url: string; environment?: string; is_active?: boolean }>>('GET', '/merchant-webhooks/?page_size=100', undefined, cfg);
    const target = `${siteUrl()}/api/webhooks/saspay`.replace(/\/$/, '');
    const hook = (hooks.results ?? []).find((h) => h.url.replace(/\/$/, '') === target);
    if (!hook) return { keyOk: true, webhook: { found: false, active: false, envOk: false, events: [] } };
    const subs = await saspayCall<Paged<{ webhook: string; event_type: string }>>('GET', '/merchant-webhook-subscriptions/?page_size=100', undefined, cfg).catch(() => ({ results: [] }));
    return {
      keyOk: true,
      webhook: {
        found: true, active: hook.is_active !== false,
        envOk: !hook.environment || hook.environment.toLowerCase() === (cfg.env === 'live' ? 'live' : 'sandbox'),
        events: (subs.results ?? []).filter((s) => s.webhook === hook.id).map((s) => s.event_type),
      },
    };
  } catch (e) {
    const msg = (e as Error).message;
    return { keyOk: !/SaaSPay 40[13]/.test(msg), keyError: /SaaSPay 40[13]/.test(msg) ? 'Clé refusée par SaaSPay (invalide, révoquée ou d’un autre environnement).' : `SaaSPay injoignable : ${msg}`, webhook: null };
  }
}

/* ── Retraits vendeurs (payouts SaaSPay) ──
   POST /payouts/initialize/ (clé PAYOUT ou BOTH + IP du serveur autorisée chez SaaSPay), GET /payouts/{id}/verify/.
   L'en-tête Idempotency-Key empêche un double envoi si la requête est rejouée. */
export const FALLBACK_NETWORKS = [
  { code: 'mtn_bj', name: 'MTN Mobile Money' }, { code: 'moov_bj', name: 'Moov Money' }, { code: 'celtiis_bj', name: 'Celtiis Cash' },
];
export async function saspayNetworks(): Promise<{ code: string; name: string }[]> {
  try {
    const cfg = await saspayConfig();
    if (!saspayKeyMatchesEnv(cfg)) return FALLBACK_NETWORKS;
    const r = await saspayCall<{ results?: { code: string; name: string; is_active?: boolean }[] }>('GET', '/networks/?page_size=100', undefined, cfg);
    const list = (r.results ?? []).filter((n) => n.is_active !== false && /_bj$/i.test(n.code)).map((n) => ({ code: n.code, name: n.name }));
    return list.length ? list : FALLBACK_NETWORKS;
  } catch { return FALLBACK_NETWORKS; }
}

export class PayoutError extends Error { constructor(message: string, public code: string) { super(message); } }

export async function saspayPayout(p: { amount: number; phone: string; network: string; country: string; name: string; email: string; idempotencyKey: string; description: string; reference: string }) {
  const cfg = await saspayConfig();
  if (!saspayKeyMatchesEnv(cfg)) throw new PayoutError('SaaSPay n’est pas configuré.', 'not_configured');
  const phone = normalizePhone(p.phone);
  const [first, ...rest] = p.name.trim().split(/\s+/);
  const res = await fetch(`${cfg.baseUrl}/payouts/initialize/`, {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(25_000),
    headers: { Authorization: `Bearer ${cfg.secretKey}`, 'Content-Type': 'application/json', Accept: 'application/json', 'Idempotency-Key': p.idempotencyKey },
    body: JSON.stringify({
      amount: toDecimalString(p.amount), currency: 'XOF', country: p.country || 'BJ', method: p.network,
      customer: { email: p.email, first_name: first || 'Vendeur', last_name: rest.join(' ') || first || 'OPALIS', phone },
      recipient: { msisdn: phone.replace(/^\+\d{3}/, '') }, description: p.description.slice(0, 140), metadata: { reference: p.reference },
    }),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const data = (json.data && typeof json.data === 'object' ? json.data : json) as Record<string, unknown>;
  if (!res.ok) {
    const err = (json.error && typeof json.error === 'object' ? json.error : json) as Record<string, unknown>;
    const code = String(err.code ?? json.code ?? res.status);
    const msg = code === 'ip_not_whitelisted' ? 'SaaSPay refuse l’envoi automatique : l’adresse IP du serveur n’est pas autorisée. Payez ce retrait depuis votre tableau de bord SaaSPay puis marquez-le comme payé.'
      : code === 'payout_not_enabled' ? 'Les retraits ne sont pas activés sur votre compte SaaSPay (ou la clé n’a pas le droit PAYOUT).'
      : `SaaSPay ${res.status} : ${typeof err.message === 'string' ? err.message : typeof err.detail === 'string' ? err.detail : code}`;
    throw new PayoutError(msg, code);
  }
  const id = String(data.id ?? json.id ?? '');
  if (!id) throw new PayoutError('Réponse SaaSPay inattendue (identifiant manquant).', 'bad_response');
  return { id };
}

export async function saspayPayoutStatus(id: string): Promise<'paid' | 'failed' | 'pending'> {
  const d = await saspayCall<Record<string, unknown>>('GET', `/payouts/${encodeURIComponent(id)}/verify/`);
  const s = String(d.status ?? d.payment_status ?? '').toUpperCase();
  return s === 'SUCCESS' || s === 'SUCCEEDED' || s === 'PAID' ? 'paid' : s === 'FAILED' || s === 'CANCELLED' ? 'failed' : 'pending';
}
