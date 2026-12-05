import Link from 'next/link';
import { Ban, Eye, RotateCcw, X } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { DetailButton } from '@/components/admin/DetailButton';
import { ActionButton } from '@/components/admin/ActionButton';
import { GrantAccess } from '@/components/admin/Forms';
import { StatCard } from '@/components/admin/Charts';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { formatDate, formatPrice } from '@/lib/format';
import { customerAction, grantAccess, revokeAccess } from '../actions';

export const metadata = { title: 'Clients' };

export default async function CustomersAdmin() {
  const [{ rows: users }, { rows: orders }, { rows: ents }, { rows: products }] = await Promise.all([
    store().list('users', { eq: { role: 'customer' }, order: { column: 'created_at', ascending: false } }), store().list('orders'), store().list('entitlements'), store().list('products', { order: { column: 'title' } }),
  ]);
  const digital = products.filter((p) => p.type !== 'service').map((p) => ({ value: p.id, label: p.title }));
  const spentBy = (id: string) => orders.filter((o) => o.user_id === id && o.status === 'paid').reduce((s, o) => s + o.total, 0);
  return (
    <>
      <AdminTitle title="Clients" intro="Comptes clients, achats et accès." action={<Link href="/api/admin/export?type=customers" className="btn-outline btn-sm">Exporter (CSV)</Link>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Clients inscrits" value={String(users.length)} />
        <StatCard label="Clients acheteurs" value={String(users.filter((u) => spentBy(u.id) > 0).length)} />
        <StatCard label="Abonnés newsletter" value={String(users.filter((u) => u.newsletter).length)} />
      </div>
      <DataTable headers={['Client', 'Commandes', 'Dépensé', 'Produits', 'Inscrit le', 'Statut']} placeholder="Nom, e-mail, téléphone…"
        filters={[{ value: 'active', label: 'Actifs' }, { value: 'blocked', label: 'Suspendus' }]}
        rows={users.map((u) => {
          const uo = orders.filter((o) => o.user_id === u.id), ue = ents.filter((e) => e.user_id === u.id);
          return {
            id: u.id, filter: u.status, search: `${u.name} ${u.email} ${u.phone ?? ''}`,
            cells: [
              <div key="u" className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-violet-50 text-sm font-semibold text-violet-deep">{u.name[0]}</span><div><p className="font-medium">{u.name}</p><p className="text-xs text-neutral-500">{u.email}</p></div></div>,
              <span key="o" className="tabular">{uo.length}</span>, <span key="s" className="tabular">{formatPrice(spentBy(u.id))}</span>, <span key="p" className="tabular">{ue.length}</span>,
              <span key="d" className="text-neutral-500">{formatDate(u.created_at)}</span>, <StatusBadge key="st" status={u.status} />,
            ],
            actions: <>
              <DetailButton title={u.name} label={<><Eye size={15} />Fiche</>}>
                <div className="grid gap-4 text-sm sm:grid-cols-3">
                  <div><p className="text-neutral-500">Contact</p><p className="font-medium">{u.email}</p><p>{u.phone ?? '—'}</p></div>
                  <div><p className="text-neutral-500">Dernière connexion</p><p>{formatDate(u.last_login_at)}</p></div>
                  <div><p className="text-neutral-500">Total dépensé</p><p className="font-semibold">{formatPrice(spentBy(u.id))}</p></div>
                </div>
                <h3 className="mt-6 text-sm font-semibold">Accès aux produits ({ue.length})</h3>
                <ul className="mt-2 divide-y divide-neutral-100 rounded-md border border-neutral-200 text-sm">
                  {ue.map((e) => <li key={e.id} className="flex items-center justify-between gap-2 p-3"><span>{products.find((p) => p.id === e.product_id)?.title}<span className="ml-2 text-xs text-neutral-500">({e.source === 'purchase' ? 'achat' : e.source === 'code' ? 'code' : 'manuel'})</span></span>
                    <ActionButton action={revokeAccess.bind(null, u.id, e.product_id)} className="btn-ghost h-8 w-8 p-0" title="Retirer l’accès" confirm="Retirer l’accès à ce produit ?" confirmLabel="Retirer"><X size={14} /></ActionButton></li>)}
                  {!ue.length && <li className="p-3 text-neutral-500">Aucun accès.</li>}
                </ul>
                <div className="mt-3"><GrantAccess options={digital} onGrant={grantAccess.bind(null, u.id)} /></div>
                <h3 className="mt-6 text-sm font-semibold">Commandes</h3>
                <ul className="mt-2 space-y-1 text-sm">{uo.map((o) => <li key={o.id} className="flex justify-between gap-2"><Link href={`/admin/commandes?q=${o.number}`} className="hover:text-violet">{o.number}</Link><StatusBadge status={o.status} /><span className="tabular">{formatPrice(o.total)}</span></li>)}{!uo.length && <li className="text-neutral-500">Aucune commande.</li>}</ul>
              </DetailButton>
              {u.status === 'active'
                ? <ActionButton action={customerAction.bind(null, u.id, 'block')} className="btn-ghost h-8 w-8 p-0" title="Suspendre" confirm={`Suspendre le compte de ${u.name} ? Il ne pourra plus se connecter.`} confirmLabel="Suspendre"><Ban size={15} /></ActionButton>
                : <ActionButton action={customerAction.bind(null, u.id, 'unblock')} className="btn-ghost h-8 w-8 p-0" title="Réactiver"><RotateCcw size={15} /></ActionButton>}
            </>,
          };
        })} />
    </>
  );
}
