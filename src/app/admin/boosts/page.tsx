import { Sparkles, StopCircle } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { StatCard } from '@/components/admin/Charts';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { store } from '@/lib/store';
import { boostConfig, isBoosted } from '@/lib/boosts';
import { formatDateTime, formatPrice } from '@/lib/format';
import { grantBoostAction, saveBoostSettingsAction, stopBoostAction } from '../actions';

export const metadata = { title: 'Boosts' };
export const dynamic = 'force-dynamic';

const LABEL = { pending: ['Paiement en attente', 'badge-outline'], active: ['À la une', 'bg-violet text-white'], expired: ['Terminé', 'bg-neutral-100 text-neutral-600'], cancelled: ['Arrêté', 'badge-ink'] } as const;

export default async function BoostsAdmin() {
  const [{ rows }, { rows: products }, { rows: sellers }, cfg] = await Promise.all([
    store().list('boosts', { order: { column: 'created_at', ascending: false }, limit: 300 }),
    store().list('products', { eq: { status: 'published' }, order: { column: 'title' } }),
    store().list('sellers'), boostConfig(),
  ]);
  const now = Date.now();
  const status = (b: (typeof rows)[number]) => (b.status === 'active' && b.ends_at && new Date(b.ends_at).getTime() <= now ? 'expired' : b.status);
  const paid = rows.filter((b) => b.status !== 'pending' && b.status !== 'cancelled' && b.paid_with !== 'admin');
  const month = paid.filter((b) => now - new Date(b.created_at).getTime() < 30 * 86_400_000);
  const live = products.filter((p) => isBoosted(p));
  return (
    <>
      <AdminTitle title="Boosts" intro="Les vendeurs paient pour mettre leurs produits « À la une ». Ces montants reviennent intégralement à la plateforme." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenus boosts (30 j)" value={formatPrice(month.reduce((t, b) => t + b.price, 0))} />
        <StatCard label="Revenus boosts (total)" value={formatPrice(paid.reduce((t, b) => t + b.price, 0))} />
        <StatCard label="Produits à la une" value={String(live.length)} />
        <StatCard label="Boosts vendus" value={String(paid.length)} />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-semibold">Forfaits proposés aux vendeurs</h2>
          <p className="mt-1 text-sm text-neutral-500">Format : jours:prix séparés par des virgules. Exemple : 3:1500, 7:3000, 30:10000</p>
          <ActionForm action={saveBoostSettingsAction} className="mt-4 grid gap-4">
            <input name="packages" defaultValue={cfg.packages.map((p) => `${p.days}:${p.price}`).join(', ')} className="input font-mono" aria-label="Forfaits" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="boost_enabled" defaultChecked={cfg.enabled} className="h-4 w-4 accent-violet" />Les vendeurs peuvent acheter des boosts</label>
            <div><Submit className="btn-primary">Enregistrer</Submit></div>
          </ActionForm>
        </section>
        <section className="card p-6">
          <h2 className="font-semibold">Mettre un produit à la une (offert)</h2>
          <p className="mt-1 text-sm text-neutral-500">Pour vos propres produits, une opération spéciale ou un geste commercial envers un vendeur.</p>
          <ActionForm action={grantBoostAction} className="mt-4 grid gap-4 sm:grid-cols-[1fr_120px]">
            <select name="product_id" className="input" aria-label="Produit" required defaultValue="">
              <option value="" disabled>Choisir un produit publié…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <input name="days" type="number" min={1} max={90} defaultValue={7} className="input tabular" aria-label="Jours" />
            <div className="sm:col-span-2"><Submit className="btn-violet"><Sparkles size={15} />Mettre à la une</Submit></div>
          </ActionForm>
        </section>
      </div>

      <DataTable headers={['Produit', 'Vendeur', 'Durée', 'Montant', 'Période', 'Statut']} empty="Aucun boost pour le moment."
        filters={[{ value: 'active', label: 'À la une' }, { value: 'pending', label: 'En attente' }, { value: 'expired', label: 'Terminés' }]}
        rows={rows.map((b) => {
          const p = products.find((x) => x.id === b.product_id);
          const s = sellers.find((x) => x.id === b.seller_id);
          const st = status(b);
          return {
            id: b.id, filter: st, search: `${b.target === 'facebook' ? 'facebook' : b.target === 'social' ? 'réseau social' : p?.title ?? ''} ${s?.shop_name ?? ''}`,
            cells: [
              <span key="p" className="block max-w-[260px] truncate font-medium">{b.target === 'facebook' ? `Page Facebook${s?.facebook_page_name ? ` — ${s.facebook_page_name}` : ''}` : b.target === 'social' ? 'Page de réseau social' : p?.title ?? 'Produit retiré'}</span>,
              s?.shop_name ?? 'Plateforme', `${b.days} j`,
              <span key="m" className="tabular">{b.paid_with === 'admin' ? 'Offert' : formatPrice(b.price)}<span className="block text-xs text-neutral-500">{b.paid_with === 'wallet' ? 'Solde vendeur' : b.paid_with === 'mobile_money' ? 'Mobile Money' : b.paid_with === 'admin' ? 'Administration' : '—'}</span></span>,
              b.starts_at && b.ends_at ? <span key="d" className="text-sm">{formatDateTime(b.starts_at)}<br />→ {formatDateTime(b.ends_at)}</span> : formatDateTime(b.created_at),
              <span key="s" className={`badge ${LABEL[st][1]}`}>{LABEL[st][0]}</span>,
            ],
            actions: st === 'active' && p ? <ActionButton action={stopBoostAction.bind(null, p.id)} confirm="Arrêter la mise en avant de ce produit ? Le vendeur ne sera pas remboursé automatiquement."><StopCircle size={14} />Arrêter</ActionButton> : undefined,
          };
        })} />
    </>
  );
}
