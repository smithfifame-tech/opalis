import Link from 'next/link';
import {
  ArrowRight, ArrowUpRight, BadgeCheck, CreditCard, Headphones, Lock, MessageCircle, MousePointerClick, Package, Rocket, Search,
  ShoppingBag, Sparkles, Store, Unlock, Upload, Wallet, Zap,
} from 'lucide-react';
import { HeroArt } from '@/components/illustrations/HeroArt';
import { CategoryArt } from '@/components/illustrations/Art';
import { BookMockup } from '@/components/illustrations/Mockups';
import { ProductCard, ProductGrid, cartPayload } from '@/components/product/ProductCard';
import { Rating, SectionHeading } from '@/components/ui/Basics';
import { Accordion, Carousel } from '@/components/ui/Interactive';
import { Reveal } from '@/components/ui/Reveal';
import { BuyNowButton } from '@/components/cart/CartButtons';
import { NewsletterForm } from '@/components/home/Newsletter';
import { ShopAvatar } from '@/components/engage/ShopAvatar';
import { FacebookEmbed, FacebookGlyph, FollowOnFacebook } from '@/components/seller/FacebookPage';
import { decorate, getCategories, getFaqs, getTestimonials, productsWhere, typeCounts } from '@/lib/catalog';
import { sponsoredFacebookPages, sponsoredProducts } from '@/lib/boosts';
import { marketplaceConfig } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { formatPrice, typeLabelPlural } from '@/lib/format';
import { PHOTOS, SECTION_BG } from '@/lib/photos';
import { SectionBg } from '@/components/ui/SectionBg';
import { CountUp } from '@/components/home/CountUp';
import { Tilt } from '@/components/home/Tilt';
import { Magnetic } from '@/components/motion/Effects';
import { RecentlyViewed } from '@/components/engage/Recent';
import { LogoMark } from '@/components/ui/LogoMark';
import { autoBannerSrc, coverSrc, shopBannerSrc } from '@/lib/media';
import type { Product } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Boutiques de vendeurs certifiés, classées par ventes. */
async function topShops(limit = 6) {
  const [{ rows: sellers }, { rows: prods }] = await Promise.all([
    store().list('sellers', { eq: { status: 'approved' }, limit: 200 }),
    store().list('products', { eq: { status: 'published' }, limit: 2000 }),
  ]);
  return sellers.map((s) => {
    const mine = prods.filter((p: Product) => p.seller_id === s.id);
    const rated = mine.filter((p) => p.reviews_count > 0);
    return { s, products: mine.length, sales: mine.reduce((t, p) => t + p.sales_count, 0), rating: rated.length ? rated.reduce((t, p) => t + p.rating, 0) / rated.length : null };
  }).filter((x) => x.products > 0).sort((a, b) => b.sales - a.sales || b.products - a.products).slice(0, limit);
}

