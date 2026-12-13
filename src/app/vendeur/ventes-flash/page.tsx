import Link from 'next/link';
import { Timer, Zap } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { ActionButton } from '@/components/admin/ActionButton';
import { requireSeller } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { FLASH, isLive, sellerFlashSales } from '@/lib/flash';
import { formatDateTime, formatPrice } from '@/lib/format';
import { createFlashAction, endFlashAction } from '../flash-actions';

export const metadata = { title: 'Ventes flash' };
export const dynamic = 'force-dynamic';

export default async function FlashSalesPage() {
  const { seller } = await requireSeller();
  const [sales, { rows: products }] = await Promise.all([
    sellerFlashSales(seller.id),
    store().list('products', { eq: { seller_id: seller.id, status: 'published' }, order: { column: 'title', ascending: true } }),
  ]);
  const live = sales.filter((p) => isLive(p));
  const past = sales.filter((p) => !isLive(p)).slice(0, 10);
  const title = (id: string) => products.find((p) => p.id === id)?.title ?? 'Produit retiré';

  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Ventes flash" intro="Une réduction limitée dans le temps, avec compte à rebours sur vos produits : idéal pour relancer les ventes ou fêter un lancement. Le prix réduit s’applique tout seul au paiement." />

      {live.length > 0 && (
        <section className="mb-6 grid gap-4 lg:grid-cols-2">
          {live.map((p) => (
            <article key={p.id} className="card border-violet p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-violet"><Zap size={16} />En cours : -{p.percent} %</p>
              <p className="mt-1 font-semibold">{p.name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-600"><Timer size={14} />Se termine le {p.ends_at ? formatDateTime(p.ends_at) : '—'}</p>
              <ul className="mt-3 list-disc pl-5 text-sm text-neutral-700">{p.product_ids.map((id) => <li key={id}>{title(id)}</li>)}</ul>
              <ActionButton action={endFlashAction.bind(null, p.id)} confirm="Terminer cette vente flash maintenant ? Les prix reviennent à la normale." className="btn-outline btn-sm mt-4">Terminer maintenant</ActionButton>
            </article>
          ))}
        </section>
      )}

      {products.length === 0 ? (
        <p className="card p-6 text-neutral-600">Publiez d’abord un produit pour lancer une vente flash. <Link href="/vendeur/produits/nouveau" className="font-medium text-violet underline">Ajouter un produit</Link></p>
      ) : (
        <ActionForm action={createFlashAction} resetOnSuccess className="card space-y-5 p-6 md:p-8">
          <h2 className="text-lg font-semibold">Lancer une vente flash</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <div><label htmlFor="name" className="field-label">Nom (facultatif)</label><input id="name" name="name" maxLength={80} className="input" placeholder="Ex. Black Friday" /></div>
            <div><label htmlFor="percent" className="field-label">Réduction</label>
              <select id="percent" name="percent" defaultValue="20" className="input">{[10, 15, 20, 25, 30, 40, 50, 60, 70].filter((n) => n >= FLASH.minPercent && n <= FLASH.maxPercent).map((n) => <option key={n} value={n}>-{n} %</option>)}</select></div>
            <div><label htmlFor="hours" className="field-label">Durée</label>
              <select id="hours" name="hours" defaultValue="24" className="input"><option value="3">3 heures</option><option value="6">6 heures</option><option value="12">12 heures</option><option value="24">24 heures</option><option value="48">2 jours</option><option value="72">3 jours</option><option value="168">7 jours</option></select></div>
          </div>
          <fieldset>
            <legend className="field-label">Produits concernés</legend>
            <ul className="grid gap-2 sm:grid-cols-2">
              {products.map((p) => {
                const busy = live.some((l) => l.product_ids.includes(p.id));
                return (
                  <li key={p.id}><label className={`flex items-center gap-3 rounded-lg border border-neutral-200 p-3 text-sm ${busy ? 'opacity-50' : 'cursor-pointer hover:border-violet'}`}>
                    <input type="checkbox" name="product" value={p.id} disabled={busy} className="h-4 w-4 accent-violet" />
                    <span className="min-w-0 flex-1 truncate">{p.title}</span><span className="tabular text-neutral-500">{formatPrice(p.price)}</span>
                  </label></li>
                );
              })}
            </ul>
          </fieldset>
          <p className="text-xs text-neutral-500">Jusqu’à {FLASH.maxActive} ventes flash en même temps. Votre part est calculée sur le prix réduit payé par le client.</p>
          <Submit className="btn-violet"><Zap size={16} />Lancer la vente flash</Submit>
        </ActionForm>
      )}

      {past.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Ventes flash passées</h2>
          <ul className="card mt-3 divide-y divide-neutral-100">{past.map((p) => <li key={p.id} className="flex flex-wrap gap-3 p-4 text-sm"><span className="font-medium">{p.name}</span><span>-{p.percent} %</span><span className="text-neutral-500">{p.product_ids.length} produit(s)</span><span className="text-neutral-500">terminée le {p.ends_at ? formatDateTime(p.ends_at) : '—'}</span></li>)}</ul>
        </section>
      )}
    </div>
  );
}
