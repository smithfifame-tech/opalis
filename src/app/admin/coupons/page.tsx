import { AdminTitle } from '@/components/admin/AdminShell';
import { ResourceManager } from '@/components/admin/ResourceManager';
import { StatCard } from '@/components/admin/Charts';
import { RESOURCES } from '@/lib/admin/resources';
import { adminOptions } from '@/lib/admin/data';
import { store } from '@/lib/store';
import { formatPrice } from '@/lib/format';

export const metadata = { title: 'Coupons' };

export default async function CouponsAdmin() {
  const [{ rows }, options, { rows: orders }] = await Promise.all([store().list('coupons', { order: { column: 'created_at', ascending: false } }), adminOptions(), store().list('orders', { eq: { status: 'paid' } })]);
  const used = orders.filter((o) => o.coupon_code);
  return (
    <>
      <AdminTitle title="Coupons" intro="Codes promotionnels appliqués au panier, vérifiés côté serveur (validité, expiration, plafond)." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Coupons actifs" value={String(rows.filter((c) => c.active).length)} />
        <StatCard label="Commandes avec coupon" value={String(used.length)} />
        <StatCard label="Remises accordées" value={formatPrice(used.reduce((s, o) => s + o.discount, 0))} />
      </div>
      <ResourceManager def={RESOURCES.coupons} rows={rows} options={options} addLabel="Nouveau coupon" filterField="active" filters={[{ value: 'true', label: 'Actifs' }, { value: 'false', label: 'Inactifs' }]} />
    </>
  );
}
