import 'server-only';
import crypto from 'node:crypto';
import { store } from './store';
import { getSettings, siteUrl } from './settings';
import { sellerWallet } from './marketplace';
import type { Boost, BoostPackage, Order, Product, Seller } from './types';

/* Boost : un vendeur paie pour mettre son produit « À la une » pendant N jours.
   Paiement depuis le portefeuille vendeur (instantané) ou par Mobile Money (commande de type « boost »).
   L'argent du boost revient entièrement à la plateforme. */

export const DEFAULT_BOOST_PACKAGES: BoostPackage[] = [{ days: 3, price: 1500 }, { days: 7, price: 3000 }, { days: 30, price: 10000 }];

export async function boostConfig() {
  const m = (await getSettings()).marketplace;
  const packages = (m?.boost_packages?.length ? m.boost_packages : DEFAULT_BOOST_PACKAGES)
    .map((p) => ({ days: Math.round(Number(p.days)), price: Math.round(Number(p.price)) }))
    .filter((p) => p.days > 0 && p.days <= 90 && p.price >= 0)
    .sort((a, b) => a.days - b.days);
  return { enabled: m?.boost_enabled !== false, packages };
}

/** Texte « 3:1500, 7:3000 » ⇄ forfaits — utilisé dans le formulaire admin. */
export function parseBoostPackages(text: string): BoostPackage[] {
  return text.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const [d, p] = x.split(/[:=x×]/).map((v) => Number(v.replace(/[^\d]/g, '')));
    return { days: d, price: p };
  }).filter((p) => Number.isFinite(p.days) && Number.isFinite(p.price) && p.days > 0 && p.days <= 90 && p.price >= 0).slice(0, 6);
}

export const isBoosted = (p: Pick<Product, 'boosted_until'>, now = Date.now()) => Boolean(p.boosted_until && new Date(p.boosted_until).getTime() > now);

/** Produits actuellement boostés (publiés), les plus récemment boostés d'abord. */
export async function sponsoredProducts(limit = 8) {
  const now = new Date().toISOString();
  const { rows } = await store().list('products', { eq: { status: 'published' }, gte: { boosted_until: now }, order: { column: 'boosted_until', ascending: false }, limit: limit * 2 });
  // Rotation légère : l'ordre change d'heure en heure pour que chaque vendeur ait sa chance
  const hour = Math.floor(Date.now() / 3_600_000);
  return rows.map((p, i) => ({ p, k: (i * 7919 + hour * 104729) % 1000 })).sort((a, b) => a.k - b.k).map((x) => x.p).slice(0, limit);
}

function assertBoostable(p: Product | null, seller: Seller): asserts p is Product {
  if (!p || p.seller_id !== seller.id) throw new Error('Produit introuvable.');
  if (p.status !== 'published') throw new Error('Publiez d’abord le produit : seul un produit en ligne peut être boosté.');
}

/** Valeur spéciale de « productId » : le vendeur booste sa page Facebook liée. */
export const FACEBOOK_TARGET = 'facebook';
export const isFacebookBoosted = (s: Pick<Seller, 'facebook_boosted_until' | 'facebook_page_url'>, now = Date.now()) =>
  Boolean(s.facebook_page_url && s.facebook_boosted_until && new Date(s.facebook_boosted_until).getTime() > now);

/** Cible d'un boost : produit publié du vendeur, ou sa page Facebook liée. */
async function resolveTarget(seller: Seller, productId: string): Promise<{ target: 'product' | 'facebook'; product: Product | null; label: string }> {
  if (productId === FACEBOOK_TARGET) {
    const fresh = await store().get('sellers', seller.id);
    if (!fresh?.facebook_page_url) throw new Error('Liez d’abord votre page Facebook (menu « Page Facebook »).');
    return { target: 'facebook', product: null, label: `Page Facebook — ${fresh.facebook_page_name || fresh.shop_name}` };
  }
  const p = await store().get('products', productId);
  assertBoostable(p, seller);
  return { target: 'product', product: p, label: p.title };
}

/** Pages Facebook de vendeurs certifiés actuellement mises en avant (rotation horaire). */
export async function sponsoredFacebookPages(limit = 3) {
  const now = new Date().toISOString();
  const { rows } = await store().list('sellers', { eq: { status: 'approved' }, gte: { facebook_boosted_until: now }, order: { column: 'facebook_boosted_until', ascending: false }, limit: limit * 3 });
  const hour = Math.floor(Date.now() / 3_600_000);
  return rows.filter((s) => s.facebook_page_url).map((s, i) => ({ s, k: (i * 7919 + hour * 104729) % 1000 })).sort((a, b) => a.k - b.k).map((x) => x.s).slice(0, limit);
}

