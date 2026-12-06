import 'server-only';
import { store } from './store';
import { buildQuote } from './pricing';
import { activePromotions } from './catalog';
import { HttpError, isEmail, randomToken, safeEqual } from './security';
import type { Order } from './types';
import { getSettings } from './settings';

export async function quoteCart(items: { productId: string; quantity: number }[], couponCode: string | null) {
  const ids = [...new Set(items.map((i) => i.productId))].slice(0, 30);
  const [{ rows: products }, promos, coupon] = await Promise.all([
    ids.length ? store().list('products', { in: { id: ids } }) : Promise.resolve({ rows: [] }),
    activePromotions(),
    couponCode ? store().findOne('coupons', { code: couponCode.trim().toUpperCase() }) : Promise.resolve(null),
  ]);
  return buildQuote(items, products, promos, coupon, couponCode ? couponCode.trim().toUpperCase() : null);
}

async function nextOrderNumber() {
  const { count } = await store().list('orders', { limit: 1 });
  for (let i = 0; i < 20; i++) {
    const n = `OPL-${1001 + count + i}`;
    if (!(await store().findOne('orders', { number: n }))) return n;
  }
  return `OPL-${Date.now().toString(36).toUpperCase()}`;
}

export interface CheckoutInput {
  items: { productId: string; quantity: number }[]; couponCode: string | null; email: string; name: string; phone: string;
  acceptTerms: boolean; userId: string | null; affiliateCode: string | null;
  gift?: { name: string; email: string; message: string } | null;
}

export async function createOrder(input: CheckoutInput): Promise<Order> {
  const email = input.email.trim().toLowerCase();
  if (!isEmail(email)) throw new HttpError(422, 'Adresse e-mail invalide.');
  if (input.name.trim().length < 2) throw new HttpError(422, 'Indiquez votre nom complet.');
  if (!/^\+?[0-9\s().-]{8,20}$/.test(input.phone.trim())) throw new HttpError(422, 'Numéro Mobile Money invalide.');
  if (!input.acceptTerms) throw new HttpError(422, 'Vous devez accepter les conditions générales de vente.');
  const quote = await quoteCart(input.items, input.couponCode);
  if (!quote.lines.length) throw new HttpError(422, 'Votre panier est vide ou contient des produits indisponibles.');
  if (input.couponCode && quote.coupon && !quote.coupon.ok) throw new HttpError(422, quote.coupon.message);
  let gift: { name: string; email: string; message: string } | null = null;
  if (input.gift) {
    const gEmail = input.gift.email.trim().toLowerCase();
    if (!isEmail(gEmail)) throw new HttpError(422, 'Adresse e-mail du destinataire invalide.');
    if (gEmail === email) throw new HttpError(422, 'Pour un cadeau, indiquez l’adresse du destinataire, pas la vôtre.');
    if (input.gift.name.trim().length < 2) throw new HttpError(422, 'Indiquez le prénom du destinataire.');
    if (quote.lines.some((l) => l.product.type === 'service')) throw new HttpError(422, 'Les prestations ne peuvent pas être offertes : retirez-les du panier ou décochez l’option cadeau.');
    gift = { name: input.gift.name.trim().slice(0, 80), email: gEmail, message: input.gift.message.trim().slice(0, 500) };
  }
  const settings = await getSettings();
  let affiliate: string | null = null;
  if (input.affiliateCode) {
    const a = await store().findOne('affiliates', { code: input.affiliateCode.toUpperCase(), active: true });
    if (a) affiliate = a.code;
  }
  const order = await store().insert('orders', {
    number: await nextOrderNumber(), user_id: input.userId, email, name: input.name.trim(), phone: input.phone.trim(),
    status: 'pending_payment', payment_status: 'unpaid', subtotal: quote.subtotal, discount: quote.discount, total: quote.total,
    currency: settings.currency, coupon_code: quote.coupon?.ok ? quote.coupon.code : null, affiliate_code: affiliate,
    access_token: randomToken(24), is_test: false, paid_at: null,
    gift_name: gift?.name ?? null, gift_email: gift?.email ?? null, gift_message: gift?.message || null,
  });
  for (const l of quote.lines) {
    await store().insert('order_items', { order_id: order.id, product_id: l.product.id, title: l.product.title, type: l.product.type, unit_price: l.unitPrice, quantity: l.quantity });
  }
  return order;
}

/** Accès invité à une commande : numéro + jeton secret (jamais l'identifiant seul). */
export async function getOrderForViewer(number: string, token: string | null, userId: string | null, admin = false) {
  const order = await store().findOne('orders', { number });
  if (!order) return null;
  const allowed = admin || (userId && order.user_id === userId) || (token && safeEqual(order.access_token, token));
  if (!allowed) return null;
  const { rows: items } = await store().list('order_items', { eq: { order_id: order.id } });
  const { rows: codes } = await store().list('access_codes', { eq: { order_id: order.id } });
  return { order, items, codes: order.status === 'paid' ? codes : [] };
}
