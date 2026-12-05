import Link from 'next/link';
import { Megaphone } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { ResourceManager } from '@/components/admin/ResourceManager';
import { RESOURCES } from '@/lib/admin/resources';
import { adminOptions } from '@/lib/admin/data';
import { store } from '@/lib/store';
import { getSettings } from '@/lib/settings';

export const metadata = { title: 'Promotions' };

export default async function PromotionsAdmin() {
  const [{ rows }, options, s] = await Promise.all([store().list('promotions', { order: { column: 'created_at', ascending: false } }), adminOptions(), getSettings()]);
  return (
    <>
      <AdminTitle title="Promotions" intro="Campagnes de remise appliquées automatiquement aux produits sélectionnés (prix barré affiché sur le site)." />
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-lg border border-neutral-200 bg-white p-5">
        <span className="grid h-10 w-10 place-items-center rounded-md bg-violet-deep text-white"><Megaphone size={18} /></span>
        <div className="min-w-0 flex-1"><p className="text-sm font-semibold">Bandeau d’annonce {s.announcement.enabled ? '(affiché)' : '(masqué)'}</p><p className="truncate text-sm text-neutral-600">{s.announcement.text}</p></div>
        <Link href="/admin/parametres#annonce" className="btn-outline btn-sm">Modifier le bandeau</Link>
      </div>
      <ResourceManager def={{ ...RESOURCES.promotions, columns: [...RESOURCES.promotions.columns, { name: 'count', label: 'Produits' }] }}
        rows={rows.map((r) => ({ ...r, count: r.product_ids.length }))} options={options} addLabel="Nouvelle campagne" />
    </>
  );
}