async function pickPackage(days: number) {
  const cfg = await boostConfig();
  if (!cfg.enabled) throw new Error('Le boost est momentanément indisponible.');
  const pkg = cfg.packages.find((x) => x.days === days);
  if (!pkg) throw new Error('Forfait de boost inconnu.');
  return pkg;
}

/** Démarre (ou prolonge) la période de mise en avant d'un boost payé. Idempotent. */
export async function activateBoost(boostId: string, paidWith: Boost['paid_with']): Promise<Boost | null> {
  const s = store();
  const b = await s.get('boosts', boostId);
  if (!b) return null;
  if (b.status === 'active' || b.status === 'expired') return b;
  if (b.target === 'social') {
    const page = b.social_page_id ? await s.get('social_pages', b.social_page_id) : null;
    if (!page) return null;
    const live = page.boosted_until && new Date(page.boosted_until).getTime() > Date.now();
    const from = live ? new Date(page.boosted_until!) : new Date();
    const until = new Date(from.getTime() + b.days * 86_400_000).toISOString();
    const won = await s.update('boosts', { eq: { id: b.id, status: 'pending' } }, { status: 'active', paid_with: paidWith, starts_at: from.toISOString(), ends_at: until });
    if (!won.length) return s.get('boosts', b.id);
    await s.update('social_pages', { eq: { id: page.id } }, { boosted_until: until });
    if (page.network === 'facebook' && page.seller_id) await s.update('sellers', { eq: { id: page.seller_id } }, { facebook_boosted_until: until });
    return won[0];
  }
  if (b.target === 'facebook') {
    const seller = b.seller_id ? await s.get('sellers', b.seller_id) : null;
    if (!seller) return null;
    const live = seller.facebook_boosted_until && new Date(seller.facebook_boosted_until).getTime() > Date.now();
    const from = live ? new Date(seller.facebook_boosted_until!) : new Date();
    const until = new Date(from.getTime() + b.days * 86_400_000).toISOString();
    const won = await s.update('boosts', { eq: { id: b.id, status: 'pending' } }, { status: 'active', paid_with: paidWith, starts_at: from.toISOString(), ends_at: until });
    if (!won.length) return s.get('boosts', b.id);
    await s.update('sellers', { eq: { id: seller.id } }, { facebook_boosted_until: until });
    return won[0];
  }
  if (!b.product_id) return null;
  const p = await s.get('products', b.product_id);
  if (!p) return null;
  const start = isBoosted(p) ? new Date(p.boosted_until!) : new Date();
  const ends = new Date(start.getTime() + b.days * 86_400_000).toISOString();
  const claimed = await s.update('boosts', { eq: { id: b.id, status: 'pending' } }, {
    status: 'active', paid_with: paidWith, starts_at: start.toISOString(), ends_at: ends, views_at_start: p.views ?? 0, sales_at_start: p.sales_count,
  });
  if (!claimed.length) return s.get('boosts', b.id);
  await s.update('products', { eq: { id: p.id } }, { boosted_until: ends });
  return claimed[0];
}

/** Paiement depuis le solde disponible du vendeur. */
export async function boostWithWallet(seller: Seller, productId: string, days: number) {
  const pkg = await pickPackage(days);
  const t = await resolveTarget(seller, productId);
  const wallet = await sellerWallet(seller.id);
  if (wallet.available < pkg.price) throw new Error(`Solde disponible insuffisant (${Math.floor(wallet.available)} FCFA). Payez par Mobile Money ou attendez vos prochaines ventes.`);
  const b = await store().insert('boosts', { target: t.target, product_id: t.product?.id ?? null, seller_id: seller.id, days: pkg.days, price: pkg.price, status: 'pending', paid_with: null, order_id: null, starts_at: null, ends_at: null, views_at_start: 0, sales_at_start: 0 });
  if (pkg.price > 0) await store().insert('seller_ledger', { seller_id: seller.id, kind: 'adjustment', amount: -pkg.price, order_id: null, order_item_id: null, withdrawal_id: null, available_at: new Date().toISOString(), note: `Boost ${pkg.days} jours — ${t.label}`.slice(0, 200) });
  return activateBoost(b.id, 'wallet');
}

