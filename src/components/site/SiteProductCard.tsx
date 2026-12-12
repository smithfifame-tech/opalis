import Link from 'next/link';
import { Clock, FileText, PlayCircle } from 'lucide-react';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { FavoriteButton } from '@/components/engage/FavoriteButton';
import { AddToCartButton } from '@/components/cart/CartButtons';
import { cartPayload } from '@/components/product/ProductCard';
import { Rating } from '@/components/ui/Basics';
import { coverSrc } from '@/lib/media';
import { formatPrice, typeLabel } from '@/lib/format';
import type { ProductView } from '@/lib/catalog';

/** Carte produit aux couleurs du vendeur (lien vers la fiche, cœur favori, achat). */
export function SiteProductCard({ p, base, dark }: { p: ProductView; base: string; dark: boolean }) {
  const meta = p.type === 'course' ? [PlayCircle, p.duration] : p.type === 'service' ? [Clock, p.delivery_days ? `${p.delivery_days} jours` : null] : [FileText, p.pages ? `${p.pages} pages` : p.format];
  const Icon = meta[0] as typeof Clock;
  const href = `${base}/p/${p.slug}`;
  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-xl border transition duration-300 hover:-translate-y-1 hover:shadow-lift ${dark ? 'border-white/10 bg-white/5' : 'border-neutral-200 bg-white'}`}>
      <FavoriteButton product={{ id: p.id, slug: p.slug, title: p.title, type: p.type, price: p.finalPrice, coverVariant: p.cover_variant, coverImage: coverSrc(p) }} className="absolute right-3 top-3 z-10" />
      <Link href={href} className="relative block overflow-hidden bg-[color-mix(in_srgb,var(--brand)_10%,transparent)] p-6 pb-0" aria-label={p.title}>
        <div className="mx-auto aspect-[3/4] w-[70%] overflow-hidden rounded-t-sm shadow-[0_18px_40px_-18px_rgba(0,0,0,.5)] transition-transform duration-500 group-hover:-translate-y-1.5">
          <ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="h-full w-full" />
        </div>
        <span className="absolute left-4 top-4 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-ink shadow-soft">{typeLabel[p.type]}</span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        {meta[1] && <span className="inline-flex items-center gap-1 text-xs opacity-60"><Icon size={13} />{meta[1] as string}</span>}
        <h3 className="mt-1.5 text-[17px] font-semibold leading-snug"><Link href={href} className="hover:text-[var(--brand)]">{p.title}</Link></h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed opacity-70">{p.subtitle}</p>
        {p.reviews_count > 0 && <div className="mt-3"><Rating value={p.rating} count={p.reviews_count} size={12} /></div>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-lg font-semibold tabular">{formatPrice(p.finalPrice)}{p.compareAt ? <span className="ml-2 text-sm font-normal line-through opacity-50">{formatPrice(p.compareAt)}</span> : null}</span>
          <AddToCartButton product={cartPayload(p)} compact label="Acheter" className="!bg-[var(--brand)] !text-[var(--on-brand)] hover:opacity-90" />
        </div>
      </div>
    </article>
  );
}
