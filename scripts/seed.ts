/* npm run db:seed — insère le catalogue et les données de démonstration dans Supabase.
   Usage : à lancer UNE fois sur une base vide (les tables doivent exister : npm run db:migrate). */
import { createClient } from '@supabase/supabase-js';
import { buildSeed } from '../src/lib/seed';

const ORDER = ['users', 'categories', 'products', 'reviews', 'orders', 'order_items', 'payment_transactions', 'access_codes', 'entitlements',
  'progress', 'coupons', 'promotions', 'affiliates', 'service_requests', 'tickets', 'ticket_messages', 'notifications', 'email_logs',
  'contact_messages', 'testimonials', 'faqs', 'settings'] as const;

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) { console.error('NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY requis.'); process.exit(1); }
  const sb = createClient(url, key, { auth: { persistSession: false }, db: { schema: process.env.SUPABASE_SCHEMA || 'public' } });
  const { count } = await sb.from('products').select('id', { count: 'exact', head: true });
  if ((count ?? 0) > 0 && !process.argv.includes('--force')) { console.log('La base contient déjà des produits. Relancez avec --force pour insérer malgré tout.'); return; }
  const data = buildSeed() as unknown as Record<string, unknown[]>;
  const onlyCatalog = process.argv.includes('--catalog');
  for (const t of ORDER) {
    if (onlyCatalog && !['categories', 'products', 'reviews', 'coupons', 'testimonials', 'faqs', 'settings'].includes(t)) continue;
    const rows = data[t];
    if (!rows?.length) continue;
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await sb.from(t).upsert(rows.slice(i, i + 200) as never, { onConflict: 'id' });
      if (error) throw new Error(`${t}: ${error.message}`);
    }
    console.log(`✓ ${t} (${rows.length})`);
  }
  console.log('Données insérées. Comptes de démo : admin@opalis.demo / Admin2026! — client@opalis.demo / Client2026!');
  console.log('⚠ En production, supprimez ces comptes ou utilisez --catalog pour n’insérer que le catalogue.');
}
main().catch((e) => { console.error(e); process.exit(1); });
