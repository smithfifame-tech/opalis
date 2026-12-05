import { beforeEach, describe, expect, it, vi } from 'vitest';

// Environnement Next simulé : cookies / navigation ne sont pas utilisés par le parcours testé
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); } }));

import { resetMemoryStore } from '@/lib/store/memory';
import { store } from '@/lib/store';
import { createOrder } from '@/lib/orders';
import { initPayment, settleTransaction } from '@/lib/payments';
import { hasAccess, redeemCode } from '@/lib/access';
import { toPublic } from '@/lib/auth';

async function setup() {
  const { rows } = await store().list('products', { eq: { type: 'ebook', status: 'published' }, limit: 2 });
  const order = await createOrder({ items: rows.map((p) => ({ productId: p.id, quantity: 1 })), couponCode: null, email: 'invite@exemple.com', name: 'Invité Test', phone: '+2290197000000', acceptTerms: true, userId: null, affiliateCode: null });
  return { products: rows, order };
}

describe('parcours de commande complet (mode démo)', () => {
  beforeEach(() => resetMemoryStore());

  it('ne livre rien tant que le paiement n’est pas confirmé', async () => {
    const { order } = await setup();
    expect(order.status).toBe('pending_payment');
    const pay = await initPayment(order);
    expect(pay.mode).toBe('test');
    expect((await store().list('access_codes', { eq: { order_id: order.id } })).count).toBe(0);
  });

  it('paiement confirmé → codes uniques émis, puis déblocage unique par un compte', async () => {
    const { order, products } = await setup();
    await initPayment(order);
    const tx = (await store().list('payment_transactions', { eq: { order_id: order.id } })).rows[0];
    const r = await settleTransaction(tx.public_id, { status: 'succeeded', amount: order.total, currency: 'XOF' });
    expect(r.outcome).toBe('paid');
    const codes = (await store().list('access_codes', { eq: { order_id: order.id } })).rows;
    expect(codes).toHaveLength(products.length);
    expect(codes.every((c) => c.status === 'active')).toBe(true);

    // Idempotence : un second règlement (webhook rejoué) ne relivre rien
    expect((await settleTransaction(tx.public_id, { status: 'succeeded', amount: order.total })).outcome).toBe('already_paid');
    expect((await store().list('access_codes', { eq: { order_id: order.id } })).count).toBe(products.length);

    const u = await store().insert('users', { email: 'nouveau@exemple.com', name: 'Nouveau', phone: null, password_hash: 'x', role: 'customer', status: 'active', newsletter: false, avatar_seed: 0, last_login_at: null });
    const pub = toPublic(u);
    expect(await hasAccess(pub, products[0].id)).toBe(false);
    await redeemCode(pub, codes[0].code.toLowerCase().replace(/-/g, ' '));
    expect(await hasAccess(pub, products[0].id)).toBe(true);

    const other = toPublic(await store().insert('users', { email: 'autre@exemple.com', name: 'Autre', phone: null, password_hash: 'x', role: 'customer', status: 'active', newsletter: false, avatar_seed: 0, last_login_at: null }));
    await expect(redeemCode(other, codes[0].code)).rejects.toThrow(/déjà été utilisé/);
  });

  it('refuse un montant non conforme et ne livre pas', async () => {
    const { order } = await setup();
    await initPayment(order);
    const tx = (await store().list('payment_transactions', { eq: { order_id: order.id } })).rows[0];
    const r = await settleTransaction(tx.public_id, { status: 'succeeded', amount: order.total - 1, currency: 'XOF' });
    expect(r.outcome).toBe('mismatch');
    expect((await store().get('orders', order.id))?.status).toBe('pending_payment');
    expect((await store().list('access_codes', { eq: { order_id: order.id } })).count).toBe(0);
  });

  it('paiement refusé → commande échouée, relance possible', async () => {
    const { order } = await setup();
    await initPayment(order);
    const tx = (await store().list('payment_transactions', { eq: { order_id: order.id } })).rows[0];
    expect((await settleTransaction(tx.public_id, { status: 'failed' })).outcome).toBe('failed');
    const failed = (await store().get('orders', order.id))!;
    expect(failed.status).toBe('failed');
    const retry = await initPayment(failed);
    expect(retry.redirectUrl).toContain('/paiement/test/');
  });

  it('applique le coupon côté serveur et incrémente son usage au paiement', async () => {
    const { rows } = await store().list('products', { eq: { slug: 'le-systeme-freelance' } });
    const order = await createOrder({ items: [{ productId: rows[0].id, quantity: 1 }], couponCode: 'bienvenue10', email: 'c@exemple.com', name: 'Coupon', phone: '+2290197000000', acceptTerms: true, userId: null, affiliateCode: 'AMINA10' });
    expect(order.discount).toBe(Math.round(rows[0].price * 0.1));
    const before = (await store().findOne('coupons', { code: 'BIENVENUE10' }))!.uses;
    await initPayment(order);
    const tx = (await store().list('payment_transactions', { eq: { order_id: order.id } })).rows[0];
    await settleTransaction(tx.public_id, { status: 'succeeded', amount: order.total, currency: 'XOF' });
    expect((await store().findOne('coupons', { code: 'BIENVENUE10' }))!.uses).toBe(before + 1);
    expect((await store().findOne('affiliates', { code: 'AMINA10' }))!.conversions).toBeGreaterThan(0);
  });

  it('refuse une commande sans acceptation des CGV', async () => {
    await expect(createOrder({ items: [], couponCode: null, email: 'a@b.co', name: 'AB', phone: '+2290197000000', acceptTerms: false, userId: null, affiliateCode: null })).rejects.toThrow(/conditions/);
  });
});
