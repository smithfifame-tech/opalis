import 'server-only';
import crypto from 'node:crypto';
import { redirect } from 'next/navigation';
import { store } from './store';
import { getSettings, siteUrl } from './settings';
import { getCurrentUser } from './auth';
import { HttpError } from './security';
import { slugify } from './format';
import type { Order, Seller, Withdrawal } from './types';

/* ==========================================================================
   Place de marché OPALIS
   - Un client demande à devenir vendeur ; l'administrateur certifie (ou refuse) la demande.
   - Chaque vente d'un produit vendeur crédite son portefeuille du montant net (prix payé − commission plateforme).
   - Les gains deviennent retirables après un délai de sécurité (remboursements, litiges).
   - Les retraits partent vers le Mobile Money du vendeur via SaaSPay (ou sont payés à la main par l'administrateur).
   ========================================================================== */

export async function marketplaceConfig() {
  const m = (await getSettings()).marketplace!;
  return { enabled: m.enabled !== false, commission: Math.min(50, Math.max(0, Number(m.commission_percent) || 0)), holdDays: Math.max(0, Number(m.hold_days) || 0), minWithdrawal: Math.max(3000, Number(m.min_withdrawal) || 3000) };
}

export const getSellerByUser = (userId: string) => store().findOne('sellers', { user_id: userId });
export const getSellerBySlug = (slug: string) => store().findOne('sellers', { slug });

/** Espace vendeur : utilisateur connecté et vendeur certifié (sinon redirection). */
export async function requireSeller(opts: { approved?: boolean } = { approved: true }) {
  const user = await getCurrentUser();
  if (!user) redirect('/connexion?next=/vendeur');
  const seller = await getSellerByUser(user.id);
  if (!seller) redirect('/devenir-vendeur');
  if (opts.approved !== false && seller.status !== 'approved') redirect('/devenir-vendeur');
  return { user, seller };
}

/** Le produit appartient-il à ce vendeur ? */
export async function sellerOwnsProduct(sellerId: string, productId: string) {
  const p = await store().get('products', productId);
  return Boolean(p && p.seller_id === sellerId);
}

export async function uniqueShopSlug(name: string, excludeId?: string) {
  const base = slugify(name).slice(0, 48) || 'boutique';
  for (let i = 0; i < 50; i++) {
    const slug = i ? `${base}-${i + 1}` : base;
    const hit = await store().findOne('sellers', { slug });
    if (!hit || hit.id === excludeId) return slug;
  }
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}

/* ── Portefeuille ── */
export async function sellerWallet(sellerId: string) {
  const { rows } = await store().list('seller_ledger', { eq: { seller_id: sellerId }, order: { column: 'created_at', ascending: false } });
  const now = Date.now();
  let balance = 0, pending = 0, earned = 0, nextRelease: string | null = null;
  for (const e of rows) {
    balance += e.amount;
    if (e.kind === 'sale') earned += e.amount;
    if (e.amount > 0 && new Date(e.available_at).getTime() > now) {
      pending += e.amount;
      if (!nextRelease || e.available_at < nextRelease) nextRelease = e.available_at;
    }
  }
  const available = Math.max(0, Math.round((balance - pending) * 100) / 100);
  return { balance: Math.round(balance * 100) / 100, available, pending: Math.round(pending * 100) / 100, earned, nextRelease, entries: rows };
}

