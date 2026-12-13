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
import type { CardStyle } from '@/lib/site-templates';

/** Nombre de colonnes adapté à chaque style de carte. */
export const gridFor = (v: CardStyle) =>
  v === 'row' ? 'grid gap-x-10 md:grid-cols-2' : v === 'overlay' || v === 'tile' ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3' : 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

/** Carte produit aux couleurs et au style du modèle choisi par le vendeur. */
export function SiteProductCard({ p, base, variant = 'shelf' }: { p: ProductView; base: string; variant?: CardStyle; dark?: boolean }) {
  const meta = p.type === 'course' ? [PlayCircle, p.duration] : p.type === 'service' ? [Clock, p.delivery_days ? `${p.delivery_days} jours` : null] : [FileText, p.pages ? `${p.pages} pages` : p.format];
  const Icon = meta[0] as typeof Clock;
  const href = `${base}/p/${p.slug}`;
  const fav = <FavoriteButton product={{ id: p.id, slug: p.slug, title: p.title, type: p.type, price: p.finalPrice, coverVariant: p.cover_variant, coverImage: coverSrc(p) }} className="absolute right-3 top-3 z-10" />;
  const cover = (cls: string) => <ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className={cls} />;
  const price = (cls = 'text-lg') => (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 font-semibold tabular ${cls}`}><span className="whitespace-nowrap">{formatPrice(p.finalPrice)}</span>{p.compareAt ? <span className="whitespace-nowrap text-sm font-normal line-through opacity-50">{formatPrice(p.compareAt)}</span> : null}</span>
  );
  const buy = (cls = '') => <AddToCartButton product={cartPayload(p)} compact label="Acheter" className={`!rounded-[var(--btn-radius)] !bg-[var(--brand)] !text-[var(--on-brand)] hover:brightness-110 ${cls}`} />;
  const metaLine = meta[1] ? <span className="inline-flex items-center gap-1 text-xs opacity-60"><Icon size={13} />{meta[1] as string}</span> : null;

  if (variant === 'row') {
    return (
      <article className="group relative grid grid-cols-[88px_1fr] gap-5 border-b border-[var(--line)] py-6 sm:grid-cols-[108px_1fr]">
        <Link href={href} className="block overflow-hidden rounded-[min(var(--radius),8px)] shadow-[0_14px_30px_-16px_rgba(0,0,0,.55)] transition-transform duration-500 group-hover:-translate-y-1" aria-label={p.title}>{cover('w-full')}</Link>
        <div className="flex min-w-0 flex-col">
          <p className="text-xs font-medium text-[var(--brand)]">{typeLabel[p.type]}</p>
          <h3 className="tpl-title mt-1 text-xl"><Link href={href} className="hover:text-[var(--brand)]">{p.title}</Link></h3>
          <p className="tpl-muted mt-1.5 line-clamp-2 text-sm leading-relaxed">{p.subtitle}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">{price()}{buy()}</div>
        </div>
      </article>
    );
  }

  if (variant === 'overlay') {
    return (
      <article className="group relative isolate overflow-hidden rounded-[var(--radius)] bg-[var(--surface)] shadow-[0_24px_60px_-30px_rgba(0,0,0,.7)]">
        {fav}
        <Link href={href} className="block" aria-label={p.title}>{cover('w-full transition-transform duration-700 group-hover:scale-[1.04]')}</Link>
        <div className="absolute inset-x-3 bottom-3 rounded-[max(calc(var(--radius)-6px),4px)] border border-white/15 bg-[color-mix(in_srgb,var(--surface)_78%,transparent)] p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2 text-xs"><span className="font-medium text-[var(--brand)]">{typeLabel[p.type]}</span>{metaLine}</div>
          <h3 className="mt-1 line-clamp-1 font-semibold"><Link href={href}>{p.title}</Link></h3>
          <div className="mt-3 flex items-center justify-between gap-3">{price('text-base')}{buy()}</div>
        </div>
      </article>
    );
  }

  if (variant === 'tile') {
    return (
      <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius)] bg-[var(--surface)]">
        {fav}
        <Link href={href} className="relative grid place-items-center overflow-hidden bg-[var(--brand)] px-10 pb-0 pt-10" aria-label={p.title}>
          <span aria-hidden className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-[var(--on-brand)] opacity-10" />
          <div className="w-[62%] -rotate-3 overflow-hidden rounded-t-sm shadow-[0_24px_40px_-14px_rgba(0,0,0,.6)] transition-transform duration-500 group-hover:-translate-y-2 group-hover:rotate-0">{cover('w-full')}</div>
        </Link>
        <div className="flex flex-1 flex-col p-5">
          <span className="text-xs font-semibold opacity-60">{typeLabel[p.type]}</span>
          <h3 className="tpl-title mt-1 text-xl"><Link href={href} className="hover:text-[var(--brand)]">{p.title}</Link></h3>
          <div className="mt-auto flex items-end justify-between gap-3 pt-5"><span className="tpl-title text-2xl tabular">{formatPrice(p.finalPrice)}</span>{buy()}</div>
        </div>
      </article>
    );
  }

  if (variant === 'outline') {
    return (
      <article className="group relative flex flex-col border-2 border-[var(--ink)] bg-[var(--surface)] transition-[box-shadow,transform] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--brand)]" style={{ borderRadius: 'var(--radius)' }}>
        {fav}
        <Link href={href} className="block border-b-2 border-[var(--ink)] p-5" aria-label={p.title}><div className="mx-auto w-[64%]">{cover('w-full')}</div></Link>
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider opacity-70"><span>{typeLabel[p.type]}</span>{meta[1] ? <span>{meta[1] as string}</span> : null}</div>
          <h3 className="tpl-title mt-2 text-lg"><Link href={href} className="hover:underline">{p.title}</Link></h3>
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">{price()}{buy()}</div>
        </div>
      </article>
    );
  }

  if (variant === 'flat') {
    return (
      <article className="group relative flex flex-col">
        {fav}
        <Link href={href} className="block overflow-hidden rounded-[var(--radius)] bg-[var(--soft)]" aria-label={p.title}>{cover('w-full transition-transform duration-700 group-hover:scale-[1.03]')}</Link>
        <div className="flex flex-1 flex-col pt-4">
          <div className="flex items-center gap-3 text-xs"><span className="font-medium text-[var(--brand)]">{typeLabel[p.type]}</span>{metaLine}</div>
          <h3 className="tpl-title mt-1.5 text-lg"><Link href={href} className="hover:text-[var(--brand)]">{p.title}</Link></h3>
          {p.reviews_count > 0 && <div className="mt-2"><Rating value={p.rating} count={p.reviews_count} size={12} /></div>}
          <div className="mt-auto flex items-center justify-between gap-3 pt-4">{price()}{buy()}</div>
        </div>
      </article>
    );
  }

  return (
    <article className="tpl-card group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      {fav}
      <Link href={href} className="relative block overflow-hidden bg-[var(--soft)] p-6 pb-0" aria-label={p.title}>
        <div className="mx-auto aspect-[3/4] w-[70%] overflow-hidden rounded-t-sm shadow-[0_18px_40px_-18px_rgba(0,0,0,.5)] transition-transform duration-500 group-hover:-translate-y-1.5">{cover('h-full w-full')}</div>
        <span className="absolute left-4 top-4 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-ink shadow-soft">{typeLabel[p.type]}</span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        {metaLine}
        <h3 className="tpl-title mt-1.5 text-[17px] !leading-snug"><Link href={href} className="hover:text-[var(--brand)]">{p.title}</Link></h3>
        <p className="tpl-muted mt-1.5 line-clamp-2 text-sm leading-relaxed">{p.subtitle}</p>
        {p.reviews_count > 0 && <div className="mt-3"><Rating value={p.rating} count={p.reviews_count} size={12} /></div>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">{price()}{buy()}</div>
      </div>
    </article>
  );
}
