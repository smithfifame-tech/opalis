'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface CartItem { productId: string; slug: string; title: string; type: string; price: number; coverVariant: number; coverImage?: string | null; quantity: number }
interface Ctx {
  items: CartItem[]; count: number; ready: boolean; open: boolean; setOpen: (o: boolean) => void;
  add: (i: Omit<CartItem, 'quantity'>, qty?: number) => void; remove: (id: string) => void; setQty: (id: string, q: number) => void; clear: () => void; has: (id: string) => boolean;
}
const CartCtx = createContext<Ctx | null>(null);
const KEY = 'opalis.cart.v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setItems(JSON.parse(raw)); } catch { /* stockage indisponible */ }
    setReady(true);
    const sync = (e: StorageEvent) => { if (e.key === KEY) try { setItems(JSON.parse(e.newValue || '[]')); } catch {} };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} }, [items, ready]);

  const add = useCallback((i: Omit<CartItem, 'quantity'>, qty = 1) => {
    setItems((l) => l.some((x) => x.productId === i.productId)
      ? l.map((x) => (x.productId === i.productId && i.type === 'service' ? { ...x, quantity: Math.min(10, x.quantity + qty) } : x))
      : [...l, { ...i, quantity: i.type === 'service' ? qty : 1 }]);
  }, []);
  const value = useMemo<Ctx>(() => ({
    items, ready, open, setOpen, add,
    count: items.reduce((s, i) => s + i.quantity, 0),
    remove: (id) => setItems((l) => l.filter((x) => x.productId !== id)),
    setQty: (id, q) => setItems((l) => l.map((x) => (x.productId === id ? { ...x, quantity: Math.max(1, Math.min(10, q)) } : x))),
    clear: () => setItems((l) => (l.length ? [] : l)),
    has: (id) => items.some((x) => x.productId === id),
  }), [items, ready, open, add]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error('useCart hors CartProvider');
  return c;
}
