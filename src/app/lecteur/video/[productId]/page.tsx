import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { hasAccess } from '@/lib/access';
import { store } from '@/lib/store';
import { VideoPlayer } from '@/components/readers/VideoPlayer';
import { coverSrc } from '@/lib/media';
import { Locked, ReaderTopBar } from '@/components/readers/ReaderChrome';

export const metadata = { title: 'Formation', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function VideoReader({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const user = await requireUser(`/lecteur/video/${productId}`);
  const product = await store().get('products', productId);
  if (!product || product.type !== 'course') notFound();
  if (!(await hasAccess(user, productId))) return <><ReaderTopBar title={product.title} subtitle="Accès requis" /><Locked slug={product.slug} title={product.title} /></>;
  const progress = await store().findOne('progress', { user_id: user.id, product_id: productId });
  const chapters = product.video_chapters.length ? product.video_chapters : [{ title: product.title, start: 0 }];
  return (
    <>
      <ReaderTopBar title={product.title} subtitle={`Formation · ${product.duration ?? ''} · ${product.level ?? ''}`} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {product.file_path ? <VideoPlayer productId={product.id} title={product.title} chapters={chapters} resumeAt={Number(progress?.position) || 0} poster={coverSrc(product)} />
          : <p className="p-10 text-center text-neutral-500">Les vidéos de cette formation sont en cours de mise en ligne.</p>}
      </div>
    </>
  );
}
