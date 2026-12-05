import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { hasAccess } from '@/lib/access';
import { store } from '@/lib/store';
import { PdfReader } from '@/components/readers/PdfReader';
import { Locked, ReaderTopBar } from '@/components/readers/ReaderChrome';
import { typeLabel } from '@/lib/format';

export const metadata = { title: 'Lecteur', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function EbookReader({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const user = await requireUser(`/lecteur/ebook/${productId}`);
  const product = await store().get('products', productId);
  if (!product || product.type === 'service') notFound();
  if (!(await hasAccess(user, productId))) return <><ReaderTopBar title={product.title} subtitle="Accès requis" /><Locked slug={product.slug} title={product.title} /></>;
  const progress = await store().findOne('progress', { user_id: user.id, product_id: productId });
  return (
    <>
      <ReaderTopBar title={product.title} subtitle={`${typeLabel[product.type]} · ${product.format ?? 'PDF'}`} />
      <div className="min-h-0 flex-1">
        {product.file_path ? <PdfReader productId={product.id} title={product.title} initialPage={Number(progress?.position) || 1} watermark={user.email} />
          : <p className="p-10 text-center text-neutral-500">Le fichier de ce produit n’est pas encore disponible. Vous serez notifié(e) dès sa mise en ligne.</p>}
      </div>
    </>
  );
}
