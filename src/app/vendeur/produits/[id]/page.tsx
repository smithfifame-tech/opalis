import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { CoverUploader } from '@/components/admin/CoverUploader';
import { FileUploader } from '@/components/admin/FileUploader';
import { requireSeller, marketplaceConfig } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { isBlobConfigured } from '@/lib/storage';
import { coverSrc } from '@/lib/media';
import { SellerProductForm } from '../SellerProductForm';

export const metadata = { title: 'Modifier le produit' };

export default async function EditSellerProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { seller } = await requireSeller();
  const p = await store().get('products', id);
  if (!p || p.seller_id !== seller.id) notFound();
  const [{ rows: cats }, cfg] = await Promise.all([store().list('categories', { order: { column: 'sort' } }), marketplaceConfig()]);
  const direct = isBlobConfigured();
  return (
    <div className="p-4 md:p-8">
      <Link href="/vendeur/produits" className="btn-ghost btn-sm -ml-3 mb-4"><ArrowLeft size={15} />Mes produits</Link>
      {sp.cree && <p className="mb-4 rounded-md bg-violet-50 px-4 py-3 text-sm text-violet-deep">Produit créé. Ajoutez maintenant la photo de couverture{p.type !== 'service' ? ', le fichier et éventuellement un extrait gratuit' : ''}, puis passez-le en « Publié ».</p>}
      <AdminTitle title={p.title} intro={p.status === 'published' ? 'En ligne dans la boutique.' : 'Brouillon : invisible pour les clients.'}
        action={p.status === 'published' ? <Link href={`/produit/${p.slug}`} target="_blank" className="btn-outline btn-sm"><ExternalLink size={14} />Voir la fiche</Link> : undefined} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="card p-6 md:p-8"><SellerProductForm product={p} categories={cats.map((c) => ({ id: c.id, name: c.name }))} commission={seller.commission_percent ?? cfg.commission} /></div>
        <aside className="space-y-6">
          <div className="card p-5"><CoverUploader product={{ id: p.id, title: p.title, type: p.type, cover_variant: p.cover_variant }} image={coverSrc(p)} direct={direct} /></div>
          {p.type !== 'service' && <FileUploader productId={p.id} current={p.file_name ?? p.file_path} accept={p.type === 'course' ? 'video/mp4,video/webm,video/quicktime' : '.pdf,application/pdf,.zip,.docx,.xlsx,.epub'} direct={direct} />}
          {p.type !== 'service' && <FileUploader kind="preview" productType={p.type} productId={p.id} current={p.preview_path ? 'Aperçu en ligne sur la fiche' : null} accept={p.type === 'course' ? 'video/mp4,video/webm,video/quicktime' : '.pdf,application/pdf'} direct={direct} />}
        </aside>
      </div>
    </div>
  );
}
