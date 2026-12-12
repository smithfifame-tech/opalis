import 'server-only';
import { store } from './store';
import type { Product, Seller } from './types';

export interface ShopSummary { s: Seller; products: number; sales: number; rating: number | null }

/** Boutiques de vendeurs certifiés ayant au moins un produit en ligne, classées par ventes. */
export async function listShops(limit = 200): Promise<ShopSummary[]> {
  const [{ rows: sellers }, { rows: prods }] = await Promise.all([
    store().list('sellers', { eq: { status: 'approved' }, limit: 500 }),
    store().list('products', { eq: { status: 'published' }, limit: 5000 }),
  ]);
  return sellers.map((s) => {
    const mine = prods.filter((p: Product) => p.seller_id === s.id);
    const rated = mine.filter((p) => p.reviews_count > 0);
    return { s, products: mine.length, sales: mine.reduce((t, p) => t + p.sales_count, 0), rating: rated.length ? rated.reduce((t, p) => t + p.rating, 0) / rated.length : null };
  }).filter((x) => x.products > 0).sort((a, b) => b.sales - a.sales || b.products - a.products).slice(0, limit);
}
