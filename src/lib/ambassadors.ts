import 'server-only';
import crypto from 'node:crypto';
import { store } from './store';
import { getSettings, siteUrl } from './settings';
import { HttpError } from './security';
import type { Affiliate, Order, OrderItem, Seller, Withdrawal } from './types';

/* ==========================================================================
   Programme Ambassadeurs
   - Tout utilisateur peut devenir ambassadeur : il reçoit un code et partage ses liens (?ref=CODE).
   - Sur chaque vente qu'il apporte (lien mémorisé 30 jours), il touche un pourcentage :
       · produit d'un vendeur : le taux choisi par le vendeur (ou le taux par défaut du site), pris sur la part du vendeur ;
       · produit d'OPALIS : le taux par défaut, payé par la plateforme.
   - Pas de commission sur ses propres achats ni sur ses propres produits.
   - Les gains suivent le même délai de sécurité que les ventes des vendeurs, puis peuvent être retirés
     sur Mobile Money (minimum 3 000 FCFA). Un remboursement annule la commission correspondante.
   ========================================================================== */

/** Seuil de retrait imposé (FCFA), quel que soit le réglage saisi. */
export const MIN_WITHDRAWAL_FCFA = 3000;
export const MIN_WITHDRAWAL_MESSAGE = 'Vous devez disposer d’au moins 3 000 FCFA de solde disponible pour effectuer un retrait.';

export async function ambassadorConfig() {
  const m = (await getSettings()).marketplace;
  const pct = Number(m?.ambassador_percent);
  const holdDays = Math.max(0, Number(m?.hold_days) || 0);
  return { defaultPercent: Number.isFinite(pct) ? Math.min(50, Math.max(0, Math.round(pct))) : 10, holdDays };
}

export const getAmbassador = (userId: string) => store().findOne('affiliates', { user_id: userId });

/** Taux appliqué à un produit (vendeur ou plateforme). */
export function rateFor(seller: Pick<Seller, 'ambassador_percent'> | null, defaultPercent: number) {
  const v = seller?.ambassador_percent;
  return v === null || v === undefined ? defaultPercent : Math.min(50, Math.max(0, v));
}

function baseCode(name: string) {
  const ascii = name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return (ascii.slice(0, 8) || 'AMB');
}

export async function joinAmbassador(user: { id: string; name: string; email: string }) {
  const existing = await getAmbassador(user.id);
  if (existing) return existing;
  const cfg = await ambassadorConfig();
  for (let i = 0; i < 8; i++) {
    const code = `${baseCode(user.name)}${crypto.randomInt(100, 9999)}`;
    if (await store().findOne('affiliates', { code })) continue;
    try {
      return await store().insert('affiliates', { name: user.name, email: user.email, code, commission_percent: cfg.defaultPercent, clicks: 0, conversions: 0, earnings: 0, active: true, user_id: user.id });
    } catch (e) {
      if ((e as { code?: string }).code !== '23505') throw e;
      const again = await getAmbassador(user.id);
      if (again) return again;
    }
  }
  throw new Error('Impossible de créer votre code pour le moment. Réessayez.');
}

export const ambassadorLink = (code: string, path = '/') => `${siteUrl()}${path}${path.includes('?') ? '&' : '?'}ref=${encodeURIComponent(code)}`;

/** Ambassadeur éligible pour une commande (actif, lié à un compte, et pas l'acheteur lui-même). */
export async function ambassadorForOrder(order: Order): Promise<Affiliate | null> {
  if (!order.affiliate_code) return null;
  const a = await store().findOne('affiliates', { code: order.affiliate_code });
  if (!a || !a.active || !a.user_id) return null;
  if (a.user_id === order.user_id || a.email.toLowerCase() === order.email.toLowerCase()) return null;
  return a;
}

/** Part de l'ambassadeur sur une ligne de commande (0 si non éligible). */
export function ambassadorCut(a: Affiliate, seller: Seller | null, gross: number, platformCommission: number, defaultPercent: number) {
  if (seller && seller.user_id === a.user_id) return 0; // pas de commission sur ses propres produits
  const cut = Math.round((gross * rateFor(seller, defaultPercent)) / 100);
  return Math.max(0, seller ? Math.min(cut, gross - platformCommission) : cut);
}

/** Crédite la commission d'une ligne (idempotent : une seule commission par ligne de commande). */
export async function creditCommission(a: Affiliate, order: Order, it: OrderItem, amount: number, availableAt: string) {
  if (amount <= 0 || !a.user_id) return false;
  try {
    await store().insert('user_ledger', { user_id: a.user_id, kind: 'commission', amount, order_id: order.id, order_item_id: it.id, withdrawal_id: null, available_at: availableAt, note: `Commission ambassadeur — ${it.title} (${order.number})`.slice(0, 200) });
    return true;
  } catch (e) { if ((e as { code?: string }).code === '23505') return false; throw e; }
}

