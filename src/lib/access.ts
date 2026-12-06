import 'server-only';
import { store } from './store';
import { generateAccessCode, HttpError, normalizeCode } from './security';
import type { Order, Product } from './types';
import { isAdmin, type PublicUser } from './auth';

/* Accès sécurisés : droits (entitlements) + codes uniques de déblocage. */

export async function grantEntitlement(userId: string, productId: string, orderId: string | null, source: 'purchase' | 'code' | 'admin') {
  const existing = await store().findOne('entitlements', { user_id: userId, product_id: productId });
  if (existing) return existing;
  try {
    return await store().insert('entitlements', { user_id: userId, product_id: productId, order_id: orderId, source });
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return store().findOne('entitlements', { user_id: userId, product_id: productId });
    throw e;
  }
}

export async function revokeEntitlement(userId: string, productId: string) {
  return store().remove('entitlements', { user_id: userId, product_id: productId });
}

export async function hasAccess(user: PublicUser | null, productId: string) {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return Boolean(await store().findOne('entitlements', { user_id: user.id, product_id: productId }));
}

/** Génère un code unique par produit numérique d'une commande payée (idempotent). */
export async function issueCodesForOrder(order: Order) {
  const { rows: items } = await store().list('order_items', { eq: { order_id: order.id } });
  const out: { code: string; product_id: string; title: string }[] = [];
  for (const it of items) {
    if (it.type === 'service') continue;
    const existing = await store().findOne('access_codes', { order_id: order.id, product_id: it.product_id });
    if (existing) { out.push({ code: existing.code, product_id: it.product_id, title: it.title }); continue; }
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const row = await store().insert('access_codes', {
          // Cadeau : le code est adressé au destinataire et reste actif jusqu'à ce qu'il le saisisse.
          code: generateAccessCode(), order_id: order.id, product_id: it.product_id, email: order.gift_email ?? order.email,
          user_id: order.gift_email ? null : order.user_id, status: !order.gift_email && order.user_id ? 'redeemed' : 'active',
          redeemed_at: !order.gift_email && order.user_id ? new Date().toISOString() : null, note: order.gift_email ? `Cadeau de ${order.name}` : null,
        });
        out.push({ code: row.code, product_id: it.product_id, title: it.title });
        break;
      } catch (e) { if ((e as { code?: string }).code !== '23505' || attempt === 4) throw e; }
    }
  }
  return out;
}

export async function createManualCode(productId: string, email: string, note: string | null) {
  return store().insert('access_codes', {
    code: generateAccessCode(), order_id: null, product_id: productId, email: email.toLowerCase(), user_id: null, status: 'active', redeemed_at: null, note,
  });
}

/** Déblocage : un code actif est consommé une seule fois et crée le droit d'accès. */
export async function redeemCode(user: PublicUser, raw: string): Promise<{ product: Product; already: boolean }> {
  const code = normalizeCode(raw);
  if (!/^OPL-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) throw new HttpError(422, 'Format de code invalide. Exemple : OPL-AB12-CD34.');
  const row = await store().findOne('access_codes', { code });
  if (!row) throw new HttpError(404, 'Ce code n’existe pas. Vérifiez la saisie.');
  if (row.status === 'revoked') throw new HttpError(410, 'Ce code a été désactivé. Contactez le support.');
  const product = await store().get('products', row.product_id);
  if (!product) throw new HttpError(404, 'Le produit associé n’est plus disponible.');
  if (row.status === 'redeemed') {
    if (row.user_id === user.id) { await grantEntitlement(user.id, product.id, row.order_id, 'code'); return { product, already: true }; }
    throw new HttpError(409, 'Ce code a déjà été utilisé par un autre compte.');
  }
  // Transition atomique active → redeemed (un seul gagnant en cas de double soumission)
  const claimed = await store().update('access_codes', { eq: { id: row.id, status: 'active' } },
    { status: 'redeemed', user_id: user.id, redeemed_at: new Date().toISOString() });
  if (!claimed.length) throw new HttpError(409, 'Ce code vient d’être utilisé.');
  await grantEntitlement(user.id, product.id, row.order_id, 'code');
  await store().insert('notifications', { user_id: user.id, title: 'Produit débloqué', body: `« ${product.title} » a été ajouté à votre bibliothèque.`, link: '/compte/bibliotheque', read: false });
  return { product, already: false };
}

export async function getLibrary(userId: string) {
  const [{ rows: ents }, { rows: prog }] = await Promise.all([
    store().list('entitlements', { eq: { user_id: userId }, order: { column: 'created_at', ascending: false } }),
    store().list('progress', { eq: { user_id: userId } }),
  ]);
  const ids = ents.map((e) => e.product_id);
  const { rows: products } = ids.length ? await store().list('products', { in: { id: ids } }) : { rows: [] as Product[] };
  return ents.map((e) => ({
    entitlement: e, product: products.find((p) => p.id === e.product_id)!,
    progress: prog.find((x) => x.product_id === e.product_id) ?? null,
  })).filter((x) => x.product);
}

export async function saveProgress(userId: string, productId: string, position: number, percent: number) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  const updated = await store().update('progress', { eq: { user_id: userId, product_id: productId } }, { position, percent: p, updated_at: new Date().toISOString() });
  if (!updated.length) {
    try { await store().insert('progress', { user_id: userId, product_id: productId, position, percent: p }); }
    catch (e) { if ((e as { code?: string }).code !== '23505') throw e; }
  }
}
