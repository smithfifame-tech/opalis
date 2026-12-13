import Link from 'next/link';
import {
  ArrowRight, BadgeCheck, BarChart3, BookOpen, Check, Clock, CreditCard, ExternalLink, Gift, Palette, Smartphone, Globe2, Link2, Lock, Megaphone, MessageCircle, Rocket, ShieldCheck, ShoppingBag, Sparkles, Store, Wallet, Zap,
} from 'lucide-react';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { ProductCard } from '@/components/product/ProductCard';
import { Rating } from '@/components/ui/Basics';
import { Accordion } from '@/components/ui/Interactive';
import { NewsletterForm } from '@/components/home/Newsletter';
import { Reveal } from '@/components/home/Reveal';
import { NetworkLogo } from '@/components/social/NetworkLogo';
import { NETWORKS, networkInfo } from '@/lib/social';
import { sponsoredSocialPages } from '@/lib/social-pages';
import { boostConfig } from '@/lib/boosts';
import { getFaqs, getTestimonials, productsWhere, typeCounts } from '@/lib/catalog';
import { marketplaceConfig } from '@/lib/marketplace';
import { listShops } from '@/lib/shops';
import { proConfig } from '@/lib/pro';
import { store } from '@/lib/store';
import { formatPrice } from '@/lib/format';
import { HERO_VIDEO, PHOTOS } from '@/lib/photos';
import { coverSrc } from '@/lib/media';

export const dynamic = 'force-dynamic';

/* Atouts du site affichés dans le bandeau défilant sous la bannière */
const FEATURES: [typeof Store, string][] = [
  [Palette, 'Design'], [Megaphone, 'Marketing digital'], [ShoppingBag, 'E-commerce'], [CreditCard, 'Paiement SaaSPay'],
  [Smartphone, 'Mobile Money'], [BookOpen, 'Ebooks et formations'], [Store, 'Site de vente gratuit'], [Rocket, 'Boost de pages sociales'], [Gift, 'Programme ambassadeurs'], [Sparkles, 'Assistant IA'],
];

/* Accueil OPALIS : plateforme marketing et commerce numérique pour les entrepreneurs africains.
   Règle de contenu : n'annoncer comme disponible que ce qui fonctionne réellement ;
   ce qui est en cours d'intégration est marqué « En préparation ». */

