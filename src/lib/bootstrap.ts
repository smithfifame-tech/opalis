import 'server-only';
import { isDemoMode, store } from './store';
import { buildSeed } from './seed';

/* Amorçage d'une base de production VIDE : catalogue de départ (catégories, produits, FAQ, paramètres,
   coupon de bienvenue). Aucun faux client, faux avis ni fausse commande. Idempotent et exécuté une fois. */

const g = globalThis as unknown as { __opalisBoot?: Promise<void> };

export function ensureCatalog(): Promise<void> {
  if (isDemoMode() || process.env.OPALIS_AUTO_SEED === 'off') return Promise.resolve();
  if (!g.__opalisBoot) g.__opalisBoot = run().catch((e) => { console.error('[bootstrap]', e); g.__opalisBoot = undefined; });
  return g.__opalisBoot;
}

async function run() {
  const s = store();
  const { count } = await s.list('categories', { limit: 1 });
  if (count > 0) return;
  const d = buildSeed();
  const safe = async (fn: () => Promise<unknown>) => { try { await fn(); } catch (e) { if ((e as { code?: string }).code !== '23505') throw e; } };
  for (const c of d.categories) await safe(() => s.insert('categories', c));
  for (const p of d.products) await safe(() => s.insert('products', { ...p, seller_id: null, rating: 5, reviews_count: 0, sales_count: 0 }));
  for (const f of d.faqs) await safe(() => s.insert('faqs', f));
  for (const c of d.coupons.filter((x) => x.code === 'BIENVENUE10')) await safe(() => s.insert('coupons', { ...c, uses: 0 }));
  for (const st of d.settings) await safe(() => s.insert('settings', st));
  console.log('[bootstrap] catalogue de départ inséré');
}
