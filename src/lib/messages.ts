import 'server-only';
import { store } from './store';
import { siteUrl } from './settings';
import { rateLimit } from './security';
import type { Conversation, ConversationMessage, Seller, User } from './types';

/* Messagerie clients ↔ vendeurs.
   Une conversation relie UN client et UNE boutique (éventuellement à propos d'un produit).
   Chaque côté a son compteur de messages non lus ; l'autre côté est prévenu (notification + e-mail au premier message non lu). */

export type Side = 'customer' | 'seller';
const MAX = 4000;

function cleanBody(raw: string) {
  const body = raw.replace(/\r\n/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim().slice(0, MAX);
  if (!body) throw new Error('Votre message est vide.');
  return body;
}

/** Côté de l'utilisateur dans la conversation (ou erreur s'il n'y participe pas). */
export async function sideOf(conv: Conversation, userId: string): Promise<{ side: Side; seller: Seller }> {
  const seller = await store().get('sellers', conv.seller_id);
  if (!seller) throw new Error('Boutique introuvable.');
  if (conv.customer_id === userId) return { side: 'customer', seller };
  if (seller.user_id === userId) return { side: 'seller', seller };
  throw new Error('Conversation introuvable.');
}

async function notifyOtherSide(conv: Conversation, from: Side, seller: Seller, body: string, wasUnread: number) {
  const toUserId = from === 'customer' ? seller.user_id : conv.customer_id;
  const link = from === 'customer' ? `/vendeur/messages/${conv.id}` : `/compte/messages/${conv.id}`;
  const sender = from === 'customer' ? (await store().get('users', conv.customer_id))?.name ?? 'Un client' : seller.shop_name;
  await store().insert('notifications', { user_id: toUserId, title: `Nouveau message de ${sender}`, body: body.slice(0, 140), link, read: false }).catch(() => {});
  // E-mail seulement au premier message non lu (pas de rafale d'e-mails pendant une discussion)
  if (wasUnread > 0) return;
  const to = await store().get('users', toUserId);
  if (!to?.email) return;
  const { sendSimpleEmail } = await import('./emails');
  await sendSimpleEmail(to.email, `Nouveau message — ${conv.subject || 'OPALIS'}`, `${sender} vous a écrit`, body.slice(0, 600),
    from === 'customer' ? 'seller_sale' : 'support_reply', { label: 'Répondre', href: `${siteUrl()}${link}` }).catch(() => {});
}

/** Le client écrit à une boutique. Réutilise la conversation existante sur le même sujet. */
export async function startConversation(customerId: string, sellerId: string, productId: string | null, rawBody: string) {
  if (!rateLimit(`msg:${customerId}`, 20, 60_000)) throw new Error('Trop de messages en peu de temps. Patientez une minute.');
  const body = cleanBody(rawBody);
  const seller = await store().get('sellers', sellerId);
  if (!seller || seller.status !== 'approved') throw new Error('Cette boutique n’accepte pas de messages pour le moment.');
  if (seller.user_id === customerId) throw new Error('Vous ne pouvez pas vous écrire à vous-même.');
  const product = productId ? await store().get('products', productId) : null;
  if (product && product.seller_id !== seller.id) throw new Error('Produit introuvable.');
  let conv = await store().findOne('conversations', { seller_id: seller.id, customer_id: customerId, product_id: product?.id ?? null });
  if (!conv) {
    conv = await store().insert('conversations', {
      seller_id: seller.id, customer_id: customerId, product_id: product?.id ?? null,
      subject: product ? product.title.slice(0, 120) : `Question pour ${seller.shop_name}`.slice(0, 120),
      last_message: '', last_sender: 'customer', last_message_at: new Date().toISOString(), customer_unread: 0, seller_unread: 0,
    });
  }
  await postMessage(conv, 'customer', customerId, body, seller);
  return conv;
}

async function postMessage(conv: Conversation, side: Side, userId: string, body: string, seller: Seller) {
  const now = new Date().toISOString();
  const msg = await store().insert('conversation_messages', { conversation_id: conv.id, sender: side, sender_user_id: userId, body });
  const wasUnread = side === 'customer' ? conv.seller_unread : conv.customer_unread;
  await store().update('conversations', { eq: { id: conv.id } }, {
    last_message: body.slice(0, 200), last_sender: side, last_message_at: now,
    ...(side === 'customer' ? { seller_unread: conv.seller_unread + 1 } : { customer_unread: conv.customer_unread + 1 }),
  });
  await notifyOtherSide(conv, side, seller, body, wasUnread);
  return msg;
}

/** Réponse dans une conversation existante (client ou vendeur). */
export async function replyToConversation(conversationId: string, userId: string, rawBody: string) {
  if (!rateLimit(`msg:${userId}`, 30, 60_000)) throw new Error('Trop de messages en peu de temps. Patientez une minute.');
  const conv = await store().get('conversations', conversationId);
  if (!conv) throw new Error('Conversation introuvable.');
  const { side, seller } = await sideOf(conv, userId);
  return postMessage(conv, side, userId, cleanBody(rawBody), seller);
}

/** Fil complet + marque les messages comme lus pour ce côté. */
export async function openConversation(conversationId: string, userId: string) {
  const conv = await store().get('conversations', conversationId);
  if (!conv) return null;
  let who: { side: Side; seller: Seller };
  try { who = await sideOf(conv, userId); } catch { return null; }
  const unread = who.side === 'customer' ? conv.customer_unread : conv.seller_unread;
  if (unread > 0) await store().update('conversations', { eq: { id: conv.id } }, who.side === 'customer' ? { customer_unread: 0 } : { seller_unread: 0 });
  const [{ rows: messages }, customer, product] = await Promise.all([
    store().list('conversation_messages', { eq: { conversation_id: conv.id }, order: { column: 'created_at', ascending: true }, limit: 500 }),
    store().get('users', conv.customer_id),
    conv.product_id ? store().get('products', conv.product_id) : Promise.resolve(null),
  ]);
  return { conv, side: who.side, seller: who.seller, customerName: customer?.name ?? 'Client', product, messages: messages as ConversationMessage[] };
}

/** Liste des conversations d'un côté, la plus récente d'abord. */
export async function listConversations(side: Side, ownerId: string) {
  const { rows } = await store().list('conversations', { eq: side === 'customer' ? { customer_id: ownerId } : { seller_id: ownerId }, order: { column: 'last_message_at', ascending: false }, limit: 100 });
  const sellerIds = [...new Set(rows.map((c) => c.seller_id))], userIds = [...new Set(rows.map((c) => c.customer_id))];
  const [{ rows: sellers }, { rows: users }] = await Promise.all([
    sellerIds.length ? store().list('sellers', { in: { id: sellerIds } }) : Promise.resolve({ rows: [] as Seller[], count: 0 }),
    side === 'seller' && userIds.length ? store().list('users', { in: { id: userIds } }) : Promise.resolve({ rows: [] as User[], count: 0 }),
  ]);
  return rows.map((c) => {
    const s = sellers.find((x) => x.id === c.seller_id);
    return { ...c, unread: side === 'customer' ? c.customer_unread : c.seller_unread, otherName: side === 'customer' ? s?.shop_name ?? 'Boutique' : users.find((u) => u.id === c.customer_id)?.name ?? 'Client', seller: s ?? null };
  });
}

export async function unreadCount(side: Side, ownerId: string) {
  const { rows } = await store().list('conversations', { eq: side === 'customer' ? { customer_id: ownerId } : { seller_id: ownerId }, limit: 200 });
  return rows.reduce((t, c) => t + ((side === 'customer' ? c.customer_unread : c.seller_unread) > 0 ? 1 : 0), 0);
}
