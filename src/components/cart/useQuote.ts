'use client';
import { useEffect, useState } from 'react';
import type { CartItem } from './CartProvider';

export interface QuoteLine { productId: string; title: string; slug: string; type: string; coverVariant: number; coverImage?: string | null; quantity: number; unitPrice: number; compareAt: number | null; lineTotal: number }
export interface QuoteResult { lines: QuoteLine[]; subtotal: number; discount: number; total: number; coupon: { code: string; ok: boolean; message: string } | null }

const COUPON_KEY = 'opalis.coupon';

/** Devis serveur : prix, promotions et coupon toujours recalculés par l'API. */
export function useQuote(items: CartItem[], ready: boolean) {
  const [coupon, setCouponState] = useState<string>('');
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => { try { setCouponState(sessionStorage.getItem(COUPON_KEY) ?? ''); } catch {} }, []);
  const setCoupon = (c: string) => { setCouponState(c); try { c ? sessionStorage.setItem(COUPON_KEY, c) : sessionStorage.removeItem(COUPON_KEY); } catch {} };
  const key = JSON.stringify(items.map((i) => [i.productId, i.quantity])) + coupon;
  useEffect(() => {
    if (!ready) return;
    if (!items.length) { setQuote({ lines: [], subtotal: 0, discount: 0, total: 0, coupon: null }); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true); setError(false);
    fetch('/api/cart/quote', { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })), coupon }) })
      .then(async (r) => { if (!r.ok) throw new Error(); setQuote(await r.json()); })
      .catch((e) => { if (e.name !== 'AbortError') setError(true); })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);
  return { quote, loading, error, coupon, setCoupon };
}
