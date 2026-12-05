import { AdminTitle } from '@/components/admin/AdminShell';
import { ResourceManager } from '@/components/admin/ResourceManager';
import { StatCard } from '@/components/admin/Charts';
import { RESOURCES } from '@/lib/admin/resources';
import { adminOptions } from '@/lib/admin/data';
import { store } from '@/lib/store';
import { formatPrice } from '@/lib/format';
import { siteUrl } from '@/lib/settings';

export const metadata = { title: 'Affiliations' };

export default async function AffiliatesAdmin() {
  const [{ rows }, options] = await Promise.all([store().list('affiliates', { order: { column: 'earnings', ascending: false } }), adminOptions()]);
  const clicks = rows.reduce((s, a) => s + a.clicks, 0), conv = rows.reduce((s, a) => s + a.conversions, 0);
  return (
    <>
      <AdminTitle title="Affiliations" intro={`Lien de parrainage : ${siteUrl()}/?ref=CODE — mémorisé 30 jours chez le visiteur, commission créditée à la confirmation du paiement.`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <StatCard label="Affiliés actifs" value={String(rows.filter((a) => a.active).length)} />
        <StatCard label="Clics" value={clicks.toLocaleString('fr-FR')} />
        <StatCard label="Ventes générées" value={String(conv)} hint={clicks ? `${((conv / clicks) * 100).toFixed(1)} % de conversion` : undefined} />
        <StatCard label="Commissions dues" value={formatPrice(rows.reduce((s, a) => s + a.earnings, 0))} />
      </div>
      <ResourceManager def={RESOURCES.affiliates} rows={rows} options={options} addLabel="Nouvel affilié" />
    </>
  );
}
