import { Ban, RotateCcw } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { AdminForm } from '@/components/admin/Forms';
import { StatCard } from '@/components/admin/Charts';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { formatDateTime } from '@/lib/format';
import { generateCode, setCodeStatus } from '../actions';

export const metadata = { title: 'Codes d’accès' };

export default async function CodesAdmin() {
  const [{ rows: codes }, { rows: products }, { rows: orders }] = await Promise.all([
    store().list('access_codes', { order: { column: 'created_at', ascending: false } }), store().list('products', { order: { column: 'title' } }), store().list('orders'),
  ]);
  return (
    <>
      <AdminTitle title="Codes d’accès" intro="Un code unique par produit est généré à la confirmation du paiement. Format OPL-XXXX-XXXX, utilisable une seule fois." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Codes actifs (non utilisés)" value={String(codes.filter((c) => c.status === 'active').length)} />
        <StatCard label="Codes utilisés" value={String(codes.filter((c) => c.status === 'redeemed').length)} />
        <StatCard label="Codes révoqués" value={String(codes.filter((c) => c.status === 'revoked').length)} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <DataTable headers={['Code', 'Produit', 'Destinataire', 'Origine', 'Créé le', 'Statut']} pageSize={15} placeholder="Code, e-mail, produit…"
          filters={[{ value: 'active', label: 'Actifs' }, { value: 'redeemed', label: 'Utilisés' }, { value: 'revoked', label: 'Révoqués' }]}
          rows={codes.map((c) => {
            const p = products.find((x) => x.id === c.product_id), o = orders.find((x) => x.id === c.order_id);
            return {
              id: c.id, filter: c.status, search: `${c.code} ${c.email} ${p?.title} ${o?.number ?? ''}`,
              cells: [<span key="c" className="font-mono text-xs tracking-wider">{c.code}</span>, <span key="p" className="max-w-[220px] truncate">{p?.title ?? '—'}</span>, <span key="e" className="text-neutral-600">{c.email}</span>,
                <span key="o" className="text-neutral-500">{o ? o.number : c.note ? `Manuel · ${c.note}` : 'Manuel'}</span>, <span key="d" className="text-neutral-500">{formatDateTime(c.created_at)}</span>, <StatusBadge key="s" status={c.status} />],
              actions: c.status === 'active' ? <ActionButton action={setCodeStatus.bind(null, c.id, 'revoked')} className="btn-ghost h-8 w-8 p-0" title="Révoquer" confirm={`Révoquer le code ${c.code} ? Il ne pourra plus être utilisé.`} confirmLabel="Révoquer"><Ban size={15} /></ActionButton>
                : c.status === 'revoked' ? <ActionButton action={setCodeStatus.bind(null, c.id, 'active')} className="btn-ghost h-8 w-8 p-0" title="Réactiver"><RotateCcw size={15} /></ActionButton> : undefined,
            };
          })} />
        <aside className="card self-start p-5">
          <h2 className="font-semibold">Générer des codes</h2>
          <p className="mt-1 text-sm text-neutral-500">Offre commerciale, partenariat, paiement hors ligne…</p>
          <AdminForm action={generateCode} submit="Générer" className="mt-5 space-y-4" reset submitClass="btn-primary w-full">
            <div><label className="field-label" htmlFor="product_id">Produit</label><select id="product_id" name="product_id" className="input" required>{products.filter((p) => p.type !== 'service').map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
            <div><label className="field-label" htmlFor="email">E-mail destinataire</label><input id="email" name="email" type="email" className="input" required /></div>
            <div className="grid grid-cols-2 gap-3"><div><label className="field-label" htmlFor="quantity">Quantité</label><input id="quantity" name="quantity" type="number" min={1} max={50} defaultValue={1} className="input" /></div>
              <div><label className="field-label" htmlFor="note">Note</label><input id="note" name="note" className="input" placeholder="Partenaire X" /></div></div>
            <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="send" defaultChecked className="h-4 w-4 accent-violet" />Envoyer par e-mail</label>
          </AdminForm>
        </aside>
      </div>
    </>
  );
}
