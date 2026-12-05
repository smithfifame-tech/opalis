import { describe, expect, it, vi } from 'vitest';

/* Test d'intégration de l'adaptateur PostgreSQL (rôle applicatif + RLS + schéma isolé).
   Exécuté seulement si PG_TEST_URL est défini, ex. : PG_TEST_URL=postgres://opalis_app:test@localhost:5433/postgres */
const URL = process.env.PG_TEST_URL;
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); } }));

describe.skipIf(!URL)('adaptateur PostgreSQL', () => {
  it('amorce le catalogue, gère un achat complet et les contraintes', async () => {
    process.env.DATABASE_URL = URL!; process.env.DATABASE_SSL = 'disable';
    const { ensureCatalog } = await import('@/lib/bootstrap');
    const { store } = await import('@/lib/store');
    const { createOrder } = await import('@/lib/orders');
    const { initPayment, settleTransaction } = await import('@/lib/payments');
    const { redeemCode, hasAccess, saveProgress } = await import('@/lib/access');
    const { getSettings } = await import('@/lib/settings');
    const { listProducts } = await import('@/lib/catalog');
    await ensureCatalog(); await ensureCatalog();
    expect((await store().list('categories')).count).toBe(8);
    expect((await getSettings()).store_name).toBe('OPALIS');

    const res = await listProducts({ q: 'freelance', type: 'ebook', sort: 'prix-desc', page: 1, perPage: 5 });
    expect(res.products[0].slug).toBe('le-systeme-freelance');
    expect(typeof res.products[0].rating).toBe('number');
    expect(Array.isArray(res.products[0].features)).toBe(true);
    const page2 = await listProducts({ page: 99, perPage: 5 });
    expect(page2.products).toHaveLength(0); expect(page2.total).toBeGreaterThan(10);

    const p = res.products[0];
    const order = await createOrder({ items: [{ productId: p.id, quantity: 1 }], couponCode: 'BIENVENUE10', email: 'pg@exemple.com', name: 'PG Test', phone: '+2290197000000', acceptTerms: true, userId: null, affiliateCode: null });
    expect(order.discount).toBe(990);
    expect(typeof order.created_at).toBe('string');
    await initPayment(order);
    const tx = (await store().list('payment_transactions', { eq: { order_id: order.id } })).rows[0];
    expect((await settleTransaction(tx.public_id, { status: 'succeeded', amount: order.total, currency: 'XOF', raw: { a: 1 } })).outcome).toBe('paid');
    expect((await settleTransaction(tx.public_id, { status: 'succeeded', amount: order.total })).outcome).toBe('already_paid');
    const [code] = (await store().list('access_codes', { eq: { order_id: order.id } })).rows;
    expect(code.status).toBe('active');

    const u = await store().insert('users', { email: `u${Date.now()}@exemple.com`, name: 'Compte PG', phone: null, password_hash: 'x', role: 'customer', status: 'active', newsletter: false, avatar_seed: 0, last_login_at: null });
    const { password_hash: _h, ...pub } = u;
    await redeemCode(pub, code.code);
    expect(await hasAccess(pub, p.id)).toBe(true);
    await saveProgress(u.id, p.id, 3, 40); await saveProgress(u.id, p.id, 4, 55);
    expect((await store().findOne('progress', { user_id: u.id, product_id: p.id }))!.position).toBe(4);
    await expect(store().insert('coupons', { code: 'BIENVENUE10', type: 'percent', value: 5, min_total: 0, max_uses: null, uses: 0, expires_at: null, active: true })).rejects.toMatchObject({ code: '23505' });
    expect((await store().list('orders', { neq: { coupon_code: null } })).count).toBeGreaterThan(0);
    expect(await store().remove('newsletter', { email: 'inexistant@x.y' })).toBe(0);
  }, 30000);
});
