import { notFound } from 'next/navigation';
import { SiteFavorites } from '@/components/site/SiteFavorites';
import { getSellerBySlug } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { siteTheme, sitePath } from '@/lib/sites';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mes favoris', robots: { index: false } };

export default async function SellerSiteFavorites({ params }: { params: Promise<{ slug: string }> }) {
  const seller = await getSellerBySlug((await params).slug);
  if (!seller || seller.status !== 'approved') notFound();
  const { rows } = await store().list('products', { eq: { seller_id: seller.id, status: 'published' }, limit: 500 });
  return <SiteFavorites base={sitePath(seller.slug)} productIds={rows.map((p) => p.id)} dark={siteTheme(seller).theme === 'dark'} />;
}