export default async function HomePage() {
  const [newest, testimonials, faqs, counts, shops, market, pro, reviewsRes, sponsored, boost] = await Promise.all([
    productsWhere({ type: 'ebook' }, 8, 'created_at'), getTestimonials(), getFaqs(['general', 'payment']), typeCounts(), listShops(50), marketplaceConfig(), proConfig(),
    store().list('reviews', { eq: { status: 'published', verified: true }, order: { column: 'created_at', ascending: false }, limit: 6 }),
    sponsoredSocialPages(6).catch(() => []), boostConfig(),
  ]);
  const boostFrom = boost.packages.length ? Math.min(...boost.packages.map((p) => p.price)) : null;
  const totalProducts = Object.values(counts).reduce((a, b) => a + b, 0);
  const verifiedReviews = reviewsRes.rows.filter((r) => r.body.trim().length > 20);
  const sample = newest[0] ?? null;
  const planLabel: Record<number, string> = { 1: 'Mensuel', 3: 'Trimestriel', 12: 'Annuel' };

  const services: { icon: typeof Store; title: string; text: string; image: string; href: string; status: 'live' | 'soon' }[] = [
    { icon: ShoppingBag, title: 'Place de marché numérique', text: 'Ebooks, formations vidéo, modèles et prestations, achetés en Mobile Money et ouverts aussitôt.', image: PHOTOS.learner.src, href: '/boutique', status: 'live' },
    { icon: Store, title: 'Votre site de vente gratuit', text: 'Chaque vendeur certifié reçoit un site à son nom : logo, couleurs, produits, messagerie clients.', image: PHOTOS.team3.src, href: '/devenir-vendeur', status: 'live' },
    { icon: Megaphone, title: 'Boost de vos pages sociales', text: 'Collez le lien de votre page Facebook, Instagram, TikTok ou YouTube et faites-la découvrir aux visiteurs d’OPALIS.', image: PHOTOS.team.src, href: '#reseaux', status: 'live' },
    { icon: Wallet, title: 'Portefeuille Mobile Money', text: 'Vos gains de ventes dans un portefeuille, avec retrait vers votre numéro Mobile Money.', image: PHOTOS.headphones.src, href: '/devenir-vendeur', status: 'live' },
  ];

  return (
    <>
      {/* ───────────────── Bannière vidéo ───────────────── */}
      <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-[#1E0A3C] text-white md:items-center">
        {/* Mobile, mouvement réduit ou vidéo indisponible : image fixe */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO_VIDEO.mobile} alt="" aria-hidden fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover md:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO_VIDEO.poster} alt="" aria-hidden className="absolute inset-0 -z-30 hidden h-full w-full object-cover object-[50%_22%] md:block" />
        <video className="absolute inset-0 -z-20 hidden h-full w-full object-cover object-[50%_22%] md:block motion-reduce:!hidden"
          autoPlay muted loop playsInline preload="metadata" poster={HERO_VIDEO.poster} aria-hidden>
          <source src={HERO_VIDEO.src} type="video/mp4" />
        </video>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1E0A3C] via-[#1E0A3C]/70 to-[#1E0A3C]/20 md:bg-gradient-to-r md:from-[#1E0A3C] md:via-[#1E0A3C]/75 md:to-transparent" />

        <div className="container grid items-center gap-14 pb-14 pt-32 md:py-28 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="max-w-2xl">
            <p className="opl-rise inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm text-white/85 ring-1 ring-white/15 backdrop-blur"><Globe2 size={15} />Pour les entrepreneurs d’Afrique</p>
            <h1 className="font-display mt-6 text-[44px] font-semibold leading-[0.98] tracking-[-0.035em] text-white sm:text-6xl lg:text-[72px] xl:text-[80px]">
              <span className="opl-rise block" style={{ animationDelay: '120ms' }}>Vendez,</span>
              <span className="opl-rise block" style={{ animationDelay: '240ms' }}>faites-vous connaître,</span>
              <span className="opl-rise block" style={{ animationDelay: '360ms' }}>encaissez.</span>
            </h1>
            <p className="opl-rise mt-7 max-w-xl text-lg leading-relaxed text-white/80 md:text-xl" style={{ animationDelay: '500ms' }}>
              Vos produits numériques, votre site de vente gratuit, vos pages Facebook, Instagram ou TikTok mises en avant et vos paiements Mobile Money, sur une seule plateforme.
            </p>
            <div className="opl-rise mt-10 flex flex-wrap gap-3" style={{ animationDelay: '620ms' }}>
              <Link href="/connexion?mode=inscription" className="btn btn-lg bg-white text-ink hover:bg-violet-50">Commencer maintenant <ArrowRight size={18} /></Link>
              <a href="#services" className="btn btn-lg border border-white/35 text-white backdrop-blur hover:bg-white/10">Découvrir nos services</a>
            </div>
            <ul className="opl-fade mt-12 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/75" style={{ animationDelay: '900ms' }}>
              <li className="flex items-center gap-2"><Lock size={15} className="text-violet-200" />Paiements vérifiés par SaaSPay</li>
              <li className="flex items-center gap-2"><BadgeCheck size={15} className="text-violet-200" />Vendeurs à l’identité vérifiée</li>
              <li className="flex items-center gap-2"><Zap size={15} className="text-violet-200" />{totalProducts} produits disponibles</li>
            </ul>
          </div>

          {/* Aperçu illustratif du boost de pages */}
          <div aria-hidden className="opl-fade relative hidden lg:block" style={{ animationDelay: '800ms' }}>
            <div className="opl-float rounded-[28px] bg-white/10 p-5 shadow-[0_40px_90px_-30px_rgba(0,0,0,.7)] ring-1 ring-white/20 backdrop-blur-xl">
              <p className="flex items-center gap-2 px-1 text-sm font-medium text-white/80"><Rocket size={15} className="text-violet-200" />Pages à découvrir</p>
              <ul className="mt-4 space-y-2.5">
                {([['facebook', 'Votre page Facebook'], ['instagram', 'Votre compte Instagram'], ['tiktok', 'Votre compte TikTok'], ['youtube', 'Votre chaîne YouTube']] as const).map(([k, title]) => (
                  <li key={k} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-ink">
                    <NetworkLogo network={k} size={40} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{title}</span><span className="block text-xs text-neutral-500">Mise en avant sur OPALIS</span></span>
                    <span className="rounded-full bg-[#1E0A3C] px-3 py-1 text-xs font-medium text-white">Suivre</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="opl-float absolute -bottom-10 -left-12 rounded-2xl bg-white px-5 py-4 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,.6)]" style={{ animationDelay: '-3s' }}>
              <p className="text-xs text-neutral-500">Vente confirmée · Mobile Money</p>
              <p className="font-display mt-0.5 text-2xl font-semibold">+ {formatPrice(sample?.finalPrice ?? 4900)}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────── Bandeau des atouts du site ───────────────── */}
      <section aria-label="Ce que propose OPALIS" className="opl-marquee-wrap relative overflow-hidden border-y border-white/10 bg-[linear-gradient(90deg,#150729,#24104a_50%,#150729)] py-8">
        <div className="[mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <div className="opl-marquee flex w-max">
            {[...FEATURES, ...FEATURES].map(([Icon, label], i) => (
              <span key={`${label}-${i}`} aria-hidden={i >= FEATURES.length || undefined} className="mr-12 flex shrink-0 items-center gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-violet-300 to-violet text-white shadow-[0_10px_30px_-10px_rgba(143,98,219,.9)] ring-1 ring-white/20"><Icon size={21} /></span>
                <span className="font-display whitespace-nowrap text-2xl font-semibold tracking-[-0.02em] text-white md:text-[32px]">{label}</span>
                <span aria-hidden className="ml-8 text-lg text-violet-300/60">✦</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────── Services ───────────────── */}
      <section id="services" className="scroll-mt-20 bg-white py-20 md:py-28">
        <div className="container">
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Tout pour développer votre activité en ligne</h2>
            <p className="mt-4 text-lg text-neutral-600">Quatre services qui fonctionnent ensemble, avec un seul compte.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {services.map((s, k) => {
              const Icon = s.icon;
              return (
                <Reveal key={s.title} delay={(k % 2) * 120}>
                <Link href={s.href} className="group relative isolate flex min-h-[320px] flex-col justify-end overflow-hidden rounded-2xl p-7 text-white transition-shadow duration-500 hover:shadow-[0_30px_60px_-25px_rgba(53,18,105,.8)] md:p-9">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1E0A3C] via-[#1E0A3C]/70 to-[#1E0A3C]/10" />
                  <span className={`absolute right-5 top-5 rounded-full px-3 py-1 text-xs font-medium ${s.status === 'live' ? 'bg-white text-ink' : 'bg-violet text-white'}`}>{s.status === 'live' ? 'Disponible' : 'En préparation'}</span>
                  <Icon size={26} className="text-violet-200" />
                  <h3 className="font-display mt-4 text-2xl font-semibold text-white md:text-3xl">{s.title}</h3>
                  <p className="mt-2 max-w-md text-white/75">{s.text}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-white/90 transition-transform duration-300 group-hover:translate-x-1">En savoir plus <ArrowRight size={16} /></span>
                </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────────────── Boost des pages sociales ───────────────── */}
      <section id="reseaux" className="relative isolate scroll-mt-20 overflow-hidden bg-[#1E0A3C] py-20 text-white md:py-28">
        <div aria-hidden className="absolute -right-40 top-10 -z-10 h-[520px] w-[520px] rounded-full bg-violet opacity-40 blur-[120px]" />
        <div className="container grid items-center gap-16 lg:grid-cols-[1fr_1fr]">
          <Reveal>
            <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] text-white md:text-5xl">Votre page sur les réseaux, vue sur OPALIS.</h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">Collez simplement le lien public de votre page. Pas de mot de passe, pas d’accès développeur : un boost la place devant les acheteurs et les créateurs qui visitent OPALIS.</p>
            <ol className="mt-10 space-y-6">
              {[
                [Link2, 'Collez le lien de votre page', 'L’adresse telle qu’elle s’affiche dans votre navigateur ou votre application.'],
                [Clock, 'Choisissez la durée', boostFrom !== null ? `${boost.packages.map((p) => p.days).join(', ')} jours, à partir de ${formatPrice(boostFrom)}, payés en Mobile Money.` : 'Choisissez la période de mise en avant qui vous convient.'],
                [Rocket, 'Gagnez des abonnés', 'Votre page apparaît dans « Pages à découvrir » et sur l’accueil, avec un bouton pour vous suivre.'],
              ].map(([I, t, d], k) => {
                const Icon = I as typeof Rocket;
                return (
                  <li key={t as string} className="flex gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/15"><Icon size={19} className="text-violet-200" /></span>
                    <div><p className="font-semibold text-white"><span className="mr-2 text-white/40">{k + 1}.</span>{t as string}</p><p className="mt-1 text-white/65">{d as string}</p></div>
                  </li>
                );
              })}
            </ol>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/compte/reseaux" className="btn btn-lg bg-white text-ink hover:bg-violet-50"><Rocket size={18} />Booster ma page</Link>
              <Link href="/reseaux" className="btn btn-lg border border-white/30 text-white hover:bg-white/10">Pages à découvrir</Link>
            </div>
            <p className="mt-6 max-w-xl text-sm text-white/50">Le boost vous rend visible sur OPALIS. Ce n’est pas une publicité diffusée à l’intérieur des réseaux sociaux.</p>
          </Reveal>

          <Reveal delay={150}>
            <ul className="grid grid-cols-3 gap-3 sm:gap-4">
              {NETWORKS.map((n, k) => (
                <li key={n.key} className="group flex aspect-square flex-col items-center justify-center gap-3 rounded-3xl bg-white/[0.05] ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:bg-white/[0.1]">
                  <span className="opl-float" style={{ animationDelay: `${-k * 0.7}s` }}><NetworkLogo network={n.key} size={58} rounded="rounded-2xl" className="shadow-[0_18px_40px_-14px_rgba(0,0,0,.7)] transition duration-300 group-hover:scale-110" /></span>
                  <span className="text-sm font-medium text-white/85">{n.name}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {sponsored.length > 0 && (
          <div className="container mt-20">
            <div className="flex items-end justify-between gap-4"><h3 className="font-display text-2xl font-semibold text-white">En ce moment sur OPALIS</h3><Link href="/reseaux" className="text-sm text-white/70 hover:text-white">Tout voir</Link></div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sponsored.map((p) => (
                <li key={p.id} className="flex items-center gap-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                  <NetworkLogo network={p.network} size={46} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-white">{p.ownerName}</span><span className="block truncate text-sm text-white/60">{p.handle} sur {networkInfo(p.network)?.name}</span></span>
                  <a href={p.url} target="_blank" rel="noopener noreferrer nofollow sponsored" className="btn btn-sm bg-white text-ink hover:bg-violet-50"><ExternalLink size={14} />Suivre</a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* ───────────────── Place de marché ───────────────── */}
      {newest.length > 0 && (
        <section className="bg-white py-20 md:py-28">
          <div className="container">
            <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div><h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Ebooks à lire dès aujourd’hui</h2><p className="mt-3 text-neutral-600">{totalProducts} produits numériques vendus par {Math.max(shops.length, 1)} {shops.length > 1 ? 'créateurs certifiés' : 'créateur certifié'}, ouverts dès le paiement confirmé.</p></div>
              <div className="flex gap-2"><Link href="/boutique?type=ebook" className="btn-outline">Tous les ebooks</Link><Link href="/boutique" className="btn-ghost">Tout le catalogue</Link></div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">{newest.map((p, k) => <Reveal key={p.id} delay={(k % 4) * 90}><ProductCard p={p} hideFavorite /></Reveal>)}</div>
          </div>
        </section>
      )}

      {/* ───────────────── Ambassadeurs ───────────────── */}
      <section className="bg-white pb-20 md:pb-28">
        <div className="container">
          <Reveal className="grid items-center gap-8 overflow-hidden rounded-3xl bg-[#F4F0FC] p-8 md:grid-cols-[1.3fr_1fr] md:p-12">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] md:text-4xl">Pas de produit à vendre ? Gagnez quand même.</h2>
              <p className="mt-4 max-w-xl text-lg text-neutral-600">Devenez ambassadeur : partagez un lien vers n’importe quel produit et touchez une commission sur chaque vente, retirée sur votre Mobile Money.</p>
              <div className="mt-7 flex flex-wrap gap-3"><Link href="/compte/ambassadeur" className="btn-primary btn-lg"><Gift size={18} />Obtenir mon lien</Link><Link href="/ambassadeurs" className="btn-outline btn-lg">Comment ça marche</Link></div>
            </div>
            <ul className="grid gap-3">
              {[['1', 'Je partage mon lien sur WhatsApp'], ['2', 'Un contact achète dans les 30 jours'], ['3', 'Ma commission arrive dans mon portefeuille']].map(([n, t]) => (
                <li key={n} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-[0_12px_30px_-20px_rgba(53,18,105,.5)]"><span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1E0A3C] text-white">{n}</span><span className="font-medium">{t}</span></li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ───────────────── Abonnements ───────────────── */}
      <section id="abonnements" className="scroll-mt-20 bg-[#F4F0FC] py-20 md:py-28">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Gratuit pour démarrer, Pro pour accélérer</h2>
            <p className="mt-4 text-lg text-neutral-600">Ouvrez votre compte sans frais. Passez à Pro quand vous voulez aller plus vite.</p>
          </div>
          <div className="mx-auto mt-14 grid max-w-5xl gap-6 lg:grid-cols-2">
            <div className="flex flex-col rounded-3xl bg-white p-8 ring-1 ring-neutral-200 md:p-10">
              <p className="font-display text-2xl font-semibold">Gratuit</p>
              <p className="mt-2 text-neutral-600">Pour vendre et gérer votre activité.</p>
              <p className="font-display mt-8 text-5xl font-semibold">0 FCFA</p>
              <ul className="mt-8 flex-1 space-y-3 text-[15px]">
                {['Compte et tableau de bord', 'Site de vente gratuit à votre nom', 'Boost de vos pages sociales sur OPALIS', 'Vente de produits numériques', 'Messagerie avec vos clients', 'Portefeuille et retraits Mobile Money', 'Statistiques de base'].map((f) => <li key={f} className="flex gap-3"><Check size={18} className="mt-0.5 shrink-0 text-violet" />{f}</li>)}
              </ul>
              <Link href="/connexion?mode=inscription" className="btn-outline btn-lg mt-10 w-full">Créer mon compte</Link>
            </div>
            <div className="relative flex flex-col overflow-hidden rounded-3xl bg-[#1E0A3C] p-8 text-white md:p-10">
              <div aria-hidden className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-violet opacity-60 blur-3xl" />
              <p className="font-display relative flex items-center gap-2 text-2xl font-semibold text-white"><Sparkles size={20} className="text-violet-200" />Pro</p>
              <p className="relative mt-2 text-white/70">Avec un assistant IA qui travaille pour vous.</p>
              <div className="relative mt-8 grid grid-cols-3 gap-2">
                {pro.plans.map((p) => (
                  <div key={p.months} className="rounded-xl bg-white/10 p-3 text-center">
                    <p className="text-xs text-white/60">{planLabel[p.months] ?? `${p.months} mois`}</p>
                    <p className="font-display mt-1 whitespace-nowrap text-[15px] font-semibold sm:text-base">{formatPrice(p.price)}</p>
                  </div>
                ))}
              </div>
              <ul className="relative mt-8 flex-1 space-y-3 text-[15px]">
                {['Tout ce qui est inclus dans l’offre Gratuite', 'Assistant IA : création de votre site', 'Fiches produits rédigées par l’IA', 'Réponses aux clients suggérées par l’IA'].map((f) => <li key={f} className="flex gap-3"><Check size={18} className="mt-0.5 shrink-0 text-violet-200" />{f}</li>)}
                {['Statistiques avancées et rapports PDF', 'Gestion d’équipe'].map((f) => <li key={f} className="flex gap-3 text-white/60"><Clock size={18} className="mt-0.5 shrink-0" />{f} <span className="text-xs">(bientôt)</span></li>)}
              </ul>
              <Link href="/vendeur/pro" className="btn btn-lg relative mt-10 w-full bg-white text-ink hover:bg-violet-50">Passer à Pro</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────── Avantages + paiement illustré ───────────────── */}
      <section className="overflow-hidden bg-white py-20 md:py-28">
        <div className="container grid items-center gap-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Pensé pour la façon dont l’Afrique paie et vend</h2>
            <ul className="mt-12 grid gap-8 sm:grid-cols-2">
              {[[Wallet, 'Mobile Money d’abord', 'Vos clients paient avec le compte qu’ils utilisent déjà, sans carte bancaire.'], [ShieldCheck, 'Paiements contrôlés', 'Chaque paiement est vérifié auprès de SaaSPay avant toute livraison ou crédit.'], [BadgeCheck, 'Vendeurs vérifiés', 'Une boutique n’ouvre qu’après vérification de l’identité du vendeur.'], [MessageCircle, 'Clients et vendeurs reliés', 'Les acheteurs posent leurs questions avant d’acheter, sur le site.'], [BarChart3, 'Suivi en temps réel', 'Ventes, vues et revenus visibles depuis votre tableau de bord.'], [Zap, 'Livraison immédiate', 'Le produit s’ouvre dès que le paiement est confirmé.']].map(([I, t, d]) => {
                const Icon = I as typeof Wallet;
                return <li key={t as string}><Icon size={22} className="text-violet" /><p className="mt-3 text-lg font-semibold">{t as string}</p><p className="mt-1 leading-relaxed text-neutral-600">{d as string}</p></li>;
              })}
            </ul>
          </div>
          <div aria-hidden className="relative mx-auto w-full max-w-[300px]">
            <div className="absolute -inset-10 -z-10 rounded-full bg-violet/20 blur-3xl" />
            <div className="rounded-[44px] bg-ink p-3 shadow-[0_40px_80px_-30px_rgba(53,18,105,.7)]">
              <div className="overflow-hidden rounded-[34px] bg-white">
                <div className="flex items-center justify-between px-6 pb-2 pt-4 text-[11px] font-medium text-neutral-500"><span>09:41</span><span className="h-5 w-20 rounded-full bg-ink" /><span>4G</span></div>
                <div className="bg-violet px-5 pb-6 pt-4 text-white"><p className="text-xs text-white/70">Paiement sécurisé</p><p className="font-display mt-1 text-3xl font-semibold">{sample ? formatPrice(sample.finalPrice) : formatPrice(4900)}</p></div>
                <div className="space-y-4 px-5 py-5">
                  {sample && <div className="flex items-center gap-3"><div className="w-12 shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={sample.cover_variant} image={coverSrc(sample)} title={sample.title} type={sample.type} className="aspect-[3/4] w-full" /></div><p className="line-clamp-2 text-sm font-medium">{sample.title}</p></div>}
                  <div className="space-y-2">{['MTN MoMo', 'Moov Money', 'Celtiis Cash'].map((m, i) => <div key={m} className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${i === 0 ? 'border-violet bg-violet-50 font-medium text-violet-deep' : 'border-neutral-200 text-neutral-600'}`}>{m}<span className={`h-4 w-4 rounded-full border-2 ${i === 0 ? 'border-violet bg-violet' : 'border-neutral-300'}`} /></div>)}</div>
                  <div className="rounded-xl bg-ink py-3 text-center text-sm font-medium text-white">Confirmer le paiement</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────── Témoignages vérifiés ───────────────── */}
      {(verifiedReviews.length > 0 || testimonials.length > 0) && (
        <section className="bg-[#F4F0FC] py-20 md:py-28">
          <div className="container">
            <h2 className="font-display max-w-2xl text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Ils l’ont utilisé</h2>
            <p className="mt-3 text-neutral-600">{verifiedReviews.length ? 'Avis laissés par des clients ayant réellement acheté le produit sur OPALIS.' : 'Retours de nos premiers utilisateurs.'}</p>
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {verifiedReviews.length
                ? verifiedReviews.map((r) => (
                  <figure key={r.id} className="flex flex-col rounded-2xl bg-white p-7 ring-1 ring-neutral-200">
                    <Rating value={r.rating} size={13} />
                    {r.title && <p className="mt-4 font-semibold">{r.title}</p>}
                    <blockquote className="mt-2 flex-1 leading-relaxed text-neutral-700">« {r.body} »</blockquote>
                    <figcaption className="mt-6 flex items-center justify-between border-t hairline pt-4 text-sm"><span className="font-semibold">{r.author}</span><span className="inline-flex items-center gap-1 text-xs font-medium text-violet"><BadgeCheck size={14} />Achat vérifié</span></figcaption>
                  </figure>
                ))
                : testimonials.slice(0, 6).map((t) => (
                  <figure key={t.id} className="flex flex-col rounded-2xl bg-white p-7 ring-1 ring-neutral-200">
                    <Rating value={t.rating} size={13} />
                    <blockquote className="mt-4 flex-1 leading-relaxed text-neutral-700">« {t.body} »</blockquote>
                    <figcaption className="mt-6 border-t hairline pt-4 text-sm"><span className="block font-semibold">{t.name}</span><span className="text-xs text-neutral-500">{t.role}</span></figcaption>
                  </figure>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* ───────────────── FAQ ───────────────── */}
      {faqs.length > 0 && (
        <section className="bg-white py-20 md:py-24">
          <div className="container grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className="font-display text-4xl font-semibold tracking-[-0.03em]">Questions fréquentes</h2>
              <p className="mt-4 text-neutral-600">Vous ne trouvez pas votre réponse ? L’équipe répond sous 24 h ouvrées.</p>
              <Link href="/contact" className="btn-outline mt-6">Contacter le support</Link>
            </div>
            <Accordion items={faqs.map((f) => ({ q: f.question, a: f.answer }))} />
          </div>
        </section>
      )}

      {/* ───────────────── Appel final + newsletter ───────────────── */}
      <section className="bg-white pb-20 md:pb-28">
        <div className="container">
          <div className="relative isolate overflow-hidden rounded-3xl px-6 py-14 text-white md:px-16 md:py-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PHOTOS.team.src} alt="" aria-hidden loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1E0A3C] via-[#1E0A3C]/90 to-[#351269]/70" />
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] text-white md:text-5xl">Prêt à lancer votre activité en ligne ?</h2>
                <p className="mt-4 text-white/75">Créez votre compte gratuitement. Vendeurs : gardez {100 - market.commission} % de chaque vente. Recevez aussi nos nouveautés chaque semaine.</p>
                <Link href="/connexion?mode=inscription" className="btn btn-lg mt-8 bg-white text-ink hover:bg-violet-50">Commencer maintenant <ArrowRight size={18} /></Link>
              </div>
              <NewsletterForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
