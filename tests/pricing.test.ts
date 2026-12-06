import { describe, expect, it } from 'vitest';
import { buildQuote, effectivePrice, evaluateCoupon } from '@/lib/pricing';
import type { Coupon, Product, Promotion } from '@/lib/types';

const product = (o: Partial<Product>): Product => ({
  id: 'p1', slug: 'p', type: 'ebook', title: 'P', subtitle: '', description: '', category_id: null, price: 10000, compare_at_price: null, currency: 'XOF',
  cover_variant: 0, cover_image: null, preview_path: null, seller_id: null, badge: null, featured: false, bestseller: false, status: 'published', format: null, pages: null, duration: null, level: null, language: 'fr',
  features: [], includes: [], curriculum: [], faq: [], file_path: null, file_name: null, video_chapters: [], delivery_days: null, rating: 5, reviews_count: 0, sales_count: 0, views: 0, boosted_until: null,
  created_at: '', updated_at: '', ...o,
});
const coupon = (o: Partial<Coupon>): Coupon => ({ id: 'c', code: 'X', type: 'percent', value: 10, min_total: 0, max_uses: null, uses: 0, expires_at: null, active: true, created_at: '', ...o });
const promo = (o: Partial<Promotion>): Promotion => ({ id: 'pr', name: 'p', percent: 20, product_ids: ['p1'], starts_at: null, ends_at: null, active: true, created_at: '', ...o });

describe('effectivePrice', () => {
  it('applique la meilleure promotion active', () => {
    const r = effectivePrice(product({}), [promo({ percent: 10 }), promo({ id: 'b', percent: 25 })]);
    expect(r.price).toBe(7500); expect(r.compareAt).toBe(10000);
  });
  it('ignore une promotion expirée ou inactive', () => {
    expect(effectivePrice(product({}), [promo({ ends_at: '2000-01-01T00:00:00Z' }), promo({ active: false })]).price).toBe(10000);
  });
  it('affiche le prix barré catalogue seulement s’il est supérieur', () => {
    expect(effectivePrice(product({ compare_at_price: 15000 }), []).compareAt).toBe(15000);
    expect(effectivePrice(product({ compare_at_price: 5000 }), []).compareAt).toBeNull();
  });
});

describe('evaluateCoupon', () => {
  it('calcule les remises en pourcentage et fixes, plafonnées au sous-total', () => {
    expect(evaluateCoupon(coupon({ value: 10 }), 20000)).toEqual({ ok: true, discount: 2000 });
    expect(evaluateCoupon(coupon({ type: 'fixed', value: 50000 }), 20000)).toEqual({ ok: true, discount: 20000 });
  });
  it('refuse les coupons inactifs, expirés, épuisés ou sous le minimum', () => {
    expect(evaluateCoupon(coupon({ active: false }), 1000).ok).toBe(false);
    expect(evaluateCoupon(coupon({ expires_at: '2000-01-01T00:00:00Z' }), 1000).ok).toBe(false);
    expect(evaluateCoupon(coupon({ max_uses: 3, uses: 3 }), 1000).ok).toBe(false);
    expect(evaluateCoupon(coupon({ min_total: 30000 }), 1000).ok).toBe(false);
    expect(evaluateCoupon(null, 1000).ok).toBe(false);
  });
});

describe('buildQuote', () => {
  it('recalcule tout côté serveur et ignore les produits inconnus ou brouillons', () => {
    const products = [product({}), product({ id: 'p2', status: 'draft' }), product({ id: 's', type: 'service', price: 100000 })];
    const q = buildQuote([{ productId: 'p1', quantity: 5 }, { productId: 'p2', quantity: 1 }, { productId: 'zz', quantity: 1 }, { productId: 's', quantity: 2 }], products, [], null, null);
    expect(q.lines.map((l) => [l.product.id, l.quantity])).toEqual([['p1', 1], ['s', 2]]); // contenu numérique forcé à 1
    expect(q.total).toBe(210000);
  });
  it('signale un code invalide sans appliquer de remise', () => {
    const q = buildQuote([{ productId: 'p1', quantity: 1 }], [product({})], [], null, 'FAUX');
    expect(q.discount).toBe(0); expect(q.coupon?.ok).toBe(false);
  });
  it('dédoublonne les lignes', () => {
    const q = buildQuote([{ productId: 'p1', quantity: 1 }, { productId: 'p1', quantity: 1 }], [product({})], [], null, null);
    expect(q.lines).toHaveLength(1);
  });
});