export default async function HomePage() {
  const [newest, bestsellers, testimonials, faqs, counts, cats, sponsored, fbPages, shops, market] = await Promise.all([
    productsWhere({}, 8, 'created_at'), productsWhere({ bestseller: true }, 8), getTestimonials(), getFaqs(['general', 'payment']), typeCounts(), getCategories(),
    sponsoredProducts(6).then(decorate), sponsoredFacebookPages(3), topShops(6), marketplaceConfig(),
  ]);
  const top = bestsellers[0];
  const totalProducts = Object.values(counts).reduce((a, b) => a + b, 0);
  const totalSales = [...newest, ...bestsellers].reduce((t, p, i, all) => (all.findIndex((x) => x.id === p.id) === i ? t + p.sales_count : t), 0);
  const popularCats = [...cats].sort((a, b) => b.count - a.count).slice(0, 6);
  const catKinds = [
    { kind: 'ebook', href: '/boutique?type=ebook', desc: 'Guides et méthodes à lire sur tous vos écrans.' },
    { kind: 'course', href: '/formations', desc: 'Formations vidéo avec chapitres et reprise automatique.' },
    { kind: 'document', href: '/boutique?type=document', desc: 'Modèles, kits et templates prêts à l’emploi.' },
    { kind: 'service', href: '/services', desc: 'Prestations numériques réalisées par des experts.' },
  ] as const;

  return (
    <>
      {/* HERO — la place de marché */}
      <section className="relative isolate overflow-hidden">
        <div className="hero-photo absolute inset-0 -z-20" aria-hidden>
          <img src={PHOTOS.hero.src} alt="" className="h-full w-full animate-kenburns object-cover object-[70%_30%]" fetchPriority="high" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/85 via-white/80 to-white lg:bg-gradient-to-r lg:from-white lg:via-white/90 lg:to-white/25" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent to-white" />
        <div className="absolute inset-x-0 top-0 -z-10 h-[620px] grid-lines [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="container grid items-center gap-12 pb-16 pt-12 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-violet-200 bg-white/80 py-1.5 pl-2 pr-4 text-[13px] font-medium text-violet-deep shadow-soft backdrop-blur">
              <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-violet text-white"><span className="absolute inset-0 animate-ping rounded-full bg-violet opacity-40" /><Store size={11} className="relative" /></span>
              La place de marché des produits digitaux
            </p>
            <h1 className="mt-6 text-display-xl text-violet-deep">
              Achetez.<br />Vendez.<br /><span className="relative whitespace-nowrap text-violet">Tout en digital.<svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden><path d="M2 9 C 80 2, 220 2, 298 8" stroke="#6428C8" strokeWidth="3" fill="none" strokeLinecap="round" /></svg></span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-neutral-600 md:text-xl">
              Ebooks, formations, modèles et services de créateurs certifiés. Payez en Mobile Money, téléchargez tout de suite — ou ouvrez votre boutique et vendez vos propres produits.
            </p>
            <form action="/boutique" method="get" role="search" className="mt-8 flex max-w-xl items-center gap-2 rounded-xl border border-neutral-200 bg-white p-2 shadow-lift">
              <Search size={20} className="ml-2 shrink-0 text-neutral-400" />
              <label htmlFor="home-q" className="sr-only">Rechercher un produit</label>
              <input id="home-q" name="q" placeholder="Que cherchez-vous ? Ex. marketing, Excel, couture…" className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-neutral-400" />
              <button className="btn-primary h-11 shrink-0">Rechercher</button>
            </form>
            {popularCats.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-neutral-500">Populaire :</span>
                {popularCats.map((c) => <Link key={c.id} href={`/boutique?categorie=${c.slug}`} className="chip bg-white/80 backdrop-blur hover:border-violet hover:text-violet-deep">{c.name}</Link>)}
              </div>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic><Link href="/boutique" className="btn-primary btn-lg">Explorer le catalogue <ArrowRight size={18} /></Link></Magnetic>
              <Magnetic strength={0.2}><Link href="/devenir-vendeur" className="btn-outline btn-lg bg-white/70 backdrop-blur"><Store size={18} />Vendre mes produits</Link></Magnetic>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t hairline pt-8">
              {[[String(totalProducts), 'produits digitaux'], [String(Math.max(shops.length, 1)), shops.length > 1 ? 'boutiques' : 'boutique'], [`${totalSales}+`, 'ventes']].map(([v, l]) => (
                <div key={l}><dt className="sr-only">{l}</dt><dd className="text-2xl font-semibold tracking-tight text-violet-deep tabular md:text-3xl"><CountUp value={v} /></dd><p className="mt-1 text-sm text-neutral-500">{l}</p></div>
              ))}
            </dl>
          </div>
          <Tilt className="hidden sm:block"><HeroArt /></Tilt>
        </div>
      </section>

      {/* CONFIANCE */}
      <section className="border-y hairline bg-white">
        <div className="container grid grid-cols-2 divide-neutral-200 lg:grid-cols-4 lg:divide-x">
          {[
            [Lock, 'Paiement sécurisé', 'Mobile Money vérifié côté serveur'],
            [Zap, 'Accès immédiat', 'Téléchargement dès la confirmation'],
            [BadgeCheck, 'Vendeurs certifiés', 'Identité vérifiée par OPALIS'],
            [MessageCircle, 'Vendeur joignable', 'Posez vos questions sur le site'],
          ].map(([Icon, t, d], i) => {
            const I = Icon as typeof Lock;
            return (
              <div key={i} className="group flex items-start gap-4 px-2 py-7 transition-colors duration-300 hover:bg-violet-50/50 lg:px-8">
                <span className="icon-pop grid h-11 w-11 shrink-0 place-items-center rounded-md bg-violet-50 text-violet group-hover:bg-violet group-hover:text-white"><I size={20} /></span>
                <div><p className="font-semibold text-ink">{t as string}</p><p className="mt-1 text-sm text-neutral-500">{d as string}</p></div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bandeau défilant des thématiques */}
      {cats.length > 0 && (
        <section aria-label="Thématiques" className="group relative overflow-hidden border-b hairline bg-white py-5">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-white to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-white to-transparent" />
          <div className="flex w-max animate-marquee gap-10 group-hover:[animation-play-state:paused]">
            {[...cats, ...cats].map((c, i) => (
              <Link key={i} href={`/boutique?categorie=${c.slug}`} aria-hidden={i >= cats.length || undefined} tabIndex={i >= cats.length ? -1 : undefined}
                className="flex shrink-0 items-center gap-10 text-xl font-semibold tracking-tight text-neutral-300 transition-colors hover:text-violet-deep md:text-2xl">
                {c.name}<LogoMark size={18} variant="color" className="opacity-60" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* À LA UNE — produits boostés */}
      {sponsored.length > 0 && (
        <section className="relative isolate overflow-hidden bg-ink py-20 text-white md:py-24">
          <SectionBg src={SECTION_BG.sponsored} tone="dark" position="center 40%" />
          <div className="container">
            <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow text-violet-300"><Sparkles size={14} />À la une</p>
                <h2 className="mt-4 text-display-md text-white">Les produits à ne pas manquer.</h2>
                <p className="mt-3 max-w-xl text-white/65">Mis en avant cette semaine par les créateurs de la place de marché.</p>
              </div>
              <Link href="/vendeur/boosts" className="btn-white shrink-0"><Rocket size={16} />Booster mes produits</Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">{sponsored.slice(0, 3).map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </div>
        </section>
      )}

      {/* NOUVEAUTÉS */}
      {newest.length > 0 && (
        <section className="section relative isolate overflow-hidden">
          <SectionBg src={SECTION_BG.featured} tone="violet" />
          <div className="container">
            <SectionHeading eyebrow="Nouveautés" title="Fraîchement mis en vente" intro="Les derniers produits digitaux publiés par nos vendeurs."
              action={<Link href="/boutique?tri=nouveautes" className="btn-outline">Toutes les nouveautés <ArrowRight size={16} /></Link>} />
            <ProductGrid products={newest} cols={4} />
          </div>
        </section>
      )}

      {/* CATÉGORIES */}
      <section className="section relative isolate overflow-hidden border-t hairline">
        <SectionBg src={SECTION_BG.categories} />
        <div className="container">
          <SectionHeading eyebrow="Catégories" title={<>Tout ce qui se vend<br />en numérique.</>} intro="Quatre familles de produits, des centaines de thématiques."
            action={<Link href="/boutique" className="btn-outline">Tout le catalogue <ArrowRight size={16} /></Link>} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {catKinds.map((c, i) => (
              <Reveal key={c.kind} delay={i * 0.06}>
                <Link href={c.href} className="group card card-hover block overflow-hidden">
                  <div className="overflow-hidden"><CategoryArt kind={c.kind} className="w-full transition-transform duration-500 group-hover:scale-[1.04]" /></div>
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-semibold">{typeLabelPlural[c.kind]}</h3>
                      <span className="grid h-9 w-9 place-items-center rounded-full border border-neutral-200 transition-all group-hover:border-violet group-hover:bg-violet group-hover:text-white"><ArrowUpRight size={16} /></span>
                    </div>
                    <p className="mt-2 text-sm text-neutral-600">{c.desc}</p>
                    <p className="mt-4 text-xs font-medium uppercase tracking-wider text-violet">{counts[c.kind]} produits</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* MEILLEURES VENTES */}
      {top && (
        <section className="section relative isolate overflow-hidden">
          <SectionBg src={SECTION_BG.bestsellers} />
          <div className="container">
            <SectionHeading eyebrow="Meilleures ventes" title={<>Ce que tout le monde<br />achète en ce moment.</>} />
            <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center [&>*]:min-w-0">
              <Reveal>
                <div className="relative overflow-hidden rounded-xl bg-violet-deep p-7 text-white sm:p-10 md:p-14">
                  <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-violet opacity-70" />
                  <span className="relative block font-mono text-[80px] font-semibold leading-none text-white/15">01</span>
                  <div className="relative mt-2 grid grid-cols-[1fr_96px] items-end gap-5 sm:grid-cols-[1fr_140px] sm:gap-6">
                    <div>
                      <span className="badge bg-white/15 text-white">N°1 des ventes</span>
                      <h3 className="mt-4 text-3xl font-semibold leading-tight text-white">{top.title}</h3>
                      <p className="mt-3 text-white/70">{top.subtitle}</p>
                      <p className="mt-4 text-sm text-violet-200">{top.sales_count.toLocaleString('fr-FR')} ventes · note {top.rating.toFixed(1)}/5{top.sellerName ? ` · par ${top.sellerName}` : ''}</p>
                    </div>
                    <BookMockup variant={top.cover_variant} image={coverSrc(top)} title={top.title} type={top.type} />
                  </div>
                  <div className="relative mt-8 flex flex-wrap items-center gap-4">
                    <span className="text-2xl font-semibold tabular">{formatPrice(top.finalPrice)}</span>
                    <BuyNowButton product={cartPayload(top)} className="bg-white text-ink hover:bg-violet-50" />
                  </div>
                </div>
              </Reveal>
              <Carousel label="Meilleures ventes">
                {bestsellers.slice(1).map((p, i) => (
                  <div key={p.id} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[300px]">
                    <p className="mb-3 font-mono text-sm text-neutral-400">{String(i + 2).padStart(2, '0')}</p>
                    <ProductCard p={p} />
                  </div>
                ))}
              </Carousel>
            </div>
          </div>
        </section>
      )}

      {/* BOUTIQUES À DÉCOUVRIR */}
      {shops.length > 0 && (
        <section className="section relative isolate overflow-hidden border-t hairline">
          <div className="container">
            <SectionHeading eyebrow="Boutiques" title="Les créateurs de la place de marché" intro="Des vendeurs dont l’identité est vérifiée par OPALIS. Écrivez-leur directement avant d’acheter."
              action={<Link href="/devenir-vendeur" className="btn-outline">Ouvrir ma boutique <ArrowRight size={16} /></Link>} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map(({ s, products, sales, rating }, i) => (
                <Reveal key={s.id} delay={i * 0.05}>
                  <Link href={`/vendeurs/${s.slug}`} className="group card card-hover block overflow-hidden">
                    <div className="relative h-28 overflow-hidden bg-violet-deep">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={shopBannerSrc(s) ?? autoBannerSrc(s)} alt="" loading="lazy" className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${shopBannerSrc(s) ? '' : 'opacity-60 grayscale'}`} />
                      {s.facebook_page_url && <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-white text-violet-deep" title="Page Facebook liée"><FacebookGlyph size={14} /></span>}
                    </div>
                    <div className="px-6 pb-6">
                      <div className="-mt-8 w-fit rounded-full bg-white p-1 shadow-soft"><ShopAvatar seller={s} size={60} /></div>
                      <h3 className="mt-3 text-lg font-semibold group-hover:text-violet-deep">{s.shop_name}</h3>
                      {s.specialty && <p className="text-sm text-neutral-500">{s.specialty}</p>}
                      <p className="mt-3 line-clamp-2 text-sm text-neutral-600">{s.bio}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                        <span className="inline-flex items-center gap-1"><Package size={13} />{products} produit{products > 1 ? 's' : ''}</span>
                        <span className="inline-flex items-center gap-1"><ShoppingBag size={13} />{sales.toLocaleString('fr-FR')} vente{sales > 1 ? 's' : ''}</span>
                        {rating && <Rating value={rating} size={12} />}
                      </div>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PAGES FACEBOOK À SUIVRE (boostées par les vendeurs) */}
      {fbPages.length > 0 && (
        <section className="section relative isolate overflow-hidden bg-violet-50/60">
          <div className="container">
            <SectionHeading eyebrow="Pages à suivre" title="Suivez vos créateurs sur Facebook" intro="Astuces, nouveautés et offres exclusives publiées par les vendeurs OPALIS."
              action={<Link href="/vendeur/facebook" className="btn-outline"><FacebookGlyph size={15} />Booster ma page</Link>} />
            <div className={`grid gap-6 ${fbPages.length === 1 ? 'max-w-xl' : fbPages.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
              {fbPages.map((s) => (
                <div key={s.id} className="min-w-0">
                  <div className="mb-3 flex items-center gap-3">
                    <ShopAvatar seller={s} size={40} />
                    <div className="min-w-0 flex-1"><Link href={`/vendeurs/${s.slug}`} className="block truncate font-semibold hover:text-violet-deep">{s.facebook_page_name || s.shop_name}</Link><span className="text-xs text-neutral-500">Sponsorisé · vendeur certifié</span></div>
                    <FollowOnFacebook url={s.facebook_page_url!} label="Suivre" className="btn-violet btn-sm" />
                  </div>
                  <FacebookEmbed url={s.facebook_page_url!} name={s.facebook_page_name ?? s.shop_name} height={420} smallHeader />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* VENDRE SUR OPALIS */}
      <section className="relative isolate overflow-hidden bg-ink py-24 text-white md:py-32">
        <SectionBg src={SECTION_BG.courses} tone="dark" />
        <div className="absolute inset-0 grid-lines opacity-[0.15] [filter:invert(1)]" />
        <div className="absolute -left-40 top-20 h-[420px] w-[420px] rounded-full bg-violet opacity-30 blur-3xl" />
        <div className="container relative grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <p className="eyebrow text-violet-300"><span className="h-px w-6 bg-violet-300" />Pour les créateurs</p>
            <h2 className="mt-5 text-display-lg text-white">Transformez votre savoir en revenus.</h2>
            <p className="mt-6 text-lg text-white/65">Ouvrez votre boutique gratuitement. Vous fixez vos prix, OPALIS s’occupe du paiement, de la livraison sécurisée et de la visibilité. Commission de {market.commission} % seulement sur les ventes.</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/devenir-vendeur" className="btn-white btn-lg">Devenir vendeur <ArrowRight size={18} /></Link>
              <Link href="/vendeur" className="btn btn-lg border border-white/25 text-white hover:bg-white/10">Mon espace vendeur</Link>
            </div>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {[
              [Store, 'Créez votre boutique', 'Photo, couverture, présentation : votre vitrine est prête après vérification.'],
              [Upload, 'Publiez vos produits', 'Ebooks, vidéos, modèles ou services, avec aperçu gratuit pour convaincre.'],
              [FacebookGlyph, 'Liez votre page Facebook', 'Votre fil Facebook s’affiche sur votre boutique, boostez-le sur l’accueil.'],
              [MessageCircle, 'Répondez à vos clients', 'Messagerie intégrée : les acheteurs vous écrivent, vous répondez ici.'],
              [Rocket, 'Boostez vos ventes', 'Passez « À la une » quelques jours, payé depuis votre solde.'],
              [Wallet, 'Retirez vos gains', `Vers votre Mobile Money dès ${formatPrice(market.minWithdrawal)}.`],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof Store;
              return (
                <Reveal key={i} delay={i * 0.05}>
                  <li className="flex h-full gap-4 rounded-lg border border-white/10 p-5 transition-colors hover:border-violet-300 hover:bg-white/5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet text-white"><I size={18} /></span>
                    <div><p className="font-semibold text-white">{t as string}</p><p className="mt-1 text-sm text-white/60">{d as string}</p></div>
                  </li>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* COMMENT ACHETER */}
      <section className="section relative isolate overflow-hidden">
        <SectionBg src={SECTION_BG.how} tone="violet" position="center 30%" />
        <div className="container">
          <SectionHeading eyebrow="Acheter sur OPALIS" title={<>Trois étapes,<br />moins de deux minutes.</>} align="center"
            intro="Aucune carte bancaire : payez avec votre compte Mobile Money et votre produit s’ouvre aussitôt." />
          <div className="relative grid gap-6 md:grid-cols-3">
            <div aria-hidden className="absolute left-[16%] right-[16%] top-11 hidden h-px bg-gradient-to-r from-violet-200 via-violet to-violet-200 md:block" />
            {[
              [MousePointerClick, 'Choisissez', 'Comparez les produits, lisez les avis, testez l’aperçu gratuit ou écrivez au vendeur.'],
              [CreditCard, 'Payez en Mobile Money', 'MTN MoMo, Moov Money ou Celtiis Cash sur la page sécurisée SaaSPay.'],
              [Unlock, 'Accédez immédiatement', 'Votre code unique arrive par e-mail et le produit apparaît dans votre bibliothèque.'],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof Lock;
              return (
                <Reveal key={i} delay={i * 0.12}>
                  <div className="group relative flex h-full flex-col items-center rounded-xl border border-transparent p-6 text-center transition-all duration-300 hover:border-violet-100 hover:bg-white hover:shadow-lift">
                    <span className="relative z-10 grid h-[88px] w-[88px] place-items-center rounded-full border border-violet-100 bg-white shadow-soft">
                      <span className="grid h-14 w-14 place-items-center rounded-full bg-violet-50 text-violet transition-colors duration-300 group-hover:bg-violet group-hover:text-white"><I size={24} /></span>
                      <span className="absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full bg-ink font-mono text-xs font-semibold text-white">{i + 1}</span>
                    </span>
                    <h3 className="mt-6 text-xl font-semibold">{t as string}</h3>
                    <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-neutral-600">{d as string}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <div className="mt-12 flex flex-col items-center gap-5">
            <div className="flex flex-wrap justify-center gap-2">{['MTN MoMo', 'Moov Money', 'Celtiis Cash'].map((m) => <span key={m} className="chip cursor-default">{m}</span>)}</div>
            <Link href="/boutique" className="btn-violet btn-lg">Commencer mes achats <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>

      {/* TÉMOIGNAGES */}
      {testimonials.length > 0 && <section className="section relative isolate overflow-hidden border-t hairline">
        <SectionBg src={SECTION_BG.testimonials} position="center 30%" />
        <div className="container">
          <SectionHeading eyebrow="Témoignages" title="Ils achètent et vendent sur OPALIS." align="center" intro="Avis de clients ayant effectué un achat vérifié sur la plateforme." />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((t, i) => (
              <Reveal key={t.id} delay={i * 0.05}>
                <figure className="card card-hover flex h-full flex-col p-6">
                  <Rating value={t.rating} size={13} />
                  <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink">« {t.body} »</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t hairline pt-5">
                    {t.photo && <span className="duotone h-11 w-11 shrink-0 rounded-full"><img src={t.photo} alt="" loading="lazy" /></span>}
                    <span><span className="block text-sm font-semibold">{t.name}</span><span className="text-xs text-neutral-500">{t.role}</span></span>
                    <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-violet"><BadgeCheck size={13} />Vérifié</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>}

      {/* FAQ */}
      <section className="section relative isolate overflow-hidden border-t hairline">
        <SectionBg src={SECTION_BG.faq} tone="violet" />
        <div className="container grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <SectionHeading eyebrow="FAQ" title="Questions fréquentes" intro="Une question sur un produit ? Écrivez directement au vendeur depuis sa fiche. Pour le reste, notre équipe répond sous 24 h ouvrées." />
            <Link href="/contact" className="btn-outline"><Headphones size={16} />Contacter le support</Link>
          </div>
          <Accordion items={faqs.map((f) => ({ q: f.question, a: f.answer }))} />
        </div>
      </section>

      <RecentlyViewed title="Reprendre où vous en étiez" />

      {/* NEWSLETTER */}
      <section className="relative isolate overflow-hidden py-20 md:py-28">
        <SectionBg src={SECTION_BG.newsletter} />
        <div className="container">
          <div className="relative overflow-hidden rounded-xl bg-violet-radial px-6 py-14 text-white md:px-16 md:py-20">
            <svg className="absolute -right-10 -top-10 h-80 w-80 opacity-40" viewBox="0 0 200 200" aria-hidden>{[90, 70, 50, 30].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity=".35" />)}</svg>
            <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <p className="eyebrow text-violet-200"><span className="h-px w-6 bg-violet-200" />Newsletter</p>
                <h2 className="mt-4 text-display-md text-white">Les nouveaux produits, chaque semaine.</h2>
                <p className="mt-4 text-white/70">Nouveautés de la place de marché, offres réservées aux abonnés et ressources gratuites.</p>
              </div>
              <NewsletterForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
