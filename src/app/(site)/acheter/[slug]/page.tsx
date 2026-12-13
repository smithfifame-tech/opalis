import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/catalog';
import { cartPayload } from '@/components/product/ProductCard';
import { DirectBuy } from './DirectBuy';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Paiement', robots: { index: false } };

/* Lien d'achat direct (partagé sur WhatsApp) : le produit est mis dans le panier et le client arrive au paiement. */
export default async function DirectBuyPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  return <DirectBuy product={cartPayload(p)} slug={p.slug} title={p.title} />;
}
