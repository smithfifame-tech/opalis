import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Package, ShoppingBag, Star } from 'lucide-react';
import { Breadcrumb } from '@/components/ui/Basics';
import { ProductCard } from '@/components/product/ProductCard';
import { CertifiedBadge, ShopAvatar } from '@/components/engage/ShopAvatar';
import { ShareButton } from '@/components/engage/ShareButton';
import { getSellerBySlug } from '@/lib/marketplace';
import { decorate } from '@/lib/catalog';
import { store } from '@/lib/store';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await getSellerBySlug((await params).slug);
  return s?.status === 'approved' ? { title: `${s.shop_name} — boutique`, description: s.bio.slice(0, 160) } : { title: 'Boutique introuvable' };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const seller = await getSellerBySlug((await params).slug);
  if (!seller || seller.status !== 'approved') notFound();
  const { rows } = await store().list('products', { eq: { seller_id: seller.id, status: 'published' }, order: { column: 'sales_count', ascending: false } });
  const products = await decorate(rows);
  const sales = rows.reduce((t, p) => t + p.sales_count, 0);
  const rated = rows.filter((p) => p.reviews_count > 0);
  const rating = rated.length ? rated.reduce((t, p) => t + p.rating, 0) / rated.length : null;
  return (
    <>
      <section className="relative overflow-hidden bg-violet-deep text-white">
        <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-violet opacity-60 blur-3xl" />
        <div className="container relative py-12 md:py-16">
          <div className="[&_*]:!text-white/70"><Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Boutiques', href: '/boutique' }, { label: seller.shop_name }]} /></div>
          <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-center">
            <div className="rounded-full bg-white p-1.5 shadow-lift"><ShopAvatar seller={seller} size={96} /></div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3"><h1 className="text-display-md text-white">{seller.shop_name}</h1><CertifiedBadge /></div>
              {seller.specialty && <p className="mt-1 text-violet-200">{seller.specialty}</p>}
              <p className="mt-4 max-w-2xl whitespace-pre-line text-white/75">{seller.bio}</p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-white/70">
            <span className="flex items-center gap-2"><Package size={16} />{rows.length} produit{rows.length > 1 ? 's' : ''}</span>
            <span className="flex items-center gap-2"><ShoppingBag size={16} />{sales.toLocaleString('fr-FR')} vente{sales > 1 ? 's' : ''}</span>
            {rating && <span className="flex items-center gap-2"><Star size={16} />{rating.toFixed(1)} / 5</span>}
            {seller.approved_at && <span>Vendeur depuis {formatDate(seller.approved_at)}</span>}
            <span className="[&_a]:!bg-white [&_a]:!text-ink [&_button]:!border-white/30 [&_button]:!text-white"><ShareButton title={`Boutique ${seller.shop_name}`} path={`/vendeurs/${seller.slug}`} price={`${rows.length} produits`} /></span>
          </div>
        </div>
      </section>
      <section className="container py-12 md:py-16">
        {products.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          : <p className="rounded-xl border border-dashed border-neutral-300 p-12 text-center text-neutral-500">Cette boutique n’a pas encore publié de produit.</p>}
      </section>
    </>
  );
}
