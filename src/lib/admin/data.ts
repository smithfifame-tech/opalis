import 'server-only';
import { store } from '../store';
import type { Order, OrderItem } from '../types';

export async function adminOptions() {
  const [{ rows: cats }, { rows: prods }] = await Promise.all([store().list('categories', { order: { column: 'sort' } }), store().list('products', { order: { column: 'title' } })]);
  return {
    categories: cats.map((c) => ({ value: c.id, label: c.name })),
    products: prods.map((p) => ({ value: p.id, label: p.title })),
    services: prods.filter((p) => p.type === 'service').map((p) => ({ value: p.id, label: p.title })),
  };
}

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

/** Indicateurs agrégés pour le tableau de bord et les statistiques. */
export async function computeStats(days = 30) {
  const [{ rows: orders }, { rows: items }, { rows: users }, { rows: products }] = await Promise.all([
    store().list('orders'), store().list('order_items'), store().list('users'), store().list('products'),
  ]);
  const now = new Date();
  const start = new Date(now); start.setDate(start.getDate() - (days - 1)); start.setHours(0, 0, 0, 0);
  const prevStart = new Date(start); prevStart.setDate(prevStart.getDate() - days);
  const paid = orders.filter((o) => o.status === 'paid');
  const inRange = (o: Order, a: Date, b: Date) => { const t = new Date(o.paid_at ?? o.created_at); return t >= a && t < b; };
  const cur = paid.filter((o) => inRange(o, start, new Date(now.getTime() + 1)));
  const prev = paid.filter((o) => inRange(o, prevStart, start));
  const sum = (l: Order[]) => l.reduce((s, o) => s + o.total, 0);
  const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);

  const series: { label: string; value: number; orders: number }[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = dayKey(d);
    const dayOrders = cur.filter((o) => (o.paid_at ?? o.created_at).slice(0, 10) === k);
    series.push({ label: d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }), value: sum(dayOrders), orders: dayOrders.length });
  }
  const curIds = new Set(cur.map((o) => o.id));
  const curItems = items.filter((i) => curIds.has(i.order_id));
  const byProduct = new Map<string, { label: string; value: number; count: number }>();
  for (const it of curItems) {
    const e = byProduct.get(it.product_id) ?? { label: it.title, value: 0, count: 0 };
    e.value += it.unit_price * it.quantity; e.count += it.quantity; byProduct.set(it.product_id, e);
  }
  const byType = (['ebook', 'course', 'document', 'service'] as const).map((t) => ({ type: t, value: curItems.filter((i: OrderItem) => i.type === t).reduce((s, i) => s + i.unit_price * i.quantity, 0) }));
  const created = orders.filter((o) => inRange(o, start, new Date(now.getTime() + 1)));
  const customers = users.filter((u) => u.role === 'customer');
  return {
    revenue: sum(cur), revenueDelta: delta(sum(cur), sum(prev)),
    orders: cur.length, ordersDelta: delta(cur.length, prev.length),
    aov: cur.length ? Math.round(sum(cur) / cur.length) : 0,
    conversion: created.length ? Math.round((cur.length / created.length) * 100) : 0,
    newCustomers: customers.filter((u) => new Date(u.created_at) >= start).length, totalCustomers: customers.length,
    series, top: [...byProduct.values()].sort((a, b) => b.value - a.value).slice(0, 6), byType,
    statusCounts: (['paid', 'pending_payment', 'failed', 'refunded', 'cancelled'] as const).map((s) => ({ status: s, count: created.filter((o) => o.status === s).length })),
    allTimeRevenue: sum(paid), publishedProducts: products.filter((p) => p.status === 'published').length,
  };
}
