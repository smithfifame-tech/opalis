import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BadgeCheck, Clock, CreditCard, Headphones, Lock, MousePointerClick, PlayCircle, Sparkles, Unlock, Zap } from 'lucide-react';
import { HeroArt } from '@/components/illustrations/HeroArt';
import { CategoryArt, ValueGlyph } from '@/components/illustrations/Art';
import { BookMockup, VideoMockup } from '@/components/illustrations/Mockups';
import { ProductCard, ProductGrid, cartPayload } from '@/components/product/ProductCard';
import { Price, Rating, SectionHeading } from '@/components/ui/Basics';
import { Accordion, Carousel } from '@/components/ui/Interactive';
import { Reveal } from '@/components/ui/Reveal';
import { BuyNowButton } from '@/components/cart/CartButtons';
import { NewsletterForm } from '@/components/home/Newsletter';
import { decorate, getCategories, getFaqs, getTestimonials, productsWhere, typeCounts } from '@/lib/catalog';
import { sponsoredProducts } from '@/lib/boosts';
import { formatPrice, typeLabelPlural } from '@/lib/format';
import { PHOTOS, SECTION_BG } from '@/lib/photos';
import { SectionBg } from '@/components/ui/SectionBg';
import { CountUp } from '@/components/home/CountUp';
import { Tilt } from '@/components/home/Tilt';
import { PathFinder, type FinderProduct } from '@/components/home/PathFinder';
import { Magnetic } from '@/components/motion/Effects';
import { RecentlyViewed } from '@/components/engage/Recent';
import { LogoMark } from '@/components/ui/LogoMark';
import { coverSrc } from '@/lib/media';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [featured, bestsellers, courses, services, testimonials, faqs, counts, cats, all, sponsored] = await Promise.all([
    productsWhere({ featured: true }, 6), productsWhere({ bestseller: true }, 8), productsWhere({ type: 'course' }, 4),
    productsWhere({ type: 'service' }, 3, 'price'), getTestimonials(), getFaqs(['general', 'payment']), typeCounts(), getCategories(), productsWhere({ status: 'published' }, 80),
    sponsoredProducts(6).then(decorate),
  ]);
  const finder: FinderProduct[] = all.map((p) => ({ id: p.id, slug: p.slug, title: p.title, type: p.type, level: p.level, category: p.categoryName ?? '', price: p.finalPrice, coverVariant: p.cover_variant, coverImage: coverSrc(p), rating: p.rating, subtitle: p.subtitle }));
  const top = bestsellers[0];
  const catKinds = [
    { kind: 'ebook', href: '/boutique?type=ebook', desc: 'Guides méthodiques à lire sur tous vos écrans.' },
    { kind: 'course', href: '/formations', desc: 'Cours vidéo avec chapitres et reprise automatique.' },
    { kind: 'document', href: '/boutique?type=document', desc: 'Modèles et kits prêts à l’emploi.' },
    { kind: 'service', href: '/services', desc: 'Prestations réalisées par des experts.' },
  ] as const;

  return (
    <>
      {/* 3 — HERO */}
      <section className="relative isolate overflow-hidden">
        <div className="hero-photo absolute inset-0 -z-20" aria-hidden>
          <img src={PHOTOS.hero.src} alt="" className="h-full w-full animate-kenburns object-cover object-[70%_30%]" fetchPriority="high" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/85 via-white/80 to-white lg:bg-gradient-to-r lg:from-white lg:via-white/90 lg:to-white/25" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent to-white" />
        <div className="absolute inset-x-0 top-0 -z-10 h-[620px] grid-lines [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="container grid items-center gap-12 pb-20 pt-12 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:pb-28">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-violet-200 bg-white/80 py-1.5 pl-2 pr-4 text-[13px] font-medium text-violet-deep shadow-soft backdrop-blur">
              <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-violet text-white"><span className="absolute inset-0 animate-ping rounded-full bg-violet opacity-40" /><Sparkles size={11} className="relative" /></span>
              Plateforme de savoir numérique
            </p>
            <h1 className="mt-6 text-display-xl text-violet-deep">
              Apprenez.<br />Créez.<br /><span className="text-ink">Développez</span> <span className="relative whitespace-nowrap text-violet">votre activité.<svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden><path d="M2 9 C 80 2, 220 2, 298 8" stroke="#6428C8" strokeWidth="3" fill="none" strokeLinecap="round" /></svg></span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-neutral-600 md:text-xl">
              Ebooks, formations vidéo, documents et prestations conçus par des praticiens. Payez en Mobile Money, accédez à vos contenus dès la confirmation.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Magnetic><Link href="/boutique" className="btn-primary btn-lg">Explorer le catalogue <ArrowRight size={18} /></Link></Magnetic>
              <Magnetic strength={0.2}><Link href="/formations" className="btn-outline btn-lg bg-white/70 backdrop-blur"><PlayCircle size={18} /> Découvrir les formations</Link></Magnetic>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t hairline pt-8">
              {[['12 400+', 'apprenants'], ['4,8/5', 'note moyenne'], ['< 1 min', 'pour accéder']].map(([v, l]) => (
                <div key={l} className="transition-transform duration-300 hover:-translate-y-0.5"><dt className="sr-only">{l}</dt><dd className="text-2xl font-semibold tracking-tight text-violet-deep tabular md:text-3xl"><CountUp value={v} /></dd><p className="mt-1 text-sm text-neutral-500">{l}</p></div>
              ))}
            </dl>
          </div>
          <Tilt className="hidden sm:block"><HeroArt /></Tilt>
        </div>
      </section>

      {/* 4 — CONFIANCE */}
      <section className="border-y hairline bg-white">
        <div className="container grid grid-cols-2 divide-neutral-200 lg:grid-cols-4 lg:divide-x">
          {[
            [Lock, 'Paiement sécurisé', 'Mobile Money via SaaSPay, vérifié côté serveur'],
            [BadgeCheck, 'Accès après confirmation', 'Livraison dès la validation du paiement'],
            [Headphones, 'Support client', 'Réponse sous 24 h ouvrées'],
            [Zap, 'Produits numériques', 'Lecture et visionnage sur tous les écrans'],
          ].map(([Icon, t, d], i) => {
            const I = Icon as typeof Lock;
            return (
              <div key={i} className="group flex items-start gap-4 px-2 py-8 transition-colors duration-300 hover:bg-violet-50/50 lg:px-8">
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

      {/* 5 — CATÉGORIES */}
      <section className="section relative isolate overflow-hidden">
        <SectionBg src={SECTION_BG.categories} />
        <div className="container">
          <SectionHeading eyebrow="Catégories" title={<>Quatre façons<br />d’avancer.</>} intro="Choisissez le format qui correspond à votre manière d’apprendre et à votre besoin du moment."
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
                    <p className="mt-4 text-xs font-medium uppercase tracking-wider text-violet">{counts[c.kind]} produits · {cats.filter((x) => x.kind === c.kind).length} thématiques</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* COMMENT ÇA MARCHE */}
      <section className="section relative isolate overflow-hidden border-t hairline">
        <SectionBg src={SECTION_BG.how} tone="violet" position="center 30%" />
        <div className="container">
          <SectionHeading eyebrow="Comment ça marche" title={<>Trois étapes,<br />moins de deux minutes.</>} align="center"
            intro="Aucune carte bancaire nécessaire : vous payez avec votre compte Mobile Money et votre contenu s’ouvre aussitôt." />
          <div className="relative grid gap-6 md:grid-cols-3">
            <div aria-hidden className="absolute left-[16%] right-[16%] top-11 hidden h-px bg-gradient-to-r from-violet-200 via-violet to-violet-200 md:block" />
            {[
              [MousePointerClick, 'Choisissez', 'Parcourez ebooks, formations, documents et services. Ajoutez au panier en un clic.'],
              [CreditCard, 'Payez en Mobile Money', 'MTN MoMo, Moov Money ou Celtiis Cash sur la page sécurisée SaaSPay. Le paiement est vérifié côté serveur.'],
              [Unlock, 'Accédez immédiatement', 'Votre code unique arrive par e-mail et le contenu apparaît dans votre bibliothèque.'],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof Lock;
              return (
                <Reveal key={i} delay={i * 0.12}>
                  <div className="group relative flex h-full flex-col items-center rounded-xl border border-transparent p-6 text-center transition-all duration-300 hover:border-violet-100 hover:bg-white hover:shadow-lift">
                    <span className="relative z-10 grid h-[88px] w-[88px] place-items-center rounded-full border border-violet-100 bg-white shadow-soft transition-transform duration-500 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)] group-hover:-translate-y-1 group-hover:scale-105">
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
            <div className="flex flex-wrap justify-center gap-2">
              {['MTN MoMo', 'Moov Money', 'Celtiis Cash'].map((m) => <span key={m} className="chip cursor-default">{m}</span>)}
            </div>
            <Link href="/boutique" className="btn-violet btn-lg">Commencer maintenant <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>

      {/* TROUVEZ VOTRE PARCOURS */}
      {finder.length > 0 && (
        <section className="relative isolate overflow-hidden py-20 md:py-28">
          <SectionBg src={SECTION_BG.finder} />
          <div className="container"><Reveal><PathFinder products={finder} /></Reveal></div>
        </section>
      )}

      {/* À LA UNE — produits boostés par les vendeurs */}
      {sponsored.length > 0 && (
        <section className="relative isolate overflow-hidden bg-ink py-20 text-white md:py-24">
          <SectionBg src={SECTION_BG.sponsored} tone="dark" position="center 40%" />
          <div className="container">
            <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow text-violet-300"><Sparkles size={14} />À la une</p>
                <h2 className="mt-4 text-display-md text-white">Les créateurs à découvrir cette semaine.</h2>
                <p className="mt-3 max-w-xl text-white/65">Une sélection de produits mis en avant par les vendeurs certifiés OPALIS.</p>
              </div>
              <Link href="/devenir-vendeur" className="btn-white shrink-0">Vendre et booster mes produits <ArrowRight size={16} /></Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">{sponsored.slice(0, 3).map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </div>
        </section>
      )}

      {/* 6 — PRODUITS EN VEDETTE */}
      <section className="section relative isolate overflow-hidden pt-20">
        <SectionBg src={SECTION_BG.featured} tone="violet" />
        <div className="container">
          <SectionHeading eyebrow="Sélection" title="Produits en vedette" intro="Nos contenus les plus complets, choisis par l’équipe éditoriale."
            action={<Link href="/boutique?tri=notes" className="btn-outline">Voir la sélection <ArrowRight size={16} /></Link>} />
          <ProductGrid products={featured} />
        </div>
      </section>

      {/* 7 — MEILLEURES VENTES */}
      {top && (
        <section className="section relative isolate overflow-hidden">
          <SectionBg src={SECTION_BG.bestsellers} />
          <div className="container">
            <SectionHeading eyebrow="Meilleures ventes" title={<>Ce que tout le monde<br />lit en ce moment.</>} />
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
                      <p className="mt-4 text-sm text-violet-200">{top.sales_count.toLocaleString('fr-FR')} ventes · note {top.rating.toFixed(1)}/5</p>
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

      {/* 8 — FORMATIONS */}
      <section className="relative isolate overflow-hidden bg-ink py-24 text-white md:py-32">
        <SectionBg src={SECTION_BG.courses} tone="dark" />
        <div className="absolute inset-0 grid-lines opacity-[0.15] [filter:invert(1)]" />
        <div className="absolute -left-40 top-20 h-[420px] w-[420px] rounded-full bg-violet opacity-30 blur-3xl" />
        <div className="container relative grid gap-14 lg:grid-cols-[1fr_1.25fr] lg:items-center">
          <div>
            <p className="eyebrow text-violet-300"><span className="h-px w-6 bg-violet-300" />Formations vidéo</p>
            <h2 className="mt-5 text-display-lg text-white">Des formations pensées pour passer à l’action.</h2>
            <p className="mt-6 text-lg text-white/65">Chapitres courts, exercices concrets, fichiers sources et reprise automatique : votre progression est mémorisée sur tous vos appareils.</p>
            <ul className="mt-10 space-y-4">
              {courses.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <Link href={`/produit/${c.slug}`} className="group flex items-center justify-between gap-4 rounded-lg border border-white/10 p-4 transition-colors hover:border-violet-300 hover:bg-white/5">
                    <div><p className="font-medium text-white">{c.title}</p><p className="mt-1 flex gap-3 text-sm text-white/50"><span className="inline-flex items-center gap-1"><Clock size={13} />{c.duration}</span><span>{c.level}</span></p></div>
                    <span className="text-sm font-semibold tabular text-violet-200">{formatPrice(c.finalPrice)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/formations" className="btn-white btn-lg mt-10">Découvrir les formations <ArrowRight size={18} /></Link>
          </div>
          <Reveal><VideoMockup title={courses[0]?.title ?? 'Formation'} variant={courses[0]?.cover_variant} image={coverSrc(courses[0])} /></Reveal>
        </div>
      </section>

      {/* 9 — SERVICES */}
      <section className="section relative isolate overflow-hidden">
        <SectionBg src={SECTION_BG.services} position="center 25%" />
        <div className="container">
          <SectionHeading eyebrow="Services" title={<>Besoin d’un expert ?<br />On s’en occupe.</>} intro="Des prestations au périmètre clair, à prix affiché, avec un interlocuteur dédié du devis à la livraison."
            action={<Link href="/services" className="btn-outline">Toutes les prestations <ArrowRight size={16} /></Link>} />
          <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr_1fr]">
            <div className="duotone hidden min-h-[420px] rounded-lg lg:block">
              <img src={PHOTOS.team.src} alt={PHOTOS.team.alt} loading="lazy" />
              <div className="absolute bottom-0 z-10 p-8 text-white"><p className="text-2xl font-semibold leading-tight">« Un cadrage précis, un planning tenu. »</p><p className="mt-2 text-sm text-white/70">Équipe prestations OPALIS</p></div>
            </div>
            {services.slice(0, 2).map((s) => (
              <article key={s.id} className="group card card-hover flex flex-col p-7">
                <span className="badge-violet w-fit">Livré en {s.delivery_days} jours</span>
                <h3 className="mt-5 text-2xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-neutral-600">{s.subtitle}</p>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {s.features.map((f) => <li key={f} className="flex gap-2.5"><BadgeCheck size={17} className="shrink-0 text-violet" />{f}</li>)}
                </ul>
                <div className="mt-auto pt-8">
                  <p className="text-sm text-neutral-500">À partir de</p>
                  <Price value={s.finalPrice} size="lg" />
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <Link href={`/produit/${s.slug}`} className="btn-outline">Détails</Link>
                    <BuyNowButton product={cartPayload(s)} label="Commander" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 10 — POURQUOI NOUS CHOISIR */}
      <section className="section relative isolate overflow-hidden">
        <SectionBg src={SECTION_BG.why} tone="violet" />
        <div className="container grid gap-14 lg:grid-cols-2 lg:items-center">
          <div className="relative">
            <div className="duotone aspect-[4/5] rounded-xl"><img src={PHOTOS.learner.src} alt={PHOTOS.learner.alt} loading="lazy" /></div>
            <div className="absolute -bottom-8 -right-4 w-56 rounded-lg border border-neutral-200 bg-white p-5 shadow-lift md:-right-10">
              <p className="text-sm text-neutral-500">Satisfaction client</p>
              <p className="mt-1 text-4xl font-semibold tracking-tight text-violet-deep tabular">98 %</p>
              <Rating value={4.8} size={13} />
            </div>
          </div>
          <div>
            <SectionHeading eyebrow="Pourquoi nous choisir" title="Une exigence de qualité, sans complication." />
            <div className="grid gap-8 sm:grid-cols-2">
              {[
                ['Fiabilité', 'Chaque paiement est vérifié auprès de la passerelle avant toute livraison. Zéro accès accordé par erreur.'],
                ['Qualité', 'Contenus rédigés et relus par des praticiens, mis à jour sans frais supplémentaires.'],
                ['Simplicité', 'Un panier, un paiement Mobile Money, un accès immédiat. Rien de plus.'],
                ['Accessibilité', 'Lecture et visionnage sur ordinateur, tablette et mobile, à votre rythme.'],
              ].map(([t, d], i) => (
                <Reveal key={t} delay={i * 0.06}>
                  <ValueGlyph n={i} />
                  <h3 className="mt-5 text-xl font-semibold">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-neutral-600">{d}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 11 — TÉMOIGNAGES */}
      {testimonials.length > 0 && <section className="section relative isolate overflow-hidden">
        <SectionBg src={SECTION_BG.testimonials} position="center 30%" />
        <div className="container">
          <SectionHeading eyebrow="Témoignages" title="Ils ont franchi le cap." align="center" intro="Avis de clients ayant effectué un achat vérifié sur la plateforme." />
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

      {/* 12 — FAQ */}
      <section className="section relative isolate overflow-hidden border-t hairline">
        <SectionBg src={SECTION_BG.faq} tone="violet" />
        <div className="container grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <SectionHeading eyebrow="FAQ" title="Questions fréquentes" intro="Vous ne trouvez pas votre réponse ? Notre équipe vous répond sous 24 h ouvrées." />
            <Link href="/contact" className="btn-outline">Contacter le support <ArrowRight size={16} /></Link>
          </div>
          <Accordion items={faqs.map((f) => ({ q: f.question, a: f.answer }))} />
        </div>
      </section>

      <RecentlyViewed title="Reprendre où vous en étiez" />

      {/* 13 — NEWSLETTER */}
      <section className="relative isolate overflow-hidden py-20 md:py-28">
        <SectionBg src={SECTION_BG.newsletter} />
        <div className="container">
          <div className="relative overflow-hidden rounded-xl bg-violet-radial px-6 py-14 text-white md:px-16 md:py-20">
            <svg className="absolute -right-10 -top-10 h-80 w-80 opacity-40" viewBox="0 0 200 200" aria-hidden>{[90, 70, 50, 30].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity=".35" />)}</svg>
            <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <p className="eyebrow text-violet-200"><span className="h-px w-6 bg-violet-200" />Newsletter</p>
                <h2 className="mt-4 text-display-md text-white">Un conseil utile par semaine. Aucun spam.</h2>
                <p className="mt-4 text-white/70">Nouveautés, offres réservées aux abonnés et ressources gratuites.</p>
              </div>
              <NewsletterForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