/* ── Ventes : crédit du vendeur au moment où le paiement est confirmé ── */
export async function creditSellerSales(order: Order) {
  const { commission: platformPct, holdDays } = await marketplaceConfig();
  const { rows: items } = await store().list('order_items', { eq: { order_id: order.id } });
  const ratio = order.subtotal > 0 ? order.total / order.subtotal : 1; // les remises se répartissent au prorata
  const availableAt = new Date(Date.now() + holdDays * 86_400_000).toISOString();
  const credited: { sellerId: string; title: string; net: number }[] = [];
  const amb = await import('./ambassadors');
  const ambassador = await amb.ambassadorForOrder(order);
  const ambCfg = ambassador ? await amb.ambassadorConfig() : null;
  let ambTotal = 0;
  for (const it of items) {
    const p = await store().get('products', it.product_id);
    const seller = p?.seller_id ? await store().get('sellers', p.seller_id) : null;
    const gross = Math.round(it.unit_price * it.quantity * ratio);
    const pct = seller ? seller.commission_percent ?? platformPct : 0;
    const commission = Math.round((gross * pct) / 100);
    // Part de l'ambassadeur qui a apporté la vente (prise sur la part du vendeur, ou payée par OPALIS pour ses propres produits)
    const ambCut = ambassador && ambCfg ? amb.ambassadorCut(ambassador, seller, gross, commission, ambCfg.defaultPercent) : 0;
    if (ambassador && ambCut > 0 && await amb.creditCommission(ambassador, order, it, ambCut, availableAt)) ambTotal += ambCut;
    if (!seller) continue;
    const net = Math.max(0, gross - commission - ambCut);
    await store().update('order_items', { eq: { id: it.id } }, { seller_id: seller.id, commission, seller_amount: net });
    if (await store().findOne('seller_ledger', { order_item_id: it.id, kind: 'sale' })) continue; // déjà crédité
    try {
      await store().insert('seller_ledger', { seller_id: seller.id, kind: 'sale', amount: net, order_id: order.id, order_item_id: it.id, withdrawal_id: null, available_at: availableAt, note: `Vente ${order.number} — ${it.title}${ambCut ? ` (dont ${ambCut} FCFA reversés à l’ambassadeur)` : ''}`.slice(0, 200) });
      credited.push({ sellerId: seller.id, title: it.title, net });
    } catch (e) { if ((e as { code?: string }).code !== '23505') throw e; /* déjà crédité */ }
  }
  if (ambassador && ambTotal > 0) await amb.afterCommissions(ambassador, order, ambTotal).catch((e) => console.error('[ambassadeur]', e));
  // Notifications vendeurs
  for (const c of credited) {
    const s = await store().get('sellers', c.sellerId);
    if (!s) continue;
    await store().insert('notifications', { user_id: s.user_id, title: 'Nouvelle vente', body: `« ${c.title} » vendu : +${Math.round(c.net).toLocaleString('fr-FR')} FCFA dans votre portefeuille.`, link: '/vendeur/portefeuille', read: false });
    const u = await store().get('users', s.user_id);
    if (u) await (await import('./emails')).sendSimpleEmail(u.email, `Nouvelle vente — ${c.title}`, 'Nouvelle vente', `Bonjour ${s.shop_name},\n\nVous venez de vendre « ${c.title} ». ${Math.round(c.net).toLocaleString('fr-FR')} FCFA ont été ajoutés à votre portefeuille (commission plateforme déduite).\n\nSuivez vos ventes : ${siteUrl()}/vendeur`, 'seller_sale').catch(() => {});
  }
}

/** Remboursement d'une commande : les gains correspondants sont retirés du portefeuille (vendeurs et ambassadeur). */
export async function debitSellerRefund(order: Order) {
  await (await import('./ambassadors')).reverseCommissions(order).catch((e) => console.error('[ambassadeur] annulation', e));
  const { rows } = await store().list('seller_ledger', { eq: { order_id: order.id, kind: 'sale' } });
  for (const e of rows) {
    if (await store().findOne('seller_ledger', { order_item_id: e.order_item_id, kind: 'refund' })) continue; // déjà débité
    try {
      await store().insert('seller_ledger', { seller_id: e.seller_id, kind: 'refund', amount: -e.amount, order_id: order.id, order_item_id: e.order_item_id, withdrawal_id: null, available_at: new Date().toISOString(), note: `Remboursement ${order.number}` });
    } catch (err) { if ((err as { code?: string }).code !== '23505') throw err; }
  }
}