/** Paiement par Mobile Money : crée une commande « boost » que le circuit de paiement habituel règle. */
export async function createBoostOrder(seller: Seller, user: { id: string; email: string }, productId: string, days: number): Promise<Order> {
  const pkg = await pickPackage(days);
  const t = await resolveTarget(seller, productId);
  if (pkg.price <= 0) throw new Error('Ce forfait est offert : activez-le directement depuis votre solde.');
  const settings = await getSettings();
  const b = await store().insert('boosts', { target: t.target, product_id: t.product?.id ?? null, seller_id: seller.id, days: pkg.days, price: pkg.price, status: 'pending', paid_with: null, order_id: null, starts_at: null, ends_at: null, views_at_start: 0, sales_at_start: 0 });
  const { count } = await store().list('orders', { limit: 1 });
  let number = `OPL-B${1001 + count}`;
  for (let i = 1; await store().findOne('orders', { number }); i++) number = `OPL-B${1001 + count + i}`;
  const order = await store().insert('orders', {
    number, user_id: user.id, email: user.email, name: seller.legal_name || seller.shop_name, phone: seller.phone,
    status: 'pending_payment', payment_status: 'unpaid', subtotal: pkg.price, discount: 0, total: pkg.price, currency: settings.currency,
    coupon_code: null, affiliate_code: null, access_token: crypto.randomBytes(18).toString('base64url'), is_test: false, paid_at: null,
    gift_name: null, gift_email: null, gift_message: null, kind: 'boost', boost_id: b.id,
  });
  await store().update('boosts', { eq: { id: b.id } }, { order_id: order.id });
  return order;
}

/** Appelé par le circuit de paiement quand une commande « boost » est payée. */
export async function fulfillBoostOrder(order: Order) {
  if (!order.boost_id) return;
  const b = await activateBoost(order.boost_id, 'mobile_money');
  if (!b) return;
  const p = b.product_id ? await store().get('products', b.product_id) : null;
  if (b.target === 'social') {
    const page = b.social_page_id ? await store().get('social_pages', b.social_page_id) : null;
    const { networkInfo } = await import('./social');
    const what = page ? `${networkInfo(page.network)?.name ?? 'Votre page'} — ${page.display_name || page.handle}` : 'Votre page';
    const until = new Date(b.ends_at!).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    if (order.user_id) await store().insert('notifications', { user_id: order.user_id, title: 'Boost activé', body: `« ${what} » est mise en avant sur OPALIS jusqu’au ${until}.`, link: '/compte/reseaux', read: false });
    const { sendSimpleEmail } = await import('./emails');
    await sendSimpleEmail(order.email, 'Votre page est boostée', 'Votre page est mise en avant', `Paiement reçu (${order.number}). « ${what} » apparaît maintenant dans « Pages à découvrir » sur l’accueil d’OPALIS jusqu’au ${until}.`, 'seller_sale', { label: 'Voir mes réseaux', href: `${siteUrl()}/compte/reseaux` }).catch(() => {});
    return;
  }
  const what = b.target === 'facebook' ? 'Votre page Facebook' : p?.title ?? 'Votre produit';
  if (order.user_id) await store().insert('notifications', { user_id: order.user_id, title: 'Boost activé', body: `« ${what} » est à la une jusqu’au ${new Date(b.ends_at!).toLocaleDateString('fr-FR')}.`, link: '/vendeur/boosts', read: false });
  const { sendSimpleEmail } = await import('./emails');
  await sendSimpleEmail(order.email, 'Votre boost est actif', 'Votre produit est à la une', `Paiement reçu (${order.number}). « ${what} » apparaît maintenant dans la sélection « À la une » de l’accueil${b.target === 'facebook' ? '' : ' et en tête de la boutique'} jusqu’au ${new Date(b.ends_at!).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.`, 'seller_sale', { label: 'Suivre les résultats', href: `${siteUrl()}/vendeur/boosts` }).catch(() => {});
}

export const orderReturnPath = (o: Pick<Order, 'kind' | 'number' | 'access_token'>) =>
  o.kind === 'boost' && o.number.startsWith('OPL-R') ? `/compte/reseaux?commande=${encodeURIComponent(o.number)}` : o.kind === 'boost' ? `/vendeur/boosts?commande=${encodeURIComponent(o.number)}` : o.kind === 'pro' ? `/vendeur/pro?commande=${encodeURIComponent(o.number)}` : `/confirmation?commande=${encodeURIComponent(o.number)}&t=${encodeURIComponent(o.access_token)}`;

/** Boosts d'un vendeur avec leurs résultats (vues et ventes gagnées pendant la période). */
export async function sellerBoosts(sellerId: string) {
  const { rows } = await store().list('boosts', { eq: { seller_id: sellerId }, order: { column: 'created_at', ascending: false }, limit: 50 });
  const ids = [...new Set(rows.map((b) => b.product_id).filter(Boolean))] as string[];
  const { rows: prods } = ids.length ? await store().list('products', { in: { id: ids } }) : { rows: [] as Product[] };
  const now = Date.now();
  return rows.map((b) => {
    const p = prods.find((x) => x.id === b.product_id) ?? null;
    const live = b.status === 'active' && b.ends_at && new Date(b.ends_at).getTime() > now;
    return { ...b, status: (b.status === 'active' && !live ? 'expired' : b.status) as Boost['status'], product: p, viewsGained: p && b.status !== 'pending' ? Math.max(0, (p.views ?? 0) - b.views_at_start) : 0, salesGained: p && b.status !== 'pending' ? Math.max(0, p.sales_count - b.sales_at_start) : 0 };
  });
}
