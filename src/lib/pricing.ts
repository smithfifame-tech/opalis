import type { Coupon, Product, Promotion } from './types';

/* Calculs de prix PURS (testés unitairement). Le serveur recalcule toujours les montants :
   le navigateur n'envoie que des identifiants et des quantités. */

export function activePromotionFor(product: Pick<Product, 'id'>, promotions: Promotion[], now = new Date()) {
  return promotions
    .filter((p) => p.active && p.product_ids.includes(product.id)
      && (!p.starts_at || new Date(p.starts_at) <= now) && (!p.ends_at || new Date(p.ends_at) >= now))
    .sort((a, b) => b.percent - a.percent)[0];
}

/** Prix effectif (promotion appliquée) et prix barré à afficher. */
export function effectivePrice(product: Pick<Product, 'id' | 'price' | 'compare_at_price'>, promotions: Promotion[], now = new Date()) {
  const promo = activePromotionFor(product, promotions, now);
  if (promo) {
    const price = Math.round(product.price * (1 - promo.percent / 100));
    return { price, compareAt: product.price, promo };
  }
  return { price: product.price, compareAt: product.compare_at_price && product.compare_at_price > product.price ? product.compare_at_price : null, promo: undefined };
}

export type CouponCheck = { ok: true; discount: number } | { ok: false; reason: string };

export function evaluateCoupon(coupon: Coupon | null, subtotal: number, now = new Date()): CouponCheck {
  if (!coupon || !coupon.active) return { ok: false, reason: 'Ce code promotionnel n’est pas valide.' };
  if (coupon.expires_at && new Date(coupon.expires_at) < now) return { ok: false, reason: 'Ce code promotionnel a expiré.' };
  if (coupon.max_uses !== null && coupon.uses >= coupon.max_uses) return { ok: false, reason: 'Ce code a atteint sa limite d’utilisation.' };
  if (subtotal < coupon.min_total) return { ok: false, reason: `Ce code s’applique dès ${new Intl.NumberFormat('fr-FR').format(coupon.min_total)} FCFA d’achat.` };
  const raw = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  return { ok: true, discount: Math.max(0, Math.min(raw, subtotal)) };
}

export interface QuoteLine { product: Product; quantity: number; unitPrice: number; compareAt: number | null; lineTotal: number }
export interface Quote { lines: QuoteLine[]; subtotal: number; discount: number; total: number; coupon: { code: string; ok: boolean; message: string } | null }

export function buildQuote(
  requested: { productId: string; quantity: number }[], products: Product[], promotions: Promotion[],
  coupon: Coupon | null, couponCode: string | null, now = new Date(),
): Quote {
  const lines: QuoteLine[] = [];
  for (const req of requested) {
    const product = products.find((p) => p.id === req.productId && p.status === 'published');
    if (!product) continue;
    // Contenus numériques : quantité 1 ; services : 1 à 10
    const quantity = product.type === 'service' ? Math.max(1, Math.min(10, Math.floor(req.quantity) || 1)) : 1;
    if (lines.some((l) => l.product.id === product.id)) continue;
    const { price, compareAt } = effectivePrice(product, promotions, now);
    lines.push({ product, quantity, unitPrice: price, compareAt, lineTotal: price * quantity });
  }
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  let discount = 0; let couponOut: Quote['coupon'] = null;
  if (couponCode) {
    const check = evaluateCoupon(coupon, subtotal, now);
    if (check.ok) { discount = check.discount; couponOut = { code: coupon!.code, ok: true, message: 'Code appliqué.' }; }
    else couponOut = { code: couponCode.toUpperCase(), ok: false, message: check.reason };
  }
  return { lines, subtotal, discount, total: Math.max(0, subtotal - discount), coupon: couponOut };
}
