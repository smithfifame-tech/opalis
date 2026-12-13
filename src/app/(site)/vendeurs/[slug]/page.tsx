import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Globe, MessageCircle, Package, ShoppingBag, Star } from 'lucide-react';
import Link from 'next/link';
import { FacebookEmbed, FollowOnFacebook } from '@/components/seller/FacebookPage';
import { Breadcrumb } from '@/components/ui/Basics';
import { ProductCard } from '@/components/product/ProductCard';
import { CertifiedBadge, ShopAvatar } from '@/components/engage/ShopAvatar';
import { ShareButton } from '@/components/engage/ShareButton';
import { getSellerBySlug } from '@/lib/marketplace';
import { decorate } from '@/lib/catalog';
import { store } from '@/lib/store';
import { formatDate } from '@/lib/format';
import { autoBannerSrc, shopBannerSrc } from '@/lib/media';
import { siteUrl } from '@/lib/settings';
import { sellerPages } from '@/lib/social-pages';
import { NetworkLogo } from '@/components/social/NetworkLogo';
import { WhatsAppIcon } from '@/components/share/WhatsAppIcon';
import { networkInfo } from '@/lib/social';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await getSellerBySlug((await params).slug);
  if (s?.status !== 'approved') return { title: 'Boutique introuvable' };
  // Aperçu des liens partagés (WhatsApp, Facebook) : la couverture de la boutique, sinon la couverture automatique
  const b = shopBannerSrc(s);
  const image = b ? `${siteUrl()}${b}` : autoBannerSrc(s);
  return { title: `${s.shop_name} — boutique`, description: s.bio.slice(0, 160), openGraph: { title: s.shop_name, description: s.bio.slice(0, 160), images: [{ url: image, width: 1600, height: 500 }] } };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const seller = await getSellerBySlug((await params).slug);
  if (!seller || seller.status !== 'approved') notFound();
  const { rows } = await store().list('products', { eq: { seller_id: seller.id, status: 'published' }, order: { column: 'sales_count', ascending: false } });
  const [products, socials] = await Promise.all([decorate(rows), sellerPages(seller.id, seller.user_id).catch(() => [])]);
  const banner = shopBannerSrc(seller);
  const sales = rows.reduce((t, p) => t + p.sales_count, 0);
  const rated = rows.filter((p) => p.reviews_count > 0);
  const rating = rated.length ? rated.reduce((t, p) => t + p.rating, 0) / rated.length : null;
  return (
    <>
      <section className="relative isolate overflow-hidden bg-violet-deep text-white">
        <div aria-hidden className="absolute inset-0 -z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={banner ?? autoBannerSrc(seller)} alt="" className={`h-full w-full object-cover ${banner ? '' : 'grayscale'}`} />
          <div className={`absolute inset-0 ${banner ? 'bg-gradient-to-t from-violet-deep via-violet-deep/75 to-ink/30' : 'bg-violet-deep/85 mix-blend-multiply'}`} />
          <div className="absolute inset-0 bg-gradient-to-t from-violet-deep/90 via-transparent to-transparent" />
        </div>
        <div className="container relative pb-12 pt-10 md:pb-16 md:pt-14">
          <div className="[&_*]:!text-white/70"><Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Boutiques', href: '/vendeurs' }, { label: seller.shop_name }]} /></div>
          <div className="mt-24 flex flex-col gap-6 md:mt-32 md:flex-row md:items-end">
            <div className="w-fit rounded-full bg-white p-1.5 shadow-lift"><ShopAvatar seller={seller} size={112} /></div>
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
            <Link href={`/s/${seller.slug}`} className="btn-white btn-sm"><Globe size={15} />Visiter son site</Link>
            <Link href={`/compte/messages/nouveau?vendeur=${encodeURIComponent(seller.slug)}`} className="btn btn-sm border border-white/30 text-white hover:bg-white/10"><MessageCircle size={15} />Contacter le vendeur</Link>
            {seller.whatsapp && <a href={`https://wa.me/${seller.whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent(`Bonjour ${seller.shop_name}, je viens de votre boutique OPALIS.`)}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white hover:bg-[#1ebe5a]"><WhatsAppIcon size={15} />WhatsApp</a>}
            {socials.length > 0
              ? <span className="flex items-center gap-1.5">{socials.map((p) => <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer nofollow" title={`${networkInfo(p.network)?.name} — ${p.handle}`} className="transition hover:-translate-y-0.5"><NetworkLogo network={p.network} size={34} rounded="rounded-full" /></a>)}</span>
              : seller.facebook_page_url && <FollowOnFacebook url={seller.facebook_page_url} className="btn btn-sm border border-white/30 text-white hover:bg-white/10" />}
            <span className="[&_a]:!bg-white [&_a]:!text-ink [&_button]:!border-white/30 [&_button]:!text-white"><ShareButton title={`Boutique ${seller.shop_name}`} path={`/vendeurs/${seller.slug}`} price={`${rows.length} produits`} /></span>
          </div>
        </div>
      </section>
      <section className={`container py-12 md:py-16 ${seller.facebook_page_url ? 'grid gap-8 lg:grid-cols-[1fr_340px] [&>*]:min-w-0' : ''}`}>
        {products.length ? <div className={`grid gap-5 sm:grid-cols-2 ${seller.facebook_page_url ? 'xl:grid-cols-3' : 'lg:grid-cols-3 xl:grid-cols-4'}`}>{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          : <p className="rounded-xl border border-dashed border-neutral-300 p-12 text-center text-neutral-500">Cette boutique n’a pas encore publié de produit.</p>}
        {seller.facebook_page_url && (
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-neutral-500">Sur Facebook</h2>
            <FacebookEmbed url={seller.facebook_page_url} name={seller.facebook_page_name ?? seller.shop_name} height={520} />
          </aside>
        )}
      </section>
    </>
  );
}