/** Après crédit : compteurs et notification de l'ambassadeur. */
export async function afterCommissions(a: Affiliate, order: Order, total: number) {
  if (total <= 0 || !a.user_id) return;
  const fresh = await store().get('affiliates', a.id);
  if (fresh) await store().update('affiliates', { eq: { id: a.id } }, { conversions: fresh.conversions + 1, earnings: fresh.earnings + total });
  await store().insert('notifications', { user_id: a.user_id, title: 'Nouvelle commission', body: `Une vente grâce à votre lien : +${Math.round(total).toLocaleString('fr-FR')} FCFA (commande ${order.number}).`, link: '/compte/ambassadeur', read: false });
  const u = await store().get('users', a.user_id);
  if (u) await (await import('./emails')).sendSimpleEmail(u.email, 'Nouvelle commission ambassadeur', 'Vous avez gagné une commission', `Bonjour ${u.name},\n\nUne vente vient d’être réalisée grâce à votre lien : ${Math.round(total).toLocaleString('fr-FR')} FCFA ont été ajoutés à votre portefeuille OPALIS.\n\nSuivez vos gains : ${siteUrl()}/compte/ambassadeur`, 'seller_sale').catch(() => {});
}

/** Remboursement : les commissions de la commande sont annulées. */
export async function reverseCommissions(order: Order) {
  const { rows } = await store().list('user_ledger', { eq: { order_id: order.id, kind: 'commission' } });
  for (const e of rows) {
    try {
      await store().insert('user_ledger', { user_id: e.user_id, kind: 'commission_reversal', amount: -e.amount, order_id: order.id, order_item_id: e.order_item_id, withdrawal_id: null, available_at: new Date().toISOString(), note: `Commande ${order.number} remboursée` });
    } catch (err) { if ((err as { code?: string }).code !== '23505') throw err; }
  }
}

/** Portefeuille d'un utilisateur : solde, disponible (après le délai de sécurité), en attente. */
export async function userWallet(userId: string) {
  const { rows } = await store().list('user_ledger', { eq: { user_id: userId }, order: { column: 'created_at', ascending: false }, limit: 1000 });
  const now = Date.now();
  let balance = 0, pending = 0, earned = 0;
  for (const e of rows) {
    const amt = Number(e.amount);
    balance += amt;
    if (e.kind === 'commission') earned += amt;
    if (e.kind === 'commission_reversal') earned += amt;
    if (amt > 0 && new Date(e.available_at).getTime() > now) pending += amt;
  }
  return { balance: Math.round(balance), available: Math.max(0, Math.round(balance - pending)), pending: Math.round(pending), earned: Math.round(earned), entries: rows };
}

/** Demande de retrait d'un utilisateur (gains d'ambassadeur) vers son Mobile Money. */
export async function requestUserWithdrawal(user: { id: string; name: string; email: string }, input: { amount: number; phone: string; network: string; country?: string }) {
  const amount = Math.floor(Number(input.amount));
  const w = await userWallet(user.id);
  if (w.available < MIN_WITHDRAWAL_FCFA) throw new HttpError(422, MIN_WITHDRAWAL_MESSAGE);
  if (!Number.isFinite(amount) || amount < MIN_WITHDRAWAL_FCFA) throw new HttpError(422, 'Le montant minimum d’un retrait est de 3 000 FCFA.');
  if (amount > w.available) throw new HttpError(422, `Solde disponible insuffisant (${w.available.toLocaleString('fr-FR')} FCFA).`);
  const { normalizePhone, FALLBACK_NETWORKS, saspayNetworks } = await import('./payments');
  const phone = normalizePhone(input.phone);
  if (!/^\+\d{10,15}$/.test(phone)) throw new HttpError(422, 'Numéro Mobile Money invalide. Exemple : +229 01 97 00 00 00.');
  const networks = await saspayNetworks().catch(() => FALLBACK_NETWORKS);
  if (!networks.some((n) => n.code === input.network)) throw new HttpError(422, 'Choisissez votre opérateur Mobile Money.');
  const open = await store().list('withdrawals', { eq: { user_id: user.id }, in: { status: ['requested', 'processing'] }, limit: 1 });
  if (open.rows.length) throw new HttpError(409, 'Une demande de retrait est déjà en cours de traitement.');
  let wd: Withdrawal;
  try {
    wd = await store().insert('withdrawals', { seller_id: null, user_id: user.id, country: input.country || 'BJ', amount, phone, network: input.network, status: 'requested', idempotency_key: crypto.randomUUID(), provider_payout_id: null, reference: null, note: null, processed_at: null });
  } catch (e) { if ((e as { code?: string }).code === '23505') throw new HttpError(409, 'Une demande de retrait est déjà en cours de traitement.'); throw e; }
  await store().insert('user_ledger', { user_id: user.id, kind: 'withdrawal', amount: -amount, order_id: null, order_item_id: null, withdrawal_id: wd.id, available_at: new Date().toISOString(), note: `Retrait vers ${phone}` });
  const { sendSimpleEmail } = await import('./emails');
  const to = process.env.ADMIN_NOTIFICATION_EMAIL || (await getSettings()).contact_email;
  if (to) await sendSimpleEmail(to, `Retrait ambassadeur à payer — ${amount.toLocaleString('fr-FR')} FCFA`, 'Nouvelle demande de retrait', `${user.name} (${user.email}) demande ${amount.toLocaleString('fr-FR')} FCFA sur ${phone}.\n\n${siteUrl()}/admin/retraits`, 'admin_monitor').catch(() => {});
  return wd;
}

/** Statistiques et liens de l'ambassadeur. */
export async function ambassadorDashboard(userId: string) {
  const a = await getAmbassador(userId);
  if (!a) return null;
  const [wallet, { rows: withdrawals }] = await Promise.all([
    userWallet(userId), store().list('withdrawals', { eq: { user_id: userId }, order: { column: 'created_at', ascending: false }, limit: 20 }),
  ]);
  return { a, wallet, withdrawals };
}
