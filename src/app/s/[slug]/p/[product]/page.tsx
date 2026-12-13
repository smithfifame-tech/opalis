import { FlashCountdown } from '@/components/product/FlashCountdown';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BadgeCheck, Check, Lock, MessageCircle, Zap } from 'lucide-react';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { FavoriteButton } from '@/components/engage/FavoriteButton';
import { PreviewButton } from '@/components/engage/PreviewButton';
import { AddToCartButton, BuyNowButton } from '@/components/cart/CartButtons';
import { cartPayload } from '@/components/product/ProductCard';
import { SiteProductCard, gridFor } from '@/components/site/SiteProductCard';
import { Accordion } from '@/components/ui/Interactive';
import { getSellerBySlug } from '@/lib/marketplace';
import { decorate, getReviews } from '@/lib/catalog';
import { store } from '@/lib/store';
import { coverSrc } from '@/lib/media';
import { siteTheme, sitePath } from '@/lib/sites';
import { formatPrice, typeLabel } from '@/lib/format';
import { siteUrl } from '@/lib/settings';

export const dynamic = 'force-dynamic';

async function load(slug: string, productSlug: string) {
  const seller = await getSellerBySlug(slug);
  if (!seller || seller.status !== 'approved') return null;
  const raw = await store().findOne('products', { slug: productSlug.slice(0, 160) });
  if (!raw || raw.seller_id !== seller.id || raw.status !== 'published') return null;
  const [p] = await decorate([raw]);
  return { seller, p };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; product: string }> }): Promise<Metadata> {
  const { slug, product } = await params;
  const d = await load(slug, product);
  if (!d) return { title: 'Produit introuvable' };
  const img = coverSrc(d.p);
  return { title: d.p.title, description: d.p.subtitle, openGraph: { title: d.p.title, description: d.p.subtitle, ...(img ? { images: [{ url: img.startsWith('http') ? img : `${siteUrl()}${img}` }] } : {}) }, alternates: { canonical: `${siteUrl()}/produit/${d.p.slug}` } };
}

