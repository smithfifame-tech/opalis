import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); } }));

import { resetMemoryStore } from '@/lib/store/memory';
import { store } from '@/lib/store';
import { createOrder } from '@/lib/orders';
import { initPayment, settleTransaction } from '@/lib/payments';
import { debitSellerRefund, rejectWithdrawal, requestWithdrawal, sellerWallet } from '@/lib/marketplace';
import { saveSettings } from '@/lib/settings';

async function sellerAndProduct() {
  const seller = (await store().findOne('sellers', { slug: 'studio-akplogan' }))!;
  const product = (await store().findOne('products', { slug: 'le-systeme-freelance' }))!;
  return { seller, product };
}
async function buy(productId: string, gift = false) {
  const order = await createOrder({ items: [{ productId, quantity: 1 }], couponCode: null, email: 'acheteur@exemple.com', name: 'Acheteur Test', phone: '+2290197000000', acceptTerms: true, userId: null, affiliateCode: null,
    gift: gift ? { name: 'Ami', email: 'ami@exemple.com', message: '' } : null });
  const pay = await initPayment(order);
  const tx = (await store().findOne('payment_transactions', { order_id: order.id }))!;
  await settleTransaction(tx.public_id, { status: 'succeeded', amount: order.total, currency: 'XOF', raw: {} });
  return { order: (await store().get('orders', order.id))!, pay };
}

describe('place de marché', () => {
  beforeEach(async () => { resetMemoryStore(); await saveSettings({ marketplace: { enabled: true, commission_percent: 4, hold_days: 0, min_withdrawal: 2000 } }); });

  it('crédite le vendeur de 96 % et la plateforme de 4 %', async () => {
    const { seller, product } = await sellerAndProduct();
    const before = await sellerWallet(seller.id);
    const { order } = await buy(product.id);
    expect(order.status).toBe('paid');
    const item = (await store().findOne('order_items', { order_id: order.id }))!;
    expect(item.seller_id).toBe(seller.id);
    expect(item.commission).toBe(Math.round(product.price * 0.04));
    expect(item.seller_amount).toBe(product.price - item.commission);
    const after = await sellerWallet(seller.id);
    expect(after.balance - before.balance).toBe(item.seller_amount);
  });

  it('retient les gains pendant le délai de sécurité', async () => {
    await saveSettings({ marketplace: { enabled: true, commission_percent: 4, hold_days: 3, min_withdrawal: 2000 } });
    const { seller, product } = await sellerAndProduct();
    const before = await sellerWallet(seller.id);
    await buy(product.id);
    const after = await sellerWallet(seller.id);
    expect(after.available).toBe(before.available);
    expect(after.pending).toBeGreaterThan(before.pending);
  });

  it('n’autorise pas un retrait supérieur au solde disponible, ni deux retraits en même temps', async () => {
    const { seller } = await sellerAndProduct();
    const w = await sellerWallet(seller.id);
    await expect(requestWithdrawal(seller, w.available + 1000)).rejects.toThrow(/insuffisant/);
    await expect(requestWithdrawal(seller, 1000)).rejects.toThrow(/minimum/);
    if (w.available >= 4000) {
      await requestWithdrawal(seller, 2000);
      await expect(requestWithdrawal(seller, 2000)).rejects.toThrow(/déjà en cours/);
      const mid = await sellerWallet(seller.id);
      expect(mid.available).toBe(w.available - 2000);
    }
  });

  it('rend le montant au vendeur si le retrait est refusé', async () => {
    const { seller, product } = await sellerAndProduct();
    await buy(product.id);
    const w = await sellerWallet(seller.id);
    const wd = await requestWithdrawal(seller, 2000);
    expect((await sellerWallet(seller.id)).available).toBe(w.available - 2000);
    await rejectWithdrawal(wd.id, 'Numéro invalide');
    expect((await sellerWallet(seller.id)).available).toBe(w.available);
    await expect(rejectWithdrawal(wd.id, 'encore')).rejects.toThrow();
    expect((await sellerWallet(seller.id)).available).toBe(w.available);
  });

  it('retire les gains en cas de remboursement, une seule fois', async () => {
    const { seller, product } = await sellerAndProduct();
    const before = await sellerWallet(seller.id);
    const { order } = await buy(product.id);
    await debitSellerRefund(order); await debitSellerRefund(order);
    expect((await sellerWallet(seller.id)).balance).toBe(before.balance);
  });

  it('un cadeau d’un produit vendeur crédite aussi le vendeur', async () => {
    const { seller, product } = await sellerAndProduct();
    const before = await sellerWallet(seller.id);
    await buy(product.id, true);
    expect((await sellerWallet(seller.id)).balance).toBeGreaterThan(before.balance);
  });
});
