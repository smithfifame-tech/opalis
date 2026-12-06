import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); } }));

import { resetMemoryStore } from '@/lib/store/memory';
import { store } from '@/lib/store';
import { initPayment, settleTransaction } from '@/lib/payments';
import { sellerWallet } from '@/lib/marketplace';
import { saveSettings } from '@/lib/settings';
import { boostWithWallet, createBoostOrder, isBoosted, orderReturnPath, parseBoostPackages, sponsoredProducts } from '@/lib/boosts';

async function setup() {
  const seller = (await store().findOne('sellers', { slug: 'studio-akplogan' }))!;
  const user = (await store().get('users', seller.user_id))!;
  const product = (await store().findOne('products', { slug: 'pack-contrats-freelance' }))!;
  return { seller, user, product };
}

describe('boost vendeur', () => {
  beforeEach(async () => {
    resetMemoryStore();
    await saveSettings({ marketplace: { enabled: true, commission_percent: 4, hold_days: 0, min_withdrawal: 2000, boost_enabled: true, boost_packages: [{ days: 3, price: 1500 }, { days: 7, price: 3000 }] } });
  });

  it('lit les forfaits saisis par l’administrateur', () => {
    expect(parseBoostPackages('3:1500, 7 : 3 000 ; 30=10000')).toEqual([{ days: 3, price: 1500 }, { days: 7, price: 3000 }, { days: 30, price: 10000 }]);
    expect(parseBoostPackages('n’importe quoi')).toEqual([]);
  });

  it('payé avec le solde : débite le portefeuille et met le produit à la une', async () => {
    const { seller, product } = await setup();
    await store().insert('seller_ledger', { seller_id: seller.id, kind: 'adjustment', amount: 5000, order_id: null, order_item_id: null, withdrawal_id: null, available_at: new Date(0).toISOString(), note: 'test' });
    const before = await sellerWallet(seller.id);
    const b = await boostWithWallet(seller, product.id, 3);
    expect(b?.status).toBe('active');
    const after = await sellerWallet(seller.id);
    expect(before.available - after.available).toBe(1500);
    const p = (await store().get('products', product.id))!;
    expect(isBoosted(p)).toBe(true);
    expect((await sponsoredProducts(20)).some((x) => x.id === product.id)).toBe(true);
  });

  it('refuse un boost si le solde est insuffisant ou le forfait inconnu', async () => {
    const { seller, product } = await setup();
    const w = await sellerWallet(seller.id);
    await store().insert('seller_ledger', { seller_id: seller.id, kind: 'adjustment', amount: -w.balance, order_id: null, order_item_id: null, withdrawal_id: null, available_at: new Date(0).toISOString(), note: 'remise à zéro' });
    await expect(boostWithWallet(seller, product.id, 3)).rejects.toThrow(/insuffisant/);
    await expect(boostWithWallet(seller, product.id, 5)).rejects.toThrow(/inconnu/);
  });

  it('prolonge un boost déjà actif au lieu de le remplacer', async () => {
    const { seller, product } = await setup();
    await store().insert('seller_ledger', { seller_id: seller.id, kind: 'adjustment', amount: 10000, order_id: null, order_item_id: null, withdrawal_id: null, available_at: new Date(0).toISOString(), note: 'test' });
    const a = await boostWithWallet(seller, product.id, 3);
    const b = await boostWithWallet(seller, product.id, 7);
    expect(new Date(b!.starts_at!).getTime()).toBe(new Date(a!.ends_at!).getTime());
    const p = (await store().get('products', product.id))!;
    expect(p.boosted_until).toBe(b!.ends_at);
  });

  it('payé par Mobile Money : la commande « boost » active le boost une seule fois, sans créditer de vente', async () => {
    const { seller, user, product } = await setup();
    const ledgerBefore = (await store().list('seller_ledger', { eq: { seller_id: seller.id } })).count;
    const order = await createBoostOrder(seller, user, product.id, 7);
    expect(order.kind).toBe('boost');
    expect(orderReturnPath(order)).toMatch(/^\/vendeur\/boosts\?commande=/);
    await initPayment(order);
    const tx = (await store().findOne('payment_transactions', { order_id: order.id }))!;
    await settleTransaction(tx.public_id, { status: 'succeeded', amount: 3000, currency: 'XOF', raw: {} });
    await settleTransaction(tx.public_id, { status: 'succeeded', amount: 3000, currency: 'XOF', raw: {} });
    const boosts = (await store().list('boosts', { eq: { order_id: order.id } })).rows;
    expect(boosts).toHaveLength(1);
    expect(boosts[0].status).toBe('active');
    expect(boosts[0].paid_with).toBe('mobile_money');
    expect((await store().list('seller_ledger', { eq: { seller_id: seller.id } })).count).toBe(ledgerBefore);
    expect(isBoosted((await store().get('products', product.id))!)).toBe(true);
  });

  it('un montant payé différent n’active pas le boost', async () => {
    const { seller, user, product } = await setup();
    const order = await createBoostOrder(seller, user, product.id, 3);
    await initPayment(order);
    const tx = (await store().findOne('payment_transactions', { order_id: order.id }))!;
    const r = await settleTransaction(tx.public_id, { status: 'succeeded', amount: 100, currency: 'XOF', raw: {} });
    expect(r.outcome).toBe('mismatch');
    expect((await store().get('boosts', order.boost_id!))!.status).toBe('pending');
  });

  it('refuse de booster le produit d’un autre vendeur ou un brouillon', async () => {
    const { seller } = await setup();
    const other = (await store().findOne('products', { seller_id: null, status: 'published' }))!;
    await expect(boostWithWallet(seller, other.id, 3)).rejects.toThrow(/introuvable/);
    const { product } = await setup();
    await store().update('products', { eq: { id: product.id } }, { status: 'draft' });
    await expect(boostWithWallet(seller, product.id, 3)).rejects.toThrow(/Publiez/);
  });
});
