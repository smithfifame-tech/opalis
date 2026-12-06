import Link from 'next/link';
import { Eye, EyeOff, Link2, Pencil, Plus, Rocket, Sparkles } from 'lucide-react';
import { isBoosted } from '@/lib/boosts';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { StatusBadge } from '@/components/ui/Basics';
import { requireSeller } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { formatPrice, typeLabel } from '@/lib/format';
import { coverSrc } from '@/lib/media';
import { toggleSellerProductAction } from '../actions';

export const metadata = { title: 'Mes produits' };

export default async function SellerProducts() {
  const { seller } = await requireSeller();
  const { rows } = await store().list('products', { eq: { seller_id: seller.id }, order: { column: 'created_at', ascending: false } });
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Mes produits" intro="Suivez les vues et les ventes de chaque produit, partagez son lien ou boostez-le."
        action={<Link href="/vendeur/produits/nouveau" className="btn-violet btn-sm"><Plus size={15} />Ajouter</Link>} />
      <DataTable headers={['Produit', 'Type', 'Prix', 'Vues', 'Ventes', 'Conversion', 'Statut']} empty="Aucun produit pour l’instant."
        filters={[{ value: 'published', label: 'Publiés' }, { value: 'draft', label: 'Brouillons' }]}
        rows={rows.map((p) => ({
          id: p.id, filter: p.status, search: p.title,
          cells: [
            <Link key="t" href={`/vendeur/produits/${p.id}`} className="flex items-center gap-3 font-medium hover:text-violet"><span className="h-11 w-8 shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="h-full w-full" /></span><span className="max-w-[240px] truncate">{p.title}</span></Link>,
            typeLabel[p.type], <span key="p" className="tabular">{formatPrice(p.price)}</span>,
            <span key="v" className="tabular">{(p.views ?? 0).toLocaleString('fr-FR')}</span>, <span key="s" className="tabular">{p.sales_count}</span>,
            <span key="c" className="tabular">{p.views ? `${((p.sales_count / p.views) * 100).toFixed(1)} %` : '—'}</span>,
            <span key="st" className="flex flex-wrap items-center gap-1.5"><StatusBadge status={p.status} />{isBoosted(p) && <span className="badge gap-1 bg-violet text-white"><Sparkles size={11} />À la une</span>}{p.status === 'draft' && !p.cover_image && <span className="badge-ink">Couverture manquante</span>}</span>,
          ],
          actions: <>
            {p.status === 'published' && <Link href={`/vendeur/produits/${p.id}/en-ligne`} className="btn-ghost h-8 w-8 p-0" aria-label="Lien et QR code" title="Lien et QR code"><Link2 size={15} /></Link>}
            {p.status === 'published' && <Link href={`/vendeur/boosts?produit=${p.id}`} className="btn-ghost h-8 w-8 p-0" aria-label="Booster" title="Booster"><Rocket size={15} /></Link>}
            <ActionButton action={toggleSellerProductAction.bind(null, p.id)}>{p.status === 'published' ? <><EyeOff size={14} />Masquer</> : <><Eye size={14} />Publier</>}</ActionButton>
            <Link href={`/vendeur/produits/${p.id}`} className="btn-ghost h-8 w-8 p-0" aria-label="Modifier"><Pencil size={15} /></Link>
          </>,
        }))} />
    </div>
  );
}
