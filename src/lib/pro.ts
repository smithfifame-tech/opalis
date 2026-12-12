import 'server-only';
import crypto from 'node:crypto';
import { store } from './store';
import { getSettings, siteUrl } from './settings';
import { sellerWallet } from './marketplace';
import type { Order, Seller, SellerSubscription } from './types';

/* Offre Pro des vendeurs : assistant IA qui rédige les fiches, construit le site, répond aux clients.
   Prix mensuel réglable par l'administrateur (Paramètres de la place de marché), payé avec le solde ou en Mobile Money. */

export const DEFAULT_PRO_PRICE = 5000;
export const PRO_DAYS_PER_MONTH = 30;

export async function proConfig() {
  const m = (await getSettings()).marketplace;
  const price = Math.max(0, Math.round(Number(m?.pro_price ?? DEFAULT_PRO_PRICE)));
  return { price, plans: [1, 3, 12].map((months) => ({ months, price: Math.round(price * months * (months === 12 ? 0.8 : months === 3 ? 0.9 : 1)) })) };
}

export const isPro = (s: Pick<Seller, 'plan' | 'pro_until'> | null | undefined, now = Date.now()) =>
  Boolean(s && s.plan === 'pro' && s.pro_until && new Date(s.pro_until).getTime() > now);

/** Active (ou prolonge) un abonnement payé. Idempotent. */
export async function activateSubscription(subId: string, paidWith: SellerSubscription['paid_with']) {
  const s = store();
  const sub = await s.get('seller_subscriptions', subId);
  if (!sub) return null;
  if (sub.status !== 'pending') return sub;
  const seller = await s.get('sellers', sub.seller_id);
  if (!seller) return null;
  const from = isPro(seller) ? new Date(seller.pro_until!) : new Date();
  const until = new Date(from.getTime() + sub.months * PRO_DAYS_PER_MONTH * 86_400_000).toISOString();
  const won = await s.update('seller_subscriptions', { eq: { id: sub.id, status: 'pending' } }, { status: 'active', paid_with: paidWith, starts_at: from.toISOString(), ends_at: until });
  if (!won.length) return s.get('seller_subscriptions', sub.id);
  await s.update('sellers', { eq: { id: seller.id } }, { plan: 'pro', pro_until: until });
  await s.insert('notifications', { user_id: seller.user_id, title: 'Offre Pro activée', body: `Votre assistant IA est disponible jusqu’au ${new Date(until).toLocaleDateString('fr-FR')}.`, link: '/vendeur/pro', read: false }).catch(() => {});
  return won[0];
}

async function pickPlan(months: number) {
  const cfg = await proConfig();
  const plan = cfg.plans.find((p) => p.months === months);
  if (!plan) throw new Error('Durée d’abonnement inconnue.');
  return plan;
}

const newSub = (seller: Seller, months: number, price: number) => store().insert('seller_subscriptions', {
  seller_id: seller.id, plan: 'pro', months, price, status: 'pending', paid_with: null, order_id: null, starts_at: null, ends_at: null,
});

export async function subscribeWithWallet(seller: Seller, months: number) {
  const plan = await pickPlan(months);
  const wallet = await sellerWallet(seller.id);
  if (wallet.available < plan.price) throw new Error(`Solde disponible insuffisant (${Math.floor(wallet.available)} FCFA). Payez par Mobile Money.`);
  const sub = await newSub(seller, plan.months, plan.price);
  if (plan.price > 0) await store().insert('seller_ledger', { seller_id: seller.id, kind: 'adjustment', amount: -plan.price, order_id: null, order_item_id: null, withdrawal_id: null, available_at: new Date().toISOString(), note: `Offre Pro — ${plan.months} mois` });
  return activateSubscription(sub.id, 'wallet');
}

export async function createProOrder(seller: Seller, user: { id: string; email: string }, months: number): Promise<Order> {
  const plan = await pickPlan(months);
  if (plan.price <= 0) throw new Error('Cette offre est gratuite : activez-la depuis votre solde.');
  const settings = await getSettings();
  const sub = await newSub(seller, plan.months, plan.price);
  const { count } = await store().list('orders', { limit: 1 });
  let number = `OPL-P${1001 + count}`;
  for (let i = 1; await store().findOne('orders', { number }); i++) number = `OPL-P${1001 + count + i}`;
  const order = await store().insert('orders', {
    number, user_id: user.id, email: user.email, name: seller.legal_name || seller.shop_name, phone: seller.phone,
    status: 'pending_payment', payment_status: 'unpaid', subtotal: plan.price, discount: 0, total: plan.price, currency: settings.currency,
    coupon_code: null, affiliate_code: null, access_token: crypto.randomBytes(18).toString('base64url'), is_test: false, paid_at: null,
    gift_name: null, gift_email: null, gift_message: null, kind: 'pro', boost_id: null, subscription_id: sub.id,
  });
  await store().update('seller_subscriptions', { eq: { id: sub.id } }, { order_id: order.id });
  return order;
}

/** Appelé par le circuit de paiement quand une commande « pro » est payée. */
export async function fulfillProOrder(order: Order) {
  if (!order.subscription_id) return;
  const sub = await activateSubscription(order.subscription_id, 'mobile_money');
  if (!sub?.ends_at) return;
  const { sendSimpleEmail } = await import('./emails');
  await sendSimpleEmail(order.email, 'Votre offre Pro est active', 'Bienvenue dans l’offre Pro', `Paiement reçu (${order.number}). Votre assistant IA est disponible jusqu’au ${new Date(sub.ends_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`, 'seller_sale', { label: 'Ouvrir mon assistant', href: `${siteUrl()}/vendeur/pro` }).catch(() => {});
}

/** Offert par l'administrateur. */
export async function grantPro(sellerId: string, months: number) {
  const seller = await store().get('sellers', sellerId);
  if (!seller) throw new Error('Vendeur introuvable.');
  const sub = await newSub(seller, months, 0);
  return activateSubscription(sub.id, 'admin');
}
