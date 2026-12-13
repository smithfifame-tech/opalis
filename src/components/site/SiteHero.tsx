import Link from 'next/link';
import { ArrowRight, BadgeCheck, MessageCircle, Package, ShoppingBag, Star } from 'lucide-react';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { coverSrc } from '@/lib/media';
import type { ProductView } from '@/lib/catalog';
import type { SiteTemplate } from '@/lib/site-templates';

type Props = {
  tpl: SiteTemplate; title: string; tagline: string; cta: string; contactHref: string; banner: string;
  count: number; sales: number; rating: number | null; covers: ProductView[]; base: string;
};

function Stats({ count, sales, rating, className = '' }: Pick<Props, 'count' | 'sales' | 'rating'> & { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-7 gap-y-2 text-sm ${className}`}>
      <span className="inline-flex items-center gap-2"><Package size={16} />{count} produit{count > 1 ? 's' : ''}</span>
      {sales > 0 && <span className="inline-flex items-center gap-2"><ShoppingBag size={16} />{sales.toLocaleString('fr-FR')} vente{sales > 1 ? 's' : ''}</span>}
      {rating && <span className="inline-flex items-center gap-2"><Star size={16} />{rating.toFixed(1)} / 5</span>}
    </div>
  );
}

function Ctas({ cta, contactHref, ghost = '' }: { cta: string; contactHref: string; ghost?: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <a href="#produits" className="tpl-btn">{cta}<ArrowRight size={18} /></a>
      <Link href={contactHref} className={`tpl-btn-ghost ${ghost}`}><MessageCircle size={18} />Poser une question</Link>
    </div>
  );
}

const Deco = ({ d }: { d: SiteTemplate['deco'] }) => (d === 'none' ? null : <div aria-hidden className={`tpl-deco tpl-deco-${d}`} />);
// eslint-disable-next-line @next/next/no-img-element
const Img = ({ src, className }: { src: string; className: string }) => <img src={src} alt="" className={className} />;

function Fan({ covers, base }: { covers: ProductView[]; base: string }) {
  const r = ['-9deg', '0deg', '9deg'];
  const pos = ['left-0 top-10', 'left-[27%] top-0 z-10', 'left-[54%] top-10'];
  return (
    <div className="tpl-fan relative mx-auto h-[340px] w-full max-w-[460px] md:h-[420px]">
      {covers.slice(0, 3).map((p, i) => {
        const k = covers.length === 1 ? 1 : i;
        return (
          <Link key={p.id} href={`${base}/p/${p.slug}`} aria-label={p.title} style={{ ['--r' as string]: r[k] }}
            className={`absolute block ${covers.length === 1 ? 'left-[22%] top-0 w-[56%]' : `w-[46%] ${pos[k]}`}`}>
            <span className="block overflow-hidden rounded-sm shadow-[0_30px_60px_-20px_rgba(0,0,0,.55)] transition-transform duration-500 hover:-translate-y-3">
              <ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="w-full" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function SiteHero(props: Props) {
  const { tpl, title, tagline, cta, contactHref, banner, covers, base } = props;
  const badge = <p className="inline-flex items-center gap-2 text-sm font-medium"><BadgeCheck size={16} className="text-[var(--brand)]" />Vendeur certifié, paiement sécurisé</p>;
  const hero = tpl.hero === 'covers' && !covers.length ? 'split' : tpl.hero;

  if (hero === 'banner') {
    return (
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10">
          <Img src={banner} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[var(--brand)] opacity-75 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
        </div>
        <Deco d={tpl.deco} />
        <div className="container py-20 text-white md:py-32">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur"><BadgeCheck size={14} />Vendeur certifié, paiement sécurisé</p>
          <h1 className="tpl-title mt-5 max-w-3xl text-4xl md:text-6xl lg:text-7xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/85 md:text-xl">{tagline}</p>
          <div className="mt-9"><Ctas cta={cta} contactHref={contactHref} ghost="text-white" /></div>
          <Stats {...props} className="mt-10 text-white/80" />
        </div>
      </section>
    );
  }

  if (hero === 'split' || hero === 'covers') {
    return (
      <section className="relative isolate overflow-hidden">
        <Deco d={tpl.deco} />
        <div className="container grid items-center gap-12 py-14 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:py-24">
          <div>
            {badge}
            <h1 className="tpl-title mt-5 text-4xl md:text-6xl">{title}</h1>
            <p className="tpl-muted mt-5 max-w-xl text-lg md:text-xl">{tagline}</p>
            <div className="mt-9"><Ctas cta={cta} contactHref={contactHref} /></div>
            <Stats {...props} className="tpl-muted mt-10" />
          </div>
          {hero === 'covers'
            ? <Fan covers={covers} base={base} />
            : (
              <div className="relative">
                <div className="overflow-hidden rounded-[var(--radius)] shadow-[0_40px_80px_-40px_rgba(0,0,0,.55)]"><Img src={banner} className="aspect-[4/5] w-full object-cover md:aspect-[5/6]" /></div>
                <div className="tpl-card absolute -bottom-5 left-5 flex items-center gap-3 px-4 py-3 shadow-lift md:-left-8">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand)] text-[var(--on-brand)]"><ShoppingBag size={18} /></span>
                  <span className="text-sm"><strong className="block">Accès immédiat</strong><span className="tpl-muted">après paiement Mobile Money</span></span>
                </div>
              </div>
            )}
        </div>
      </section>
    );
  }

  if (hero === 'centered') {
    return (
      <section className="relative isolate overflow-hidden">
        <Deco d={tpl.deco} />
        <div className="container flex flex-col items-center py-20 text-center md:py-32">
          {badge}
          <h1 className="tpl-title mt-6 max-w-4xl text-[clamp(2.6rem,8vw,5.5rem)]">{title}</h1>
          <p className="tpl-muted mt-6 max-w-2xl text-lg md:text-xl">{tagline}</p>
          <div className="mt-10 flex justify-center"><Ctas cta={cta} contactHref={contactHref} /></div>
          <Stats {...props} className="tpl-muted mt-10 justify-center" />
        </div>
      </section>
    );
  }

  if (hero === 'editorial') {
    return (
      <section className="relative isolate">
        <Deco d={tpl.deco} />
        <div className="container pt-10 md:pt-14">
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--line)] py-2.5 text-xs font-medium uppercase tracking-[0.14em]">
            <span>Édition {new Date().getFullYear()}</span><Stats {...props} className="!text-xs !gap-x-5" />
          </div>
          <h1 className="tpl-title mt-8 text-[clamp(2.8rem,9vw,7.5rem)]">{title}</h1>
          <div className="mt-10 grid gap-10 border-t border-[var(--line)] pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div>
              <p className="text-xl leading-relaxed md:text-2xl">{tagline}</p>
              <div className="mt-8"><Ctas cta={cta} contactHref={contactHref} /></div>
            </div>
            <div className="overflow-hidden rounded-[var(--radius)]"><Img src={banner} className="aspect-[16/10] w-full object-cover" /></div>
          </div>
        </div>
      </section>
    );
  }

  if (hero === 'minimal') {
    return (
      <section className="container py-20 md:py-32">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr] md:items-end">
          <h1 className="tpl-title text-5xl md:text-7xl">{title}</h1>
          <div>
            <p className="tpl-muted text-lg">{tagline}</p>
            <a href="#produits" className="mt-6 inline-flex items-center gap-2 border-b-2 border-[var(--brand)] pb-1 font-semibold">{cta}<ArrowRight size={17} /></a>
          </div>
        </div>
        <Stats {...props} className="tpl-muted mt-16 border-t border-[var(--line)] pt-6" />
      </section>
    );
  }

  if (hero === 'poster') {
    return (
      <section className="px-3 pt-3 md:px-5 md:pt-5">
        <div className="relative isolate overflow-hidden rounded-[var(--radius)] bg-[var(--brand)] text-[var(--on-brand)]">
          <div aria-hidden className="tpl-deco tpl-deco-arcs opacity-60 mix-blend-overlay" />
          <div className="grid items-center gap-10 px-6 py-14 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:px-14 md:py-20">
            <div>
              <p className="text-sm font-semibold opacity-80">Vendeur certifié, paiement sécurisé</p>
              <h1 className="tpl-title mt-4 text-[clamp(2.6rem,7vw,6.5rem)]">{title}</h1>
              <p className="mt-6 max-w-xl text-lg opacity-90 md:text-xl">{tagline}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <a href="#produits" className="inline-flex h-12 items-center gap-2 rounded-[var(--btn-radius)] bg-[var(--on-brand)] px-6 font-semibold text-[var(--brand)] transition hover:opacity-90">{cta}<ArrowRight size={18} /></a>
                <Link href={contactHref} className="tpl-btn-ghost"><MessageCircle size={18} />Poser une question</Link>
              </div>
              <Stats {...props} className="mt-10 opacity-85" />
            </div>
            <div className="mx-auto aspect-square w-64 overflow-hidden rounded-full border-[6px] border-[color-mix(in_srgb,var(--on-brand)_30%,transparent)] md:w-full md:max-w-[380px]"><Img src={banner} className="h-full w-full object-cover" /></div>
          </div>
        </div>
      </section>
    );
  }

  // framed
  return (
    <section className="container pt-6 md:pt-10">
      <div className="relative isolate overflow-hidden rounded-[var(--radius)] border border-[var(--line)] p-2 md:p-3">
        <div className="relative overflow-hidden rounded-[max(calc(var(--radius)-6px),0px)]">
          <Img src={banner} className="h-[460px] w-full object-cover md:h-[600px]" />
          <div className="absolute inset-0 bg-gradient-to-tr from-black/50 via-transparent to-transparent" />
          <div className="tpl-card absolute inset-x-4 bottom-4 max-w-xl p-6 md:bottom-8 md:left-8 md:p-9">
            {badge}
            <h1 className="tpl-title mt-4 text-4xl md:text-5xl">{title}</h1>
            <p className="tpl-muted mt-4 text-lg">{tagline}</p>
            <div className="mt-7"><Ctas cta={cta} contactHref={contactHref} /></div>
          </div>
        </div>
      </div>
      <Stats {...props} className="tpl-muted mt-5 justify-center" />
    </section>
  );
}
