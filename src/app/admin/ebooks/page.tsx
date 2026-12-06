import Link from 'next/link';
import { BookOpen, Pencil, Upload, ImagePlus, Eye } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { DetailButton } from '@/components/admin/DetailButton';
import { FileUploader } from '@/components/admin/FileUploader';
import { CoverUploader } from '@/components/admin/CoverUploader';
import { isBlobConfigured } from '@/lib/storage';
import { StatCard } from '@/components/admin/Charts';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { typeLabel } from '@/lib/format';
import { coverSrc } from '@/lib/media';

export const metadata = { title: 'Ebooks' };

export default async function EbooksAdmin() {
  const [{ rows }, { rows: progress }] = await Promise.all([store().list('products', { in: { type: ['ebook', 'document'] }, order: { column: 'title' } }), store().list('progress')]);
  const direct = isBlobConfigured();
  return (
    <>
      <AdminTitle title="Ebooks & documents" intro="Fichiers PDF stockés dans le bucket privé, servis uniquement aux clients autorisés via le lecteur sécurisé." action={<Link href="/admin/produits/nouveau" className="btn-primary btn-sm">Nouvel ebook</Link>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Ebooks & documents" value={String(rows.length)} />
        <StatCard label="Fichiers manquants" value={String(rows.filter((r) => !r.file_path).length)} />
        <StatCard label="Lectures en cours" value={String(progress.filter((p) => rows.some((r) => r.id === p.product_id) && p.percent < 100).length)} />
      </div>
      <DataTable headers={['Titre', 'Type', 'Pages', 'Fichier', 'Lecteurs', 'Statut']} filters={[{ value: 'ebook', label: 'Ebooks' }, { value: 'document', label: 'Documents' }]}
        rows={rows.map((p) => {
          const readers = progress.filter((x) => x.product_id === p.id);
          return {
            id: p.id, filter: p.type, search: p.title,
            cells: [<span key="t" className="flex items-center gap-3 font-medium"><span className="h-11 w-8 shrink-0 overflow-hidden rounded-[3px]"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="h-full w-full" /></span>{p.title}</span>,
              typeLabel[p.type], p.pages ?? '—', p.file_path ? <span key="f" className="font-mono text-xs">{p.file_name ?? p.file_path}</span> : <span key="f" className="badge-ink">Manquant</span>,
              <span key="r" className="tabular">{readers.length} · moy. {readers.length ? Math.round(readers.reduce((s, x) => s + x.percent, 0) / readers.length) : 0} %</span>, <StatusBadge key="s" status={p.status} />],
            actions: <>
              <DetailButton title={`Couverture — ${p.title}`} label={<><ImagePlus size={15} />Couverture</>} size="md"><CoverUploader product={{ id: p.id, title: p.title, type: p.type, cover_variant: p.cover_variant }} image={coverSrc(p)} direct={direct} /></DetailButton>
              <DetailButton title={`Extrait — ${p.title}`} label={<><Eye size={15} />Extrait</>} size="md"><FileUploader kind="preview" productType={p.type} productId={p.id} current={p.preview_path ? 'Extrait en ligne' : null} accept=".pdf,application/pdf" direct={direct} /></DetailButton>
              <DetailButton title={`Fichier — ${p.title}`} label={<><Upload size={15} />Fichier</>} size="md"><FileUploader productId={p.id} current={p.file_name ?? p.file_path} accept=".pdf,application/pdf" direct={direct} /></DetailButton>
              {p.file_path && <Link href={`/lecteur/ebook/${p.id}`} target="_blank" className="btn-ghost h-8 w-8 p-0" aria-label="Ouvrir dans le lecteur"><BookOpen size={15} /></Link>}
              <Link href={`/admin/produits/${p.id}`} className="btn-ghost h-8 w-8 p-0" aria-label="Modifier"><Pencil size={15} /></Link>
            </>,
          };
        })} />
    </>
  );
}