/* ── Retraits ── */
export async function requestWithdrawal(seller: Seller, amount: number) {
  const cfg = await marketplaceConfig();
  if (seller.status !== 'approved') throw new HttpError(403, 'Votre boutique n’est pas active.');
  amount = Math.floor(amount);
  const w = await sellerWallet(seller.id);
  if (w.available < 3000) throw new HttpError(422, 'Vous devez disposer d’au moins 3 000 FCFA de solde disponible pour effectuer un retrait.');
  if (!Number.isFinite(amount) || amount < cfg.minWithdrawal) throw new HttpError(422, `Montant minimum : ${cfg.minWithdrawal.toLocaleString('fr-FR')} FCFA.`);
  const open = await store().list('withdrawals', { eq: { seller_id: seller.id }, in: { status: ['requested', 'processing'] }, limit: 1 });
  if (open.rows.length) throw new HttpError(409, 'Une demande de retrait est déjà en cours de traitement.');
  if (amount > w.available) throw new HttpError(422, `Solde disponible insuffisant (${Math.floor(w.available).toLocaleString('fr-FR')} FCFA).`);
  let wd: Withdrawal;
  try {
    wd = await store().insert('withdrawals', { seller_id: seller.id, amount, phone: seller.phone, network: seller.network, status: 'requested', idempotency_key: crypto.randomUUID(), provider_payout_id: null, reference: null, note: null, processed_at: null });
  } catch (e) { if ((e as { code?: string }).code === '23505') throw new HttpError(409, 'Une demande de retrait est déjà en cours de traitement.'); throw e; }
  await store().insert('seller_ledger', { seller_id: seller.id, kind: 'withdrawal', amount: -amount, order_id: null, order_item_id: null, withdrawal_id: wd.id, available_at: new Date().toISOString(), note: `Retrait vers ${seller.phone}` });
  const { sendAdminWithdrawalNotification } = await import('./emails');
  await sendAdminWithdrawalNotification(seller, amount).catch(() => {});
  return wd;
}

async function reverseWithdrawal(wd: Withdrawal, why: string) {
  if (wd.seller_id) await store().insert('seller_ledger', { seller_id: wd.seller_id, kind: 'withdrawal_reversal', amount: wd.amount, order_id: null, order_item_id: null, withdrawal_id: wd.id, available_at: new Date().toISOString(), note: why });
  else if (wd.user_id) await store().insert('user_ledger', { user_id: wd.user_id, kind: 'withdrawal_reversal', amount: wd.amount, order_id: null, order_item_id: null, withdrawal_id: wd.id, available_at: new Date().toISOString(), note: why });
}

/** Prévient le bénéficiaire d'un retrait (vendeur ou ambassadeur). */
async function notifyOwner(wd: Withdrawal, title: string, body: string) {
  if (wd.seller_id) return notifySeller(wd.seller_id, title, body);
  if (!wd.user_id) return;
  await store().insert('notifications', { user_id: wd.user_id, title, body, link: '/compte/ambassadeur', read: false });
  const u = await store().get('users', wd.user_id);
  if (u) await (await import('./emails')).sendSimpleEmail(u.email, title, title, `Bonjour ${u.name},\n\n${body}\n\n${siteUrl()}/compte/ambassadeur`, 'seller_withdrawal').catch(() => {});
}

async function notifySeller(sellerId: string, title: string, body: string) {
  const s = await store().get('sellers', sellerId); if (!s) return;
  await store().insert('notifications', { user_id: s.user_id, title, body, link: '/vendeur/portefeuille', read: false });
  const u = await store().get('users', s.user_id);
  if (u) await (await import('./emails')).sendSimpleEmail(u.email, title, title, `Bonjour ${s.shop_name},\n\n${body}\n\n${siteUrl()}/vendeur/portefeuille`, 'seller_withdrawal').catch(() => {});
}

