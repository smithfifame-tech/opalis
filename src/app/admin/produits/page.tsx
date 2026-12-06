import Link from 'next/link';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { formatPrice, typeLabel } from '@/lib/format';
import { deleteRecord } from '../actions';
import { coverSrc } from '@/lib/media';

export const metadata = { title: 'Produits' };

export default async function ProductsAdmin() {
  const [{ rows }, { rows: cats }] = await Promise.all([store().list('products', { order: { column: 'created_at', ascending: false } }), store().list('categories')]);
  return (
    <>
      <AdminTitle title="Produits" intro={`${rows.length} produits · ${rows.filter((p) => p.status === 'published').length} publiés`} action={<Link href="/admin/produits/nouveau" className="btn-primary"><Plus size={16} />Ajouter un produit</Link>} />
      <DataTable headers={['Produit', 'Type', 'Catégorie', 'Prix', 'Ventes', 'Fichier', 'Statut']} placeholder="Rechercher un produit…"
        filters={[{ value: 'ebook', label: 'Ebooks' }, { value: 'course', label: 'Formations' }, { value: 'document', label: 'Documents' }, { value: 'service', label: 'Services' }]}
        rows={rows.map((p) => ({
          id: p.id, filter: p.type, search: `${p.title} ${p.slug}`,
          cells: [
            <Link key="t" href={`/admin/produits/${p.id}`} className="flex items-center gap-3 font-medium hover:text-violet"><span className="h-11 w-8 shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="h-full w-full" /></span><span className="max-w-[260px] truncate">{p.title}</span></Link>,
            typeLabel[p.type], cats.find((c) => c.id === p.category_id)?.name ?? '—',
            <span key="p" className="tabular">{formatPrice(p.price)}</span>, <span key="s" className="tabular">{p.sales_count}</span>,
            p.type === 'service' ? <span key="f" className="text-neutral-400">n/a</span> : p.file_path ? <span key="f" className="badge-violet">Oui</span> : <span key="f" className="badge-ink">Manquant</span>,
            <StatusBadge key="st" status={p.status} />,
          ],
          actions: <>
            <Link href={`/produit/${p.slug}`} target="_blank" className="btn-ghost h-8 w-8 p-0" aria-label="Voir"><Eye size={15} /></Link>
            <Link href={`/admin/produits/${p.id}`} className="btn-ghost h-8 w-8 p-0" aria-label="Modifier"><Pencil size={15} /></Link>
            <ActionButton action={deleteRecord.bind(null, 'products', p.id)} className="btn-ghost h-8 w-8 p-0" title="Supprimer" confirm={`Supprimer « ${p.title} » ? S’il a déjà été vendu, il sera seulement dépublié.`} confirmLabel="Supprimer"><Trash2 size={15} /></ActionButton>
          </>,
        }))} />
    </>
  );
}
