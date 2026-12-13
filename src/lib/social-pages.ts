import 'server-only';
import crypto from 'node:crypto';
import { store } from './store';
import { getSettings } from './settings';
import { sellerWallet } from './marketplace';
import { boostConfig } from './boosts';
import { NETWORKS, isNetworkKey, networkInfo, normalizeSocialUrl } from './social';
import type { Order, SocialPage } from './types';

/* Pages sociales des utilisateurs et leur boost sur OPALIS.
   Le boost est une mise en avant sur OPALIS (accueil, page « Pages à découvrir », boutique du vendeur),
   payée depuis le solde vendeur ou par Mobile Money via le circuit de paiement vérifié (SaaSPay). */

type Who = { id: string; email: string; name: string; phone?: string | null };

export const isPageBoosted = (p: Pick<SocialPage, 'boosted_until'>, now = Date.now()) => Boolean(p.boosted_until && new Date(p.boosted_until).getTime() > now);

export async function listMyPages(userId: string) {
  const { rows } = await store().list('social_pages', { eq: { user_id: userId }, limit: 20 });
  const order = NETWORKS.map((n) => n.key as string);
  return rows.sort((a, b) => order.indexOf(a.network) - order.indexOf(b.network));
}

/** Pages publiques d'un vendeur (affichées sur sa boutique et son site). */
export async function sellerPages(sellerId: string, userId?: string | null) {
  const { rows } = userId
    ? await store().list('social_pages', { eq: { user_id: userId }, limit: 20 })
    : await store().list('social_pages', { eq: { seller_id: sellerId }, limit: 20 });
  const order = NETWORKS.map((n) => n.key as string);
  return rows.sort((a, b) => order.indexOf(a.network) - order.indexOf(b.network));
}

export async function saveSocialPage(user: Who, network: string, rawUrl: string, displayName: string) {
  if (!isNetworkKey(network)) throw new Error('Réseau inconnu.');
  const info = networkInfo(network)!;
  const norm = normalizeSocialUrl(network, rawUrl);
  if (!norm) throw new Error(`Ce lien ne correspond pas à un ${info.what.toLowerCase()}. Exemple : ${info.placeholder}`);
  const s = store();
  const seller = await s.findOne('sellers', { user_id: user.id });
  const sellerId = seller?.status === 'approved' ? seller.id : null;
  const name = displayName.trim().slice(0, 80) || null;
  const now = new Date().toISOString();
  const existing = await s.findOne('social_pages', { user_id: user.id, network });
  const page = existing
    ? (await s.update('social_pages', { eq: { id: existing.id } }, { url: norm.url, handle: norm.handle, display_name: name, seller_id: sellerId, updated_at: now }))[0]
    : await s.insert('social_pages', { user_id: user.id, seller_id: sellerId, network, url: norm.url, handle: norm.handle, display_name: name, boosted_until: null });
  // La boutique continue d'afficher le fil Facebook officiel
  if (network === 'facebook' && sellerId) await s.update('sellers', { eq: { id: sellerId } }, { facebook_page_url: norm.url, facebook_page_name: name });
  return page;
}

export async function removeSocialPage(user: Who, pageId: string) {
  const s = store();
  const page = await s.get('social_pages', pageId);
  if (!page || page.user_id !== user.id) throw new Error('Page introuvable.');
  await s.remove('social_pages', { id: page.id });
  if (page.network === 'facebook' && page.seller_id) await s.update('sellers', { eq: { id: page.seller_id } }, { facebook_page_url: null, facebook_page_name: null, facebook_boosted_until: null });
  return page;
}

/** Pages actuellement boostées, avec le nom de leur propriétaire (rotation horaire pour l'équité). */
export async function sponsoredSocialPages(limit = 9) {
  const now = new Date().toISOString();
  const { rows } = await store().list('social_pages', { gte: { boosted_until: now }, order: { column: 'boosted_until', ascending: false }, limit: limit * 3 });
  const hour = Math.floor(Date.now() / 3_600_000);
  const picked = rows.map((p, i) => ({ p, k: (i * 7919 + hour * 104729) % 1000 })).sort((a, b) => a.k - b.k).map((x) => x.p).slice(0, limit);
  return Promise.all(picked.map(async (p) => {
    const seller = p.seller_id ? await store().get('sellers', p.seller_id) : null;
    const owner = seller ? null : await store().get('users', p.user_id);
    return {
      ...p,
      ownerName: p.display_name || seller?.shop_name || owner?.name || p.handle,
      shopSlug: seller?.status === 'approved' ? seller.slug : null,
    };
  }));
}