/** Paiement d'un retrait via l'API SaaSPay. */
export async function payWithdrawalViaSaspay(id: string) {
  const wd = await store().get('withdrawals', id);
  if (!wd) throw new HttpError(404, 'Retrait introuvable.');
  if (wd.status !== 'requested') throw new HttpError(409, 'Ce retrait n’est plus en attente.');
  if (wd.held_reason) throw new HttpError(423, `Retrait retenu par la sécurité : ${wd.held_reason} Vérifiez puis libérez-le depuis la page Sécurité.`);
  const claimed = await store().update('withdrawals', { eq: { id, status: 'requested' } }, { status: 'processing' });
  if (!claimed.length) throw new HttpError(409, 'Ce retrait est déjà en cours de traitement.');
  const seller = wd.seller_id ? await store().get('sellers', wd.seller_id) : null;
  const user = seller ? await store().get('users', seller.user_id) : wd.user_id ? await store().get('users', wd.user_id) : null;
  if (!user || (wd.seller_id && !seller)) { await store().update('withdrawals', { eq: { id } }, { status: 'requested' }); throw new HttpError(404, 'Bénéficiaire introuvable.'); }
  const { saspayPayout, saspayPayoutStatus, PayoutError } = await import('./payments');
  try {
    const r = await saspayPayout({ amount: wd.amount, phone: wd.phone, network: wd.network, country: seller?.country ?? wd.country ?? 'BJ', name: seller?.legal_name ?? user.name, email: user.email, idempotencyKey: wd.idempotency_key, description: `Retrait OPALIS — ${seller?.shop_name ?? user.name}`, reference: wd.id });
    await store().update('withdrawals', { eq: { id } }, { provider_payout_id: r.id });
    const st = await saspayPayoutStatus(r.id).catch(() => 'pending' as const);
    if (st === 'paid') await markWithdrawalPaid(id, `SaaSPay ${r.id}`);
    else if (st === 'failed') await failWithdrawal(id, 'Envoi refusé par l’opérateur Mobile Money.');
    return st;
  } catch (e) {
    // L'envoi n'a pas eu lieu : la demande redevient « en attente » pour un paiement manuel ou un nouvel essai.
    await store().update('withdrawals', { eq: { id } }, { status: 'requested', note: (e as Error).message.slice(0, 300) });
    if (e instanceof PayoutError) throw new HttpError(422, e.message);
    throw e;
  }
}

export async function refreshWithdrawal(id: string) {
  const wd = await store().get('withdrawals', id);
  if (!wd || wd.status !== 'processing' || !wd.provider_payout_id) return wd?.status ?? null;
  const { saspayPayoutStatus } = await import('./payments');
  const st = await saspayPayoutStatus(wd.provider_payout_id);
  if (st === 'paid') await markWithdrawalPaid(id, `SaaSPay ${wd.provider_payout_id}`);
  if (st === 'failed') await failWithdrawal(id, 'Envoi refusé par l’opérateur Mobile Money.');
  return st;
}

export async function markWithdrawalPaid(id: string, reference: string) {
  const current = await store().get('withdrawals', id);
  if (current?.held_reason && current.status === 'requested') throw new HttpError(423, `Retrait retenu par la sécurité : ${current.held_reason} Libérez-le d’abord depuis la page Sécurité.`);
  // Un retrait « échoué » a déjà été recrédité : il ne peut plus être marqué payé (le vendeur refait une demande).
  const done = await store().update('withdrawals', { eq: { id }, in: { status: ['requested', 'processing'] } }, { status: 'paid', reference: reference.slice(0, 120), processed_at: new Date().toISOString() });
  if (done.length) await notifyOwner(done[0], 'Retrait envoyé', `Votre retrait de ${Math.round(done[0].amount).toLocaleString('fr-FR')} FCFA a été envoyé sur votre Mobile Money ${done[0].phone}.`);
}

async function failWithdrawal(id: string, why: string) {
  const done = await store().update('withdrawals', { eq: { id, status: 'processing' } }, { status: 'failed', note: why, processed_at: new Date().toISOString() });
  if (done.length) { await reverseWithdrawal(done[0], why); await notifyOwner(done[0], 'Retrait non abouti', `Votre retrait de ${Math.round(done[0].amount).toLocaleString('fr-FR')} FCFA n’a pas pu être envoyé. Le montant est revenu dans votre portefeuille. Vérifiez votre numéro Mobile Money.`); }
}

export async function rejectWithdrawal(id: string, why: string) {
  const done = await store().update('withdrawals', { eq: { id, status: 'requested' } }, { status: 'rejected', note: why.slice(0, 300), processed_at: new Date().toISOString() });
  if (!done.length) throw new HttpError(409, 'Ce retrait ne peut plus être refusé.');
  await reverseWithdrawal(done[0], `Retrait refusé${why ? ` : ${why}` : ''}`);
  await notifyOwner(done[0], 'Retrait refusé', `Votre demande de retrait de ${Math.round(done[0].amount).toLocaleString('fr-FR')} FCFA a été refusée${why ? ` : ${why}` : ''}. Le montant est revenu dans votre portefeuille.`);
}
