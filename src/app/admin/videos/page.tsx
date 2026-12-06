import Link from 'next/link';
import { ListVideo, Pencil, PlayCircle, Upload, ImagePlus, Eye } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { DetailButton } from '@/components/admin/DetailButton';
import { FileUploader } from '@/components/admin/FileUploader';
import { CoverUploader } from '@/components/admin/CoverUploader';
import { isBlobConfigured } from '@/lib/storage';
import { ChaptersEditor } from '@/components/admin/Forms';
import { StatCard } from '@/components/admin/Charts';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { saveChapters } from '../actions';
import { coverSrc } from '@/lib/media';

export const metadata = { title: 'Vidéos' };

export default async function VideosAdmin() {
  const [{ rows }, { rows: progress }] = await Promise.all([store().list('products', { eq: { type: 'course' }, order: { column: 'title' } }), store().list('progress')]);
  const direct = isBlobConfigured();
  const learners = progress.filter((p) => rows.some((r) => r.id === p.product_id));
  return (
    <>
      <AdminTitle title="Vidéos de formation" intro="Vidéos stockées en privé, lues en streaming par URL signée de courte durée. Chapitres et progression par apprenant." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Formations" value={String(rows.length)} />
        <StatCard label="Apprenants actifs" value={String(learners.length)} />
        <StatCard label="Taux d’achèvement moyen" value={`${learners.length ? Math.round(learners.reduce((s, p) => s + p.percent, 0) / learners.length) : 0} %`} />
      </div>
      <DataTable headers={['Formation', 'Durée', 'Chapitres', 'Vidéo', 'Apprenants', 'Statut']}
        rows={rows.map((p) => ({
          id: p.id, search: p.title,
          cells: [<span key="t" className="flex items-center gap-3 font-medium"><span className="h-11 w-8 shrink-0 overflow-hidden rounded-[3px]"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type="course" className="h-full w-full" /></span>{p.title}</span>,
            p.duration ?? '—', <span key="c" className="tabular">{p.video_chapters.length}</span>,
            p.file_path ? <span key="f" className="font-mono text-xs">{p.file_name ?? p.file_path}</span> : <span key="f" className="badge-ink">Manquante</span>,
            <span key="l" className="tabular">{progress.filter((x) => x.product_id === p.id).length}</span>, <StatusBadge key="s" status={p.status} />],
          actions: <>
            <DetailButton title={`Couverture — ${p.title}`} label={<><ImagePlus size={15} />Couverture</>} size="md"><CoverUploader product={{ id: p.id, title: p.title, type: p.type, cover_variant: p.cover_variant }} image={coverSrc(p)} direct={direct} /></DetailButton>
            <DetailButton title={`Bande-annonce — ${p.title}`} label={<><Eye size={15} />Bande-annonce</>} size="md"><FileUploader kind="preview" productType="course" productId={p.id} current={p.preview_path ? 'Bande-annonce en ligne' : null} accept="video/mp4,video/webm,video/quicktime" direct={direct} /></DetailButton>
            <DetailButton title={`Vidéo — ${p.title}`} label={<><Upload size={15} />Vidéo</>} size="md"><FileUploader productId={p.id} current={p.file_name ?? p.file_path} accept="video/mp4,video/webm,video/quicktime" direct={direct} /></DetailButton>
            <DetailButton title={`Chapitres — ${p.title}`} label={<><ListVideo size={15} />Chapitres</>} size="md"><ChaptersEditor initial={p.video_chapters} action={saveChapters.bind(null, p.id)} /></DetailButton>
            {p.file_path && <Link href={`/lecteur/video/${p.id}`} target="_blank" className="btn-ghost h-8 w-8 p-0" aria-label="Lire"><PlayCircle size={15} /></Link>}
            <Link href={`/admin/produits/${p.id}`} className="btn-ghost h-8 w-8 p-0" aria-label="Modifier"><Pencil size={15} /></Link>
          </>,
        }))} />
    </>
  );
}
