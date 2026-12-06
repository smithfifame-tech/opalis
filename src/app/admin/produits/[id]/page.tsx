import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { FileUploader } from '@/components/admin/FileUploader';
import { CoverUploader } from '@/components/admin/CoverUploader';
import { isBlobConfigured } from '@/lib/storage';
import { StatusBadge } from '@/components/ui/Basics';
import { RESOURCES } from '@/lib/admin/resources';
import { adminOptions } from '@/lib/admin/data';
import { store } from '@/lib/store';
import { formatPrice } from '@/lib/format';
import { ProductEditor } from '../ProductEditor';
import { coverSrc } from '@/lib/media';

export const metadata = { title: 'Modifier un produit' };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const p = await store().get('products', id);
  if (!p) notFound();
  const [options, { rows: items }, { count: owners }] = await Promise.all([adminOptions(), store().list('order_items', { eq: { product_id: id } }), store().list('entitlements', { eq: { product_id: id }, limit: 1 })]);
  return (
    <>
      <Link href="/admin/produits" className="btn-ghost btn-sm -ml-3 mb-4"><ArrowLeft size={15} />Produits</Link>
      {sp.cree && <p className="mb-4 rounded-md bg-violet-50 px-4 py-3 text-sm text-violet-deep">Produit créé. Ajoutez maintenant sa photo de couverture et son fichier protégé, puis publiez-le.</p>}
      <AdminTitle title={p.title} intro={`/${p.slug}`} action={<Link href={`/produit/${p.slug}`} target="_blank" className="btn-outline btn-sm"><ExternalLink size={14} />Voir la fiche</Link>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="card p-6 md:p-8"><ProductEditor fields={RESOURCES.products.fields} values={p as unknown as Record<string, unknown>} options={options} isNew={false} /></div>
        <aside className="space-y-6">
          <div className="card p-5">
            <CoverUploader product={{ id: p.id, title: p.title, type: p.type, cover_variant: p.cover_variant }} image={coverSrc(p)} direct={isBlobConfigured()} />
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-500">Statut</dt><dd><StatusBadge status={p.status} /></dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Ventes</dt><dd className="tabular">{p.sales_count}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Commandes liées</dt><dd className="tabular">{items.length}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Clients avec accès</dt><dd className="tabular">{owners}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">CA généré</dt><dd className="tabular">{formatPrice(items.reduce((s, i) => s + i.unit_price * i.quantity, 0))}</dd></div>
            </dl>
          </div>
          {p.type !== 'service' && <FileUploader kind="preview" productType={p.type} productId={p.id} current={p.preview_path ? 'Aperçu en ligne sur la fiche' : null} accept={p.type === 'course' ? 'video/mp4,video/webm,video/quicktime' : '.pdf,application/pdf'} direct={isBlobConfigured()} />}
          {p.type !== 'service' && <FileUploader productId={p.id} current={p.file_name ?? p.file_path} accept={p.type === 'course' ? 'video/mp4,video/webm,video/quicktime' : '.pdf,application/pdf,.zip,.docx,.xlsx,.epub'} direct={isBlobConfigured()} />}
        </aside>
      </div>
    </>
  );
}
