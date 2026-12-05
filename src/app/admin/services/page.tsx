import { Mail, Phone } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { ResourceManager } from '@/components/admin/ResourceManager';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { StatusBadge } from '@/components/ui/Basics';
import { RESOURCES } from '@/lib/admin/resources';
import { adminOptions } from '@/lib/admin/data';
import { store } from '@/lib/store';
import { formatDateTime } from '@/lib/format';
import { setRequestStatus } from '../actions';

export const metadata = { title: 'Services' };

export default async function ServicesAdmin() {
  const [{ rows: services }, { rows: requests }, options] = await Promise.all([
    store().list('products', { eq: { type: 'service' }, order: { column: 'price' } }),
    store().list('service_requests', { order: { column: 'created_at', ascending: false } }), adminOptions(),
  ]);
  const next: Record<string, ['in_progress' | 'done' | 'archived', string]> = { new: ['in_progress', 'Prendre en charge'], in_progress: ['done', 'Marquer terminé'], done: ['archived', 'Archiver'] };
  return (
    <>
      <AdminTitle title="Services" intro="Prestations proposées et demandes reçues (formulaire de devis ou commande payée)." />
      <h2 className="mb-3 text-lg font-semibold">Demandes de prestation</h2>
      <DataTable headers={['Client', 'Prestation', 'Budget', 'Reçue le', 'Statut']} placeholder="Rechercher une demande…"
        filters={[{ value: 'new', label: 'Nouvelles' }, { value: 'in_progress', label: 'En cours' }, { value: 'done', label: 'Terminées' }, { value: 'archived', label: 'Archivées' }]}
        rows={requests.map((r) => ({
          id: r.id, filter: r.status, search: `${r.name} ${r.email} ${r.message}`,
          cells: [
            <div key="c"><p className="font-medium">{r.name}</p><p className="flex items-center gap-1 text-xs text-neutral-500"><Mail size={11} />{r.email}{r.phone && <><Phone size={11} className="ml-2" />{r.phone}</>}</p><p className="mt-1 max-w-md text-xs text-neutral-600">{r.message}</p></div>,
            services.find((s) => s.id === r.service_id)?.title ?? 'Autre besoin', r.budget ?? '—', formatDateTime(r.created_at), <StatusBadge key="s" status={r.status} />,
          ],
          actions: <>
            <a href={`mailto:${r.email}?subject=${encodeURIComponent('Votre demande de prestation')}`} className="btn-ghost btn-sm">Répondre</a>
            {next[r.status] && <ActionButton action={setRequestStatus.bind(null, r.id, next[r.status][0])}>{next[r.status][1]}</ActionButton>}
          </>,
        }))} />
      <h2 className="mb-3 mt-10 text-lg font-semibold">Catalogue des prestations</h2>
      <ResourceManager def={RESOURCES.services} rows={services as unknown as (Record<string, unknown> & { id: string })[]} options={options} addLabel="Nouvelle prestation" />
    </>
  );
}
