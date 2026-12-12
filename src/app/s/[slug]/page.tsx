import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BadgeCheck, Lock, MessageCircle, Package, ShoppingBag, Star, Zap } from 'lucide-react';
import { SiteProductCard } from '@/components/site/SiteProductCard';
import { FacebookEmbed } from '@/components/seller/FacebookPage';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { BuyNowButton } from '@/components/cart/CartButtons';
import { cartPayload } from '@/components/product/ProductCard';
import { getSellerBySlug } from '@/lib/marketplace';
import { decorate } from '@/lib/catalog';
import { store } from '@/lib/store';
import { autoBannerSrc, coverSrc, shopBannerSrc } from '@/lib/media';
import { siteTheme, sitePath } from '@/lib/sites';
import { formatPrice } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function SellerSiteHome({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ type?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const seller = await getSellerBySlug(slug);
  if (!seller || seller.status !== 'approved') notFound();
  const t = siteTheme(seller);
  const dark = t.theme === 'dark';
  const base = sitePath(seller.slug);
  const { rows } = await store().list('products', { eq: { seller_id: seller.id, status: 'published' }, order: { column: 'sales_count', ascending: false }, limit: 200 });
  const all = await decorate(rows);
  const types = [...new Set(all.map((p) => p.type))];
  const products = sp.type && types.includes(sp.type as never) ? all.filter((p) => p.type === sp.type) : all;
  const featured = all.find((p) => p.id === t.site.featured_product_id) ?? null;
  const banner = shopBannerSrc(seller) ?? autoBannerSrc(seller);
  const sales = rows.reduce((s, p) => s + p.sales_count, 0);
  const rated = rows.filter((p) => p.reviews_count > 0);
  const rating = rated.length ? rated.reduce((s, p) => s + p.rating, 0) / rated.length : null;
  const reviews = t.site.show_reviews !== false && rows.length
    ? (await store().list('reviews', { in: { product_id: rows.map((p) => p.id) }, eq: { status: 'published' }, order: { column: 'created_at', ascending: false }, limit: 6 })).rows
    : [];
  const contactHref = `/compte/messages/nouveau?vendeur=${encodeURIComponent(seller.slug)}`;
  const LABEL: Record<string, string> = { ebook: 'Ebooks', course: 'Formations', document: 'Documents', service: 'Services' };
  const muted = dark ? 'text-white/65' : 'text-neutral-600';
  const card = dark ? 'border-white/10 bg-white/5' : 'border-neutral-200 bg-white';

  return (
    <>
      {/* Bannière d'accueil */}
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={banner} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[var(--brand)] opacity-80 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        </div>
        <div className="container py-20 text-white md:py-28">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur"><BadgeCheck size={14} />Vendeur certifié · paiement sécurisé</p>
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight tracking-tight md:text-6xl">{t.site.hero_title || seller.shop_name}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/85 md:text-xl">{t.site.tagline || seller.specialty || seller.bio.slice(0, 140)}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#produits" className="inline-flex h-12 items-center gap-2 rounded-md bg-white px-6 font-medium text-ink transition hover:bg-white/90">{t.site.cta_label || 'Voir les produits'} <ArrowRight size={18} /></a>
            <Link href={contactHref} className="inline-flex h-12 items-center gap-2 rounded-md border border-white/40 px-6 font-medium text-white transition hover:bg-white/10"><MessageCircle size={18} />Poser une question</Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/80">
            <span className="inline-flex items-center gap-2"><Package size={16} />{rows.length} produit{rows.length > 1 ? 's' : ''}</span>
            {sales > 0 && <span className="inline-flex items-center gap-2"><ShoppingBag size={16} />{sales.toLocaleString('fr-FR')} vente{sales > 1 ? 's' : ''}</span>}
            {rating && <span className="inline-flex items-center gap-2"><Star size={16} />{rating.toFixed(1)} / 5</span>}
          </div>
        </div>
      </section>

      {/* Produit vedette */}
      {featured && (
        <section className="container pt-14">
          <div className={`grid items-center gap-8 overflow-hidden rounded-2xl border p-6 md:grid-cols-[220px_1fr] md:p-10 ${card}`}>
            <Link href={`${base}/p/${featured.slug}`} className="mx-auto block w-44 overflow-hidden rounded-sm shadow-lift md:w-full"><ProductCover variant={featured.cover_variant} image={coverSrc(featured)} title={featured.title} type={featured.type} className="w-full" /></Link>
            <div>
              <span className="inline-block rounded-full bg-[var(--brand)] px-3 py-1 text-xs font-semibold text-[var(--on-brand)]">Produit vedette</span>
              <h2 className="mt-4 text-3xl font-semibold leading-tight">{featured.title}</h2>
              <p className={`mt-3 text-lg ${muted}`}>{featured.subtitle}</p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span className="text-2xl font-semibold tabular">{formatPrice(featured.finalPrice)}</span>
                <BuyNowButton product={cartPayload(featured)} className="!bg-[var(--brand)] !text-[var(--on-brand)]" />
                <Link href={`${base}/p/${featured.slug}`} className="underline opacity-80">Voir le détail</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Catalogue */}
      <section id="produits" className="container scroll-mt-20 pt-16">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><h2 className="text-3xl font-semibold tracking-tight">Nos produits</h2><p className={`mt-2 ${muted}`}>Payez en Mobile Money, recevez votre accès immédiatement.</p></div>
          {types.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <Link href={`${base}#produits`} scroll={false} className={`rounded-full border px-4 py-1.5 text-sm ${!sp.type ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]' : dark ? 'border-white/20' : 'border-neutral-300'}`}>Tout</Link>
              {types.map((ty) => <Link key={ty} href={`${base}?type=${ty}#produits`} scroll={false} className={`rounded-full border px-4 py-1.5 text-sm ${sp.type === ty ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]' : dark ? 'border-white/20' : 'border-neutral-300'}`}>{LABEL[ty] ?? ty}</Link>)}
            </div>
          )}
        </div>
        {products.length
          ? <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((p) => <SiteProductCard key={p.id} p={p} base={base} dark={dark} />)}</div>
          : <p className={`mt-8 rounded-xl border border-dashed p-12 text-center ${muted} ${dark ? 'border-white/20' : 'border-neutral-300'}`}>Les premiers produits arrivent bientôt.</p>}
      </section>

      {/* Confiance */}
      <section className="container pt-16">
        <div className="grid gap-4 md:grid-cols-3">
          {[[Lock, 'Paiement sécurisé', 'MTN MoMo, Moov Money ou Celtiis Cash, vérifié avant toute livraison.'], [Zap, 'Accès immédiat', 'Votre produit s’ouvre dès la confirmation du paiement.'], [MessageCircle, 'Vendeur joignable', 'Une question ? Écrivez-nous, nous répondons ici.']].map(([I, ti, d]) => {
            const Icon = I as typeof Lock;
            return <div key={ti as string} className={`flex gap-4 rounded-xl border p-5 ${card}`}><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-[var(--on-brand)]"><Icon size={18} /></span><div><p className="font-semibold">{ti as string}</p><p className={`mt-1 text-sm ${muted}`}>{d as string}</p></div></div>;
          })}
        </div>
      </section>

      {/* Avis */}
      {reviews.length > 0 && (
        <section className="container pt-16">
          <h2 className="text-3xl font-semibold tracking-tight">Ce qu’en disent nos clients</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className={`rounded-xl border p-6 ${card}`}>
                <p className="text-[var(--brand)]">{'★'.repeat(Math.round(r.rating))}<span className="opacity-30">{'★'.repeat(5 - Math.round(r.rating))}</span></p>
                {r.title && <p className="mt-3 font-semibold">{r.title}</p>}
                <blockquote className={`mt-2 text-[15px] leading-relaxed ${muted}`}>« {r.body} »</blockquote>
                <figcaption className="mt-4 text-sm font-medium">{r.author}{r.verified && <span className="ml-2 text-xs opacity-60">achat vérifié</span>}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* À propos + Facebook */}
      <section id="a-propos" className={`container scroll-mt-20 pt-16 ${seller.facebook_page_url ? 'grid gap-10 lg:grid-cols-[1fr_380px]' : ''}`}>
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">À propos</h2>
          <div className={`mt-5 max-w-3xl space-y-4 whitespace-pre-line text-[17px] leading-relaxed ${muted}`}>{t.site.about || seller.bio}</div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={contactHref} className="inline-flex h-11 items-center gap-2 rounded-md bg-[var(--brand)] px-5 font-medium text-[var(--on-brand)] hover:opacity-90"><MessageCircle size={17} />Nous écrire</Link>
            {t.site.whatsapp && <a href={`https://wa.me/${t.site.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className={`inline-flex h-11 items-center gap-2 rounded-md border px-5 font-medium ${dark ? 'border-white/25' : 'border-neutral-300'}`}>WhatsApp</a>}
          </div>
        </div>
        {seller.facebook_page_url && <FacebookEmbed url={seller.facebook_page_url} name={seller.facebook_page_name ?? seller.shop_name} height={480} />}
      </section>
    </>
  );
}
