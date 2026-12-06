import Link from 'next/link';
import { Eye, EyeOff, Pencil, Plus } from 'lucide-react';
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
      <AdminTitle title="Mes produits" intro="Publiez, modifiez ou masquez vos produits. Un produit numérique doit avoir son fichier avant d’être publié."
        action={<Link href="/vendeur/produits/nouveau" className="btn-violet btn-sm"><Plus size={15} />Ajouter</Link>} />
      <DataTable headers={['Produit', 'Type', 'Prix', 'Ventes', 'Fichier', 'Statut']} empty="Aucun produit pour l’instant."
        filters={[{ value: 'published', label: 'Publiés' }, { value: 'draft', label: 'Brouillons' }]}
        rows={rows.map((p) => ({
          id: p.id, filter: p.status, search: p.title,
          cells: [
            <Link key="t" href={`/vendeur/produits/${p.id}`} className="flex items-center gap-3 font-medium hover:text-violet"><span className="h-11 w-8 shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="h-full w-full" /></span><span className="max-w-[240px] truncate">{p.title}</span></Link>,
            typeLabel[p.type], <span key="p" className="tabular">{formatPrice(p.price)}</span>, <span key="s" className="tabular">{p.sales_count}</span>,
            p.type === 'service' ? '—' : p.file_path ? <span key="f" className="badge-violet">Ajouté</span> : <span key="f" className="badge-ink">Manquant</span>,
            <StatusBadge key="st" status={p.status} />,
          ],
          actions: <>
            <ActionButton action={toggleSellerProductAction.bind(null, p.id)}>{p.status === 'published' ? <><EyeOff size={14} />Masquer</> : <><Eye size={14} />Publier</>}</ActionButton>
            <Link href={`/vendeur/produits/${p.id}`} className="btn-ghost h-8 w-8 p-0" aria-label="Modifier"><Pencil size={15} /></Link>
          </>,
        }))} />
    </div>
  );
}
