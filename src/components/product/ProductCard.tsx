import Link from 'next/link';
import { Clock, FileText, PlayCircle, BarChart3, Sparkles } from 'lucide-react';
import { ProductCover } from '../illustrations/ProductCover';
import { Price, Rating } from '../ui/Basics';
import { AddToCartButton } from '../cart/CartButtons';
import { typeLabel } from '@/lib/format';
import type { ProductView } from '@/lib/catalog';
import { coverSrc } from '@/lib/media';
import { FavoriteButton } from '../engage/FavoriteButton';

export const cartPayload = (p: ProductView) => ({ productId: p.id, slug: p.slug, title: p.title, type: p.type, price: p.finalPrice, coverVariant: p.cover_variant, coverImage: coverSrc(p) });

export function ProductCard({ p, priority = false, hideFavorite = false }: { p: ProductView; priority?: boolean; hideFavorite?: boolean }) {
  const meta = p.type === 'course' ? [PlayCircle, p.duration] : p.type === 'service' ? [Clock, p.delivery_days ? `${p.delivery_days} jours` : null] : [FileText, p.pages ? `${p.pages} pages` : p.format];
  const Icon = meta[0] as typeof Clock;
  return (
    <article className="spotlight group card card-hover relative flex flex-col overflow-hidden" data-priority={priority || undefined}>
      {!hideFavorite && <FavoriteButton product={{ id: p.id, slug: p.slug, title: p.title, type: p.type, price: p.finalPrice, coverVariant: p.cover_variant, coverImage: coverSrc(p) }} className="absolute right-3 top-3 z-10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 [&[aria-pressed=true]]:opacity-100" />}
      <Link href={`/produit/${p.slug}`} className="relative block overflow-hidden bg-violet-50 p-6 pb-0" aria-label={p.title}>
        <div className="mx-auto aspect-[3/4] w-[72%] overflow-hidden rounded-t-sm shadow-[0_18px_40px_-18px_rgba(53,18,105,.55)] transition-transform duration-500 group-hover:-translate-y-1.5 group-hover:scale-[1.02]">
          <ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="h-full w-full" />
        </div>
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <span className="badge bg-white text-ink shadow-soft">{typeLabel[p.type]}</span>
          {p.sponsored && <span className="badge gap-1 bg-violet text-white shadow-soft" title="Produit mis en avant par son vendeur"><Sparkles size={11} />À la une</span>}
          {p.promoPercent ? <span className="badge-solid">{p.flash ? 'Flash ' : ''}-{p.promoPercent} %</span> : p.badge ? <span className="badge-ink">{p.badge}</span> : null}
        </div>
        {p.preview_path && <span className="absolute bottom-3 right-3 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">{p.type === 'course' ? '▶ Bande-annonce' : 'Extrait gratuit'}</span>}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span className="flex min-w-0 items-center gap-1.5">{p.sellerName ? <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.sellerLogo ? <img src={p.sellerLogo} alt="" loading="lazy" className="h-4 w-4 shrink-0 rounded-full object-cover" /> : null}
            <span className="truncate">par <span className="font-medium text-violet-deep">{p.sellerName}</span></span></> : <span className="truncate">{p.categoryName}</span>}</span>
          {meta[1] && <span className="inline-flex shrink-0 items-center gap-1"><Icon size={13} />{meta[1] as string}</span>}
        </div>
        <h3 className="mt-2 text-[17px] font-semibold leading-snug text-ink"><Link href={`/produit/${p.slug}`} className="hover:text-violet-deep">{p.title}</Link></h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-neutral-600">{p.subtitle}</p>
        <div className="mt-3 flex items-center gap-3"><Rating value={p.rating} count={p.reviews_count} size={12} />
          {p.level && <span className="inline-flex items-center gap-1 text-xs text-neutral-500"><BarChart3 size={12} />{p.level}</span>}</div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <Price value={p.finalPrice} compareAt={p.compareAt} />
          <AddToCartButton product={cartPayload(p)} compact label="Acheter" />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, cols = 3, hideFavorite = false }: { products: ProductView[]; cols?: 3 | 4; hideFavorite?: boolean }) {
  return (
    <div className={`grid gap-5 sm:grid-cols-2 ${cols === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
      {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 3} hideFavorite={hideFavorite} />)}
    </div>
  );
}