export default async function SellerSiteProduct({ params }: { params: Promise<{ slug: string; product: string }> }) {
  const { slug, product } = await params;
  const d = await load(slug, product);
  if (!d) notFound();
  const { seller, p } = d;
  const t = siteTheme(seller);
  const base = sitePath(seller.slug);
  const muted = 'tpl-muted';
  const card = 'tpl-card';
  const [reviews, { rows: others }] = await Promise.all([
    getReviews(p.id),
    store().list('products', { eq: { seller_id: seller.id, status: 'published' }, neq: { id: p.id }, order: { column: 'sales_count', ascending: false }, limit: 4 }),
  ]);
  const more = await decorate(others);
  const contactHref = `/compte/messages/nouveau?vendeur=${encodeURIComponent(seller.slug)}&produit=${encodeURIComponent(p.slug)}`;
  const specs = [p.format && ['Format', p.format], p.pages && ['Pages', String(p.pages)], p.duration && ['Durée', p.duration], p.level && ['Niveau', p.level], p.delivery_days && ['Délai', `${p.delivery_days} jours ouvrés`], ['Langue', p.language]].filter(Boolean) as [string, string][];

  return (
    <div className="container py-10 md:py-14">
      <Link href={`${base}#produits`} className="inline-flex items-center gap-2 text-sm opacity-70 hover:opacity-100"><ArrowLeft size={16} />Tous les produits</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div className="relative">
          <div className="rounded-[var(--radius)] bg-[var(--soft)] p-8 md:p-12">
            <div className="mx-auto w-full max-w-sm overflow-hidden rounded-sm shadow-lift"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="w-full" /></div>
          </div>
          {p.preview_path && <div className="mt-4 flex justify-center"><PreviewButton productId={p.id} title={p.title} type={p.type} poster={coverSrc(p)} /></div>}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <span className="inline-block rounded-full bg-[var(--brand)] px-3 py-1 text-xs font-semibold text-[var(--on-brand)]">{typeLabel[p.type]}</span>
          {p.promoPercent && p.promoEndsAt ? <FlashCountdown endsAt={p.promoEndsAt} percent={p.promoPercent} flash={p.flash} className="ml-2 mt-3 !rounded-[var(--btn-radius)]" /> : null}
          <h1 className="tpl-title mt-4 text-3xl md:text-5xl">{p.title}</h1>
          <p className={`mt-3 text-lg ${muted}`}>{p.subtitle}</p>
          {p.reviews_count > 0 && <p className="mt-3 text-sm"><span className="text-[var(--brand)]">★</span> {p.rating.toFixed(1)} / 5 ({p.reviews_count} avis)</p>}
          <div className={`mt-7 p-6 ${card}`}>
            <div className="flex items-end gap-3"><span className="text-3xl font-semibold tabular">{formatPrice(p.finalPrice)}</span>{p.compareAt && <span className="pb-1 line-through opacity-50">{formatPrice(p.compareAt)}</span>}</div>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <BuyNowButton product={cartPayload(p)} className="!rounded-[var(--btn-radius)] !bg-[var(--brand)] !text-[var(--on-brand)] hover:brightness-110" />
              <AddToCartButton product={cartPayload(p)} className={`!rounded-[var(--btn-radius)] !border-[var(--line)] !bg-transparent !text-[var(--ink)]`} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <FavoriteButton variant="button" className="!h-10 !px-4 !text-sm" product={{ id: p.id, slug: p.slug, title: p.title, type: p.type, price: p.finalPrice, coverVariant: p.cover_variant, coverImage: coverSrc(p) }} />
              <Link href={contactHref} className="inline-flex items-center gap-2 text-sm underline opacity-80 hover:opacity-100"><MessageCircle size={15} />Poser une question</Link>
            </div>
            <ul className={`mt-5 space-y-2 border-t border-[var(--line)] pt-5 text-sm ${muted}`}>
              <li className="flex gap-2"><Lock size={16} className="shrink-0 text-[var(--brand)]" />Paiement Mobile Money sécurisé</li>
              <li className="flex gap-2"><Zap size={16} className="shrink-0 text-[var(--brand)]" />Accès immédiat après paiement</li>
              <li className="flex gap-2"><BadgeCheck size={16} className="shrink-0 text-[var(--brand)]" />Vendeur certifié par OPALIS</li>
            </ul>
          </div>
          {specs.length > 0 && <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">{specs.map(([k, v]) => <div key={k} className={`p-3 ${card}`}><dt className="opacity-60">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>}
        </div>
      </div>

      <section className="mt-16 max-w-3xl">
        <h2 className="tpl-title text-2xl md:text-3xl">Description</h2>
        <div className={`mt-4 space-y-4 whitespace-pre-line text-[17px] leading-relaxed ${muted}`}>{p.description}</div>
        {p.features.length > 0 && <ul className="mt-8 grid gap-3 sm:grid-cols-2">{p.features.map((f) => <li key={f} className={`flex gap-3 p-4 text-sm ${card}`}><Check size={18} className="shrink-0 text-[var(--brand)]" />{f}</li>)}</ul>}
        {p.includes.length > 0 && <><h3 className="mt-10 text-xl font-semibold">Ce qui est inclus</h3><ul className="mt-4 space-y-2">{p.includes.map((i) => <li key={i} className="flex gap-3"><BadgeCheck size={18} className="shrink-0 text-[var(--brand)]" />{i}</li>)}</ul></>}
        {p.faq.length > 0 && <><h3 className="mt-10 text-xl font-semibold">Questions fréquentes</h3><div className="mt-4"><Accordion items={p.faq.map((f) => ({ q: f.q, a: f.a }))} /></div></>}
      </section>

      {reviews.length > 0 && (
        <section className="mt-16">
          <h2 className="tpl-title text-2xl md:text-3xl">Avis clients</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">{reviews.slice(0, 6).map((r) => (
            <figure key={r.id} className={`p-5 ${card}`}><p className="text-[var(--brand)]">{'★'.repeat(Math.round(r.rating))}</p>{r.title && <p className="mt-2 font-semibold">{r.title}</p>}<blockquote className={`mt-1 text-sm ${muted}`}>{r.body}</blockquote><figcaption className="mt-3 text-sm font-medium">{r.author}</figcaption></figure>
          ))}</div>
        </section>
      )}

      {more.length > 0 && (
        <section className="mt-16">
          <h2 className="tpl-title text-2xl md:text-3xl">Vous aimerez aussi</h2>
          <div className={`mt-6 ${gridFor(t.tpl.cards)}`}>{more.map((x) => <SiteProductCard key={x.id} p={x} base={base} variant={t.tpl.cards} />)}</div>
        </section>
      )}
    </div>
  );
}
