import { NextResponse } from 'next/server';
import { getCurrentUser, isAdmin } from '@/lib/auth';
import { store } from '@/lib/store';

export const dynamic = 'force-dynamic';

const csv = (rows: (string | number | null)[][]) => rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');

/** Export CSV (commandes / clients) — réservé aux administrateurs. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!isAdmin(user)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  const type = new URL(req.url).searchParams.get('type');
  let body = '';
  if (type === 'customers') {
    const { rows } = await store().list('users', { eq: { role: 'customer' }, order: { column: 'created_at', ascending: false } });
    body = csv([['Nom', 'E-mail', 'Téléphone', 'Statut', 'Newsletter', 'Inscrit le'], ...rows.map((u) => [u.name, u.email, u.phone, u.status, u.newsletter ? 'oui' : 'non', u.created_at])]);
  } else {
    const { rows } = await store().list('orders', { order: { column: 'created_at', ascending: false } });
    body = csv([['Numéro', 'Date', 'Client', 'E-mail', 'Téléphone', 'Statut', 'Sous-total', 'Remise', 'Total', 'Devise', 'Coupon', 'Affilié', 'Test'],
      ...rows.map((o) => [o.number, o.created_at, o.name, o.email, o.phone, o.status, o.subtotal, o.discount, o.total, o.currency, o.coupon_code, o.affiliate_code, o.is_test ? 'oui' : 'non'])]);
  }
  return new Response('﻿' + body, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="opalis-${type === 'customers' ? 'clients' : 'commandes'}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
