import 'server-only';
import { store } from './store';
import { HttpError } from './security';
import type { Promotion, Seller } from './types';

/* Ventes flash des vendeurs : réduction de 5 à 70 % sur leurs propres produits, pendant 1 heure à 7 jours.
   Elles passent par les promotions existantes : le prix réduit est recalculé côté serveur au paiement
   (le navigateur n'envoie jamais de prix), et la part du vendeur est calculée sur le prix réellement payé. */

export const FLASH = { minPercent: 5, maxPercent: 70, minHours: 1, maxHours: 24 * 7, maxActive: 3 };

export const isLive = (p: Promotion, now = Date.now()) => p.active && (!p.starts_at || new Date(p.starts_at).getTime() <= now) && (!p.ends_at || new Date(p.ends_at).getTime() > now);

export async function sellerFlashSales(sellerId: string) {
  const { rows } = await store().list('promotions', { eq: { seller_id: sellerId }, order: { column: 'created_at', ascending: false }, limit: 30 });
  return rows;
}

export async function createFlashSale(seller: Seller, input: { percent: number; hours: number; productIds: string[]; name?: string }) {
  const percent = Math.round(Number(input.percent));
  const hours = Math.round(Number(input.hours));
  if (!(percent >= FLASH.minPercent && percent <= FLASH.maxPercent)) throw new HttpError(422, `La réduction doit être comprise entre ${FLASH.minPercent} et ${FLASH.maxPercent} %.`);
  if (!(hours >= FLASH.minHours && hours <= FLASH.maxHours)) throw new HttpError(422, 'La durée doit être comprise entre 1 heure et 7 jours.');
  const ids = [...new Set(input.productIds.map(String))].slice(0, 50);
  if (!ids.length) throw new HttpError(422, 'Choisissez au moins un produit.');
  const { rows: products } = await store().list('products', { in: { id: ids } });
  const mine = products.filter((p) => p.seller_id === seller.id && p.status === 'published');
  if (mine.length !== ids.length) throw new HttpError(403, 'Vous ne pouvez mettre en vente flash que vos propres produits en ligne.');
  const live = (await sellerFlashSales(seller.id)).filter((p) => isLive(p));
  if (live.length >= FLASH.maxActive) throw new HttpError(409, `Vous avez déjà ${FLASH.maxActive} ventes flash en cours. Terminez-en une d’abord.`);
  const busy = mine.filter((p) => live.some((l) => l.product_ids.includes(p.id)));
  if (busy.length) throw new HttpError(409, `Déjà en vente flash : ${busy.map((p) => p.title).join(', ')}.`);
  const now = new Date();
  return store().insert('promotions', {
    name: (input.name?.trim() || `Vente flash ${seller.shop_name}`).slice(0, 80), percent, product_ids: mine.map((p) => p.id),
    starts_at: now.toISOString(), ends_at: new Date(now.getTime() + hours * 3_600_000).toISOString(), active: true, seller_id: seller.id,
  });
}

export async function endFlashSale(seller: Seller, id: string) {
  const done = await store().update('promotions', { eq: { id, seller_id: seller.id } }, { active: false, ends_at: new Date().toISOString() });
  if (!done.length) throw new HttpError(404, 'Vente flash introuvable.');
}