async function pickPackage(days: number) {
  const cfg = await boostConfig();
  if (!cfg.enabled) throw new Error('Le boost est momentanément indisponible.');
  const pkg = cfg.packages.find((x) => x.days === Math.round(days));
  if (!pkg) throw new Error('Forfait de boost inconnu.');
  return pkg;
}

async function ownPage(user: Who, pageId: string) {
  const page = await store().get('social_pages', pageId);
  if (!page || page.user_id !== user.id) throw new Error('Page introuvable : ajoutez d’abord le lien de votre page.');
  return page;
}

const label = (p: SocialPage) => `${networkInfo(p.network)?.name ?? 'Réseau'} — ${p.display_name || p.handle}`;

function newBoost(page: SocialPage, user: Who, days: number, price: number) {
  return store().insert('boosts', {
    target: 'social', social_page_id: page.id, user_id: user.id, product_id: null, seller_id: page.seller_id,
    days, price, status: 'pending', paid_with: null, order_id: null, starts_at: null, ends_at: null, views_at_start: 0, sales_at_start: 0,
  });
}

/** Paiement depuis le solde disponible (réservé aux vendeurs certifiés, qui ont un portefeuille de ventes). */
export async function boostPageWithWallet(user: Who, pageId: string, days: number) {
  const pkg = await pickPackage(days);
  const page = await ownPage(user, pageId);
  const seller = await store().findOne('sellers', { user_id: user.id });
  if (!seller || seller.status !== 'approved') throw new Error('Le paiement par solde est réservé aux vendeurs. Payez par Mobile Money.');
  const wallet = await sellerWallet(seller.id);
  if (wallet.available < pkg.price) throw new Error(`Solde disponible insuffisant (${Math.floor(wallet.available)} FCFA). Payez par Mobile Money.`);
  const b = await newBoost(page, user, pkg.days, pkg.price);
  if (pkg.price > 0) await store().insert('seller_ledger', { seller_id: seller.id, kind: 'adjustment', amount: -pkg.price, order_id: null, order_item_id: null, withdrawal_id: null, available_at: new Date().toISOString(), note: `Boost ${pkg.days} jours — ${label(page)}`.slice(0, 200) });
  const { activateBoost } = await import('./boosts');
  return activateBoost(b.id, 'wallet');
}

/** Forfait offert (prix 0) : activation directe, sans paiement. */
export async function boostPageFree(user: Who, pageId: string, days: number) {
  const pkg = await pickPackage(days);
  if (pkg.price > 0) throw new Error('Ce forfait est payant.');
  const page = await ownPage(user, pageId);
  const b = await newBoost(page, user, pkg.days, 0);
  const { activateBoost } = await import('./boosts');
  return activateBoost(b.id, 'admin');
}

/** Paiement Mobile Money : commande « boost » réglée par le circuit de paiement vérifié. */
export async function createPageBoostOrder(user: Who, pageId: string, days: number): Promise<Order> {
  const pkg = await pickPackage(days);
  if (pkg.price <= 0) throw new Error('Ce forfait est offert : activez-le directement.');
  const page = await ownPage(user, pageId);
  const settings = await getSettings();
  const b = await newBoost(page, user, pkg.days, pkg.price);
  const { count } = await store().list('orders', { limit: 1 });
  // Préfixe « R » (réseaux) : le retour de paiement ramène à « Mes réseaux sociaux »
  let number = `OPL-R${1001 + count}`;
  for (let i = 1; await store().findOne('orders', { number }); i++) number = `OPL-R${1001 + count + i}`;
  const order = await store().insert('orders', {
    number, user_id: user.id, email: user.email, name: user.name, phone: user.phone ?? '',
    status: 'pending_payment', payment_status: 'unpaid', subtotal: pkg.price, discount: 0, total: pkg.price, currency: settings.currency,
    coupon_code: null, affiliate_code: null, access_token: crypto.randomBytes(18).toString('base64url'), is_test: false, paid_at: null,
    gift_name: null, gift_email: null, gift_message: null, kind: 'boost', boost_id: b.id,
  });
  await store().update('boosts', { eq: { id: b.id } }, { order_id: order.id });
  return order;
}
