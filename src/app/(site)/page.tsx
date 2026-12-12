import Link from 'next/link';
import { ArrowRight, BadgeCheck, Lock, MessageCircle, Package, Search, ShoppingBag, Sparkles, Store, Wallet, Zap } from 'lucide-react';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { ProductCard, cartPayload } from '@/components/product/ProductCard';
import { Rating } from '@/components/ui/Basics';
import { Accordion, Carousel } from '@/components/ui/Interactive';
import { BuyNowButton } from '@/components/cart/CartButtons';
import { NewsletterForm } from '@/components/home/Newsletter';
import { ShopAvatar } from '@/components/engage/ShopAvatar';
import { FacebookEmbed, FacebookGlyph, FollowOnFacebook } from '@/components/seller/FacebookPage';
import { decorate, getCategories, getFaqs, getTestimonials, productsWhere, typeCounts, type ProductView } from '@/lib/catalog';
import { sponsoredFacebookPages, sponsoredProducts } from '@/lib/boosts';
import { marketplaceConfig } from '@/lib/marketplace';
import { listShops } from '@/lib/shops';
import { proConfig } from '@/lib/pro';
import { formatPrice, typeLabelPlural } from '@/lib/format';
import { PHOTOS } from '@/lib/photos';
import { autoBannerSrc, coverSrc, shopBannerSrc } from '@/lib/media';

export const dynamic = 'force-dynamic';

/* Accueil OPALIS — conçu par Lionel.
   Idée directrice : ce sont les produits eux-mêmes qui présentent la place de marché.
   Le « mur de couvertures » du haut de page est le seul élément animé ; le reste reste calme. */

function Cover({ p, className = '' }: { p: ProductView; className?: string }) {
  return (
    <Link href={`/produit/${p.slug}`} className={`block overflow-hidden rounded-[6px] shadow-[0_24px_48px_-20px_rgba(0,0,0,.65)] ring-1 ring-white/10 transition-transform duration-500 hover:-translate-y-1 ${className}`} aria-label={p.title} tabIndex={-1}>
      <ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="aspect-[3/4] w-full" />
    </Link>
  );
}

/** Colonne qui défile verticalement en boucle (contenu doublé pour une boucle sans à-coup). */
function WallColumn({ items, speed, offset = 0 }: { items: ProductView[]; speed: 'slow' | 'fast'; offset?: number }) {
  if (!items.length) return null;
  const list = [...items.slice(offset), ...items.slice(0, offset)];
  return (
    <div className="flex flex-col gap-4 overflow-hidden">
      <div className={`flex flex-col gap-4 ${speed === 'slow' ? 'animate-rise-slow' : 'animate-rise-fast'} motion-reduce:animate-none hover:[animation-play-state:paused]`}>
        {[...list, ...list].map((p, i) => <Cover key={`${p.id}-${i}`} p={p} />)}
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [all, newest, bestsellers, testimonials, faqs, counts, cats, sponsored, fbPages, shops, market, pro] = await Promise.all([
    productsWhere({}, 40), productsWhere({}, 8, 'created_at'), productsWhere({ bestseller: true }, 8), getTestimonials(), getFaqs(['general', 'payment']),
    typeCounts(), getCategories(), sponsoredProducts(6).then(decorate), sponsoredFacebookPages(3), listShops(6), marketplaceConfig(), proConfig(),
  ]);
  const totalProducts = Object.values(counts).reduce((a, b) => a + b, 0);
  const totalSales = all.reduce((t, p) => t + p.sales_count, 0);
  const wall = all.length >= 6 ? all : [...all, ...all, ...all].slice(0, Math.max(6, all.length));
  const third = Math.ceil(wall.length / 3);
  const cols = [wall.slice(0, third), wall.slice(third, third * 2), wall.slice(third * 2)].map((c) => (c.length ? c : wall));
  const top = bestsellers[0] ?? all[0];
  const sample = top ?? null;
  const popularCats = [...cats].sort((a, b) => b.count - a.count).slice(0, 5);
  const byType = (t: string) => all.filter((p) => p.type === t);
  const kinds = [
    { kind: 'ebook', href: '/boutique?type=ebook', line: 'Guides et méthodes à lire sur téléphone, tablette ou ordinateur.' },
    { kind: 'course', href: '/formations', line: 'Cours vidéo par chapitres, avec reprise là où vous vous êtes arrêté.' },
    { kind: 'document', href: '/boutique?type=document', line: 'Modèles, contrats, tableaux et kits prêts à remplir.' },
    { kind: 'service', href: '/services', line: 'Prestations réalisées par des professionnels, à prix affiché.' },
  ] as const;

  return (
    <>
      {/* ───────────────── HERO : le mur de couvertures ───────────────── */}
      <section className="relative isolate overflow-hidden bg-[#1E0A3C] text-white">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(80%_70%_at_85%_20%,#6428C8_0%,transparent_60%),radial-gradient(60%_60%_at_0%_100%,#351269_0%,transparent_70%)]" />
        <div className="container grid grid-cols-1 items-center gap-12 py-16 md:py-20 lg:grid-cols-[1.02fr_1fr] lg:gap-8 lg:py-0 [&>*]:min-w-0">
          <div className="min-w-0 lg:py-28">
            <p className="flex items-center gap-2 text-sm text-violet-200"><Store size={16} />La place de marché des créateurs numériques</p>
            <h1 className="font-display mt-6 text-white text-[44px] font-semibold leading-[0.98] tracking-[-0.035em] sm:text-6xl lg:text-[78px]">
              Le savoir des créateurs, prêt à télécharger.
            </h1>
            <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-white/75">
              Ebooks, formations vidéo, modèles et services vendus directement par leurs auteurs. Vous payez en Mobile Money, votre produit s’ouvre aussitôt.
            </p>
            <form action="/boutique" method="get" role="search" className="mt-9 flex max-w-xl items-center gap-2 rounded-xl bg-white p-2 text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,.8)]">
              <Search size={20} className="ml-2 shrink-0 text-neutral-400" />
              <label htmlFor="home-q" className="sr-only">Rechercher un produit</label>
              <input id="home-q" name="q" placeholder="Marketing, Excel, couture, business plan…" className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-neutral-400" />
              <button className="h-11 shrink-0 rounded-lg bg-violet px-4 text-[15px] font-medium text-white transition hover:bg-violet-700 sm:px-5">Rechercher</button>
            </form>
            {popularCats.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2 text-sm">
                {popularCats.map((c) => <Link key={c.id} href={`/boutique?categorie=${c.slug}`} className="rounded-full border border-white/20 px-3.5 py-1.5 text-white/80 transition hover:border-white hover:text-white">{c.name}</Link>)}
              </div>
            )}
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/10 pt-7 text-sm text-white/65">
              <span><strong className="font-display text-2xl font-semibold text-white">{totalProducts}</strong> produits en ligne</span>
              <span><strong className="font-display text-2xl font-semibold text-white">{Math.max(shops.length, 1)}</strong> {shops.length > 1 ? 'boutiques certifiées' : 'boutique certifiée'}</span>
              {totalSales > 0 && <span><strong className="font-display text-2xl font-semibold text-white">{totalSales.toLocaleString('fr-FR')}</strong> ventes</span>}
            </div>
          </div>
          <div aria-hidden className="wall-mask relative hidden h-[640px] grid-cols-3 gap-4 sm:grid lg:h-[760px] [transform:rotate(-4deg)_translateX(4%)]">
            <WallColumn items={cols[0]} speed="slow" />
            <div className="pt-24"><WallColumn items={cols[1]} speed="fast" offset={1} /></div>
            <WallColumn items={cols[2]} speed="slow" offset={2} />
          </div>
        </div>
      </section>

      {/* ───────────────── Garanties ───────────────── */}
      <section className="border-b hairline bg-white">
        <div className="container grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[[Lock, 'Paiement vérifié', 'MTN MoMo, Moov Money ou Celtiis Cash, contrôlé avant toute livraison.'], [Zap, 'Accès immédiat', 'Le produit apparaît dans votre bibliothèque dès le paiement confirmé.'], [BadgeCheck, 'Vendeurs certifiés', 'Chaque boutique est ouverte après vérification d’identité.'], [MessageCircle, 'Vendeur joignable', 'Posez vos questions avant d’acheter, directement sur le site.']].map(([I, t, d]) => {
            const Icon = I as typeof Lock;
            return <div key={t as string} className="flex gap-3"><Icon size={20} className="mt-0.5 shrink-0 text-violet" /><div><p className="font-semibold">{t as string}</p><p className="mt-1 text-sm leading-relaxed text-neutral-600">{d as string}</p></div></div>;
          })}
        </div>
      </section>

      {/* ───────────────── À la une ───────────────── */}
      {sponsored.length > 0 && (
        <section className="bg-white py-20 md:py-24">
          <div className="container">
            <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div><h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">À la une cette semaine</h2><p className="mt-3 max-w-xl text-neutral-600">Les produits que leurs créateurs ont choisi de mettre en avant.</p></div>
              <Link href="/vendeur/boosts" className="inline-flex items-center gap-2 text-sm font-medium text-violet hover:underline"><Sparkles size={16} />Mettre mon produit à la une</Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">{sponsored.slice(0, 3).map((p) => <ProductCard key={p.id} p={p} hideFavorite />)}</div>
          </div>
        </section>
      )}

      {/* ───────────────── Comment acheter : le téléphone ───────────────── */}
      <section className="overflow-hidden bg-[#F4F0FC] py-20 md:py-28">
        <div className="container grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <div aria-hidden className="relative mx-auto w-full max-w-[300px]">
            <div className="absolute -inset-10 -z-10 rounded-full bg-violet/20 blur-3xl" />
            <div className="rounded-[44px] bg-ink p-3 shadow-[0_40px_80px_-30px_rgba(53,18,105,.7)]">
              <div className="overflow-hidden rounded-[34px] bg-white">
                <div className="flex items-center justify-between px-6 pb-2 pt-4 text-[11px] font-medium text-neutral-500"><span>09:41</span><span className="h-5 w-20 rounded-full bg-ink" /><span>4G</span></div>
                <div className="bg-violet px-5 pb-6 pt-4 text-white"><p className="text-xs text-white/70">Paiement sécurisé</p><p className="font-display mt-1 text-3xl font-semibold">{sample ? formatPrice(sample.finalPrice) : '4 900 FCFA'}</p></div>
                <div className="space-y-4 px-5 py-5">
                  {sample && <div className="flex items-center gap-3"><div className="w-12 shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={sample.cover_variant} image={coverSrc(sample)} title={sample.title} type={sample.type} className="aspect-[3/4] w-full" /></div><p className="line-clamp-2 text-sm font-medium">{sample.title}</p></div>}
                  <div className="space-y-2">
                    {['MTN MoMo', 'Moov Money', 'Celtiis Cash'].map((m, i) => <div key={m} className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${i === 0 ? 'border-violet bg-violet-50 font-medium text-violet-deep' : 'border-neutral-200 text-neutral-600'}`}>{m}<span className={`h-4 w-4 rounded-full border-2 ${i === 0 ? 'border-violet bg-violet' : 'border-neutral-300'}`} /></div>)}
                  </div>
                  <div className="rounded-xl bg-ink py-3 text-center text-sm font-medium text-white">Confirmer le paiement</div>
                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500"><Lock size={11} />Vérifié par SaaSPay</p>
                </div>
              </div>
            </div>
          </div>
          <div>
            <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Acheter prend moins de deux minutes.</h2>
            <p className="mt-4 max-w-xl text-lg text-neutral-600">Pas de carte bancaire : le compte Mobile Money que vous utilisez déjà suffit.</p>
            <ol className="mt-10 space-y-7">
              {[['Choisissez', 'Lisez la description, les avis et l’extrait gratuit. Une question ? Écrivez au vendeur.'], ['Payez depuis votre téléphone', 'Validez sur la page sécurisée avec MTN MoMo, Moov Money ou Celtiis Cash.'], ['Ouvrez votre produit', 'Il apparaît dans votre bibliothèque et vous recevez votre code d’accès par e-mail.']].map(([t, d], i) => (
                <li key={t} className="flex gap-5">
                  <span className="font-display grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet text-lg font-semibold text-white">{i + 1}</span>
                  <div><p className="text-lg font-semibold">{t}</p><p className="mt-1 max-w-md leading-relaxed text-neutral-600">{d}</p></div>
                </li>
              ))}
            </ol>
            <Link href="/boutique" className="btn-primary btn-lg mt-10">Explorer le catalogue <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>

      {/* ───────────────── Nouveautés ───────────────── */}
      {newest.length > 0 && (
        <section className="bg-white py-20 md:py-28">
          <div className="container">
            <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div><h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Fraîchement publiés</h2><p className="mt-3 text-neutral-600">Les derniers produits mis en vente par les créateurs.</p></div>
              <Link href="/boutique?tri=nouveautes" className="btn-outline">Toutes les nouveautés</Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">{newest.map((p) => <ProductCard key={p.id} p={p} hideFavorite />)}</div>
          </div>
        </section>
      )}

      {/* ───────────────── Familles de produits : grandes lignes typographiques ───────────────── */}
      <section className="border-t hairline bg-white py-20 md:py-24">
        <div className="container">
          <h2 className="font-display mb-10 text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Que voulez-vous apprendre ?</h2>
          <ul className="border-t border-ink">
            {kinds.map((k) => {
              const items = byType(k.kind).slice(0, 3);
              return (
                <li key={k.kind} className="border-b border-ink/15">
                  <Link href={k.href} className="group grid items-center gap-4 py-7 md:grid-cols-[1fr_1.2fr_auto] md:gap-10">
                    <span className="font-display text-4xl font-semibold tracking-[-0.03em] transition-colors group-hover:text-violet md:text-6xl">{typeLabelPlural[k.kind]}</span>
                    <span className="max-w-md text-neutral-600">{k.line} <span className="whitespace-nowrap font-medium text-ink">{counts[k.kind]} en ligne</span></span>
                    <span aria-hidden className="relative hidden h-24 w-40 md:block">
                      {items.map((p, i) => (
                        <span key={p.id} className="absolute top-0 w-16 overflow-hidden rounded-[3px] shadow-lift transition-transform duration-500 group-hover:-translate-y-1" style={{ left: i * 40, transform: `rotate(${(i - 1) * 7}deg)`, zIndex: 3 - i }}>
                          <ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="aspect-[3/4] w-full" />
                        </span>
                      ))}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ───────────────── Meilleures ventes ───────────────── */}
      {top && bestsellers.length > 0 && (
        <section className="bg-[#F4F0FC] py-20 md:py-28">
          <div className="container">
            <h2 className="font-display mb-10 text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Les plus achetés</h2>
            <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center [&>*]:min-w-0">
              <div className="relative overflow-hidden rounded-2xl bg-[#1E0A3C] p-8 text-white md:p-12">
                <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet opacity-60 blur-2xl" />
                <div className="relative grid grid-cols-[1fr_110px] items-end gap-6 sm:grid-cols-[1fr_150px]">
                  <div>
                    <p className="text-sm text-violet-200">Numéro 1 des ventes</p>
                    <h3 className="font-display mt-3 text-3xl font-semibold leading-tight text-white">{top.title}</h3>
                    <p className="mt-3 text-white/70">{top.subtitle}</p>
                    <p className="mt-4 text-sm text-white/60">{top.sales_count.toLocaleString('fr-FR')} ventes{top.reviews_count ? `, noté ${top.rating.toFixed(1)}/5` : ''}{top.sellerName ? `, par ${top.sellerName}` : ''}</p>
                  </div>
                  <Cover p={top} />
                </div>
                <div className="relative mt-8 flex flex-wrap items-center gap-4">
                  <span className="font-display text-3xl font-semibold">{formatPrice(top.finalPrice)}</span>
                  <BuyNowButton product={cartPayload(top)} className="bg-white text-ink hover:bg-violet-50" />
                </div>
              </div>
              {bestsellers.length > 1 && (
                <Carousel label="Meilleures ventes">
                  {bestsellers.slice(1).map((p) => <div key={p.id} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[300px]"><ProductCard p={p} hideFavorite /></div>)}
                </Carousel>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ───────────────── Vendre : la fenêtre du site vendeur ───────────────── */}
      <section className="relative isolate overflow-hidden bg-[#1E0A3C] py-24 text-white md:py-32">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_100%_100%,#6428C8_0%,transparent_65%)]" />
        <div className="container grid items-center gap-16 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <h2 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.03em] text-white md:text-6xl">Vous créez ? Recevez votre propre site de vente.</h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">Chaque vendeur certifié reçoit gratuitement un site à son nom, avec son logo et ses couleurs. OPALIS encaisse les paiements Mobile Money et livre vos clients ; vous gardez {100 - market.commission} % de chaque vente.</p>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2">
              {[[Store, 'Site gratuit', 'Nom, logo, couleurs, textes : tout se règle depuis votre tableau de bord.'], [MessageCircle, 'Messagerie clients', 'Les acheteurs vous écrivent, vous répondez sur le site.'], [FacebookGlyph, 'Page Facebook liée', 'Votre fil Facebook s’affiche sur votre boutique.'], [Wallet, 'Retraits Mobile Money', `Vos gains partent sur votre numéro dès ${formatPrice(market.minWithdrawal)}.`], [Sparkles, `Offre Pro, ${pro.price.toLocaleString('fr-FR')} FCFA par mois`, 'Un assistant IA crée votre site, rédige vos fiches et prépare vos réponses.'], [Package, 'Tous les formats', 'PDF, vidéos, modèles ou prestations sur devis.']].map(([I, t, d]) => {
                const Icon = I as typeof Store;
                return <li key={t as string} className="flex gap-3"><Icon size={20} className="mt-0.5 shrink-0 text-violet-200" /><div><p className="font-semibold">{t as string}</p><p className="mt-1 text-sm leading-relaxed text-white/60">{d as string}</p></div></li>;
              })}
            </ul>
            <div className="mt-11 flex flex-wrap gap-3">
              <Link href="/devenir-vendeur" className="btn-white btn-lg">Ouvrir ma boutique</Link>
              <Link href="/vendeurs" className="btn btn-lg border border-white/25 text-white hover:bg-white/10">Voir les boutiques</Link>
            </div>
          </div>
          {/* Fenêtre de navigateur : aperçu d'un site vendeur */}
          <div aria-hidden className="relative">
            <div className="overflow-hidden rounded-2xl bg-white text-ink shadow-[0_50px_100px_-40px_rgba(0,0,0,.9)] ring-1 ring-white/20 [transform:perspective(1600px)_rotateY(-8deg)_rotateX(3deg)]">
              <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-neutral-300" /><span className="h-3 w-3 rounded-full bg-neutral-300" /><span className="h-3 w-3 rounded-full bg-neutral-300" />
                <span className="ml-3 flex-1 truncate rounded-md bg-white px-3 py-1 text-xs text-neutral-500 ring-1 ring-neutral-200">opalis-store.vercel.app/s/{shops[0]?.s.slug ?? 'votre-boutique'}</span>
              </div>
              <div className="relative h-36 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shops[0] ? (shopBannerSrc(shops[0].s) ?? autoBannerSrc(shops[0].s)) : PHOTOS.laptop.src} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-[#0F7B5F] opacity-80 mix-blend-multiply" />
                <div className="absolute inset-0 flex flex-col justify-end p-5 text-white"><p className="font-display text-2xl font-semibold">{shops[0]?.s.shop_name ?? 'Votre boutique'}</p><p className="text-sm text-white/80">Votre slogan, vos couleurs, vos produits.</p></div>
              </div>
              <div className="grid grid-cols-3 gap-3 p-5">
                {(all.slice(0, 3).length ? all.slice(0, 3) : []).map((p) => (
                  <div key={p.id} className="rounded-lg border border-neutral-200 p-2">
                    <div className="overflow-hidden rounded-[3px]"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="aspect-[3/4] w-full" /></div>
                    <p className="mt-2 line-clamp-1 text-[11px] font-medium">{p.title}</p>
                    <p className="mt-1 rounded bg-[#0F7B5F] py-1 text-center text-[10px] font-medium text-white">{formatPrice(p.finalPrice)}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-6 -left-4 flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-ink shadow-lift md:-left-10">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-violet text-white"><ShoppingBag size={16} /></span>
              <div className="text-sm"><p className="font-semibold">Nouvelle vente</p><p className="text-neutral-500">Payée en MTN MoMo</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────── Boutiques ───────────────── */}
      {shops.length > 0 && (
        <section className="bg-white py-20 md:py-28">
          <div className="container">
            <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div><h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Les créateurs</h2><p className="mt-3 max-w-xl text-neutral-600">Des vendeurs dont l’identité est vérifiée. Visitez leur site ou écrivez-leur avant d’acheter.</p></div>
              <Link href="/vendeurs" className="btn-outline">Toutes les boutiques</Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map(({ s, products, sales, rating }) => (
                <Link key={s.id} href={`/s/${s.slug}`} className="group block overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-violet">
                  <div className="relative h-32 overflow-hidden bg-[#1E0A3C]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={shopBannerSrc(s) ?? autoBannerSrc(s)} alt="" loading="lazy" className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${shopBannerSrc(s) ? '' : 'opacity-60 grayscale'}`} />
                    {s.facebook_page_url && <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-white text-violet-deep"><FacebookGlyph size={14} /></span>}
                  </div>
                  <div className="px-6 pb-6">
                    <div className="-mt-8 w-fit rounded-full bg-white p-1"><ShopAvatar seller={s} size={60} /></div>
                    <p className="font-display mt-3 text-xl font-semibold group-hover:text-violet-deep">{s.shop_name}</p>
                    {s.specialty && <p className="text-sm text-neutral-500">{s.specialty}</p>}
                    <p className="mt-3 line-clamp-2 text-sm text-neutral-600">{s.bio}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1"><Package size={13} />{products} produit{products > 1 ? 's' : ''}</span>
                      {sales > 0 && <span className="inline-flex items-center gap-1"><ShoppingBag size={13} />{sales.toLocaleString('fr-FR')} vente{sales > 1 ? 's' : ''}</span>}
                      {rating && <Rating value={rating} size={12} />}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ───────────────── Pages Facebook boostées ───────────────── */}
      {fbPages.length > 0 && (
        <section className="bg-[#F4F0FC] py-20">
          <div className="container">
            <h2 className="font-display mb-10 text-4xl font-semibold tracking-[-0.03em]">Suivez les créateurs sur Facebook</h2>
            <div className={`grid gap-6 ${fbPages.length === 1 ? 'max-w-xl' : fbPages.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
              {fbPages.map((s) => (
                <div key={s.id} className="min-w-0">
                  <div className="mb-3 flex items-center gap-3">
                    <ShopAvatar seller={s} size={40} />
                    <div className="min-w-0 flex-1"><Link href={`/s/${s.slug}`} className="block truncate font-semibold hover:text-violet-deep">{s.facebook_page_name || s.shop_name}</Link><span className="text-xs text-neutral-500">Sponsorisé</span></div>
                    <FollowOnFacebook url={s.facebook_page_url!} label="Suivre" className="btn-violet btn-sm" />
                  </div>
                  <FacebookEmbed url={s.facebook_page_url!} name={s.facebook_page_name ?? s.shop_name} height={420} smallHeader />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ───────────────── Témoignages ───────────────── */}
      {testimonials.length > 0 && (
        <section className="bg-white py-20 md:py-28">
          <div className="container">
            <h2 className="font-display mb-12 max-w-2xl text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Ce qu’en disent les acheteurs</h2>
            <div className="grid gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.slice(0, 6).map((t) => (
                <figure key={t.id} className="border-l-2 border-violet pl-6">
                  <Rating value={t.rating} size={13} />
                  <blockquote className="mt-4 text-[17px] leading-relaxed text-ink">« {t.body} »</blockquote>
                  <figcaption className="mt-5 flex items-center gap-3">
                    {t.photo && <span className="duotone h-10 w-10 shrink-0 rounded-full"><img src={t.photo} alt="" loading="lazy" /></span>}
                    <span><span className="block text-sm font-semibold">{t.name}</span><span className="text-xs text-neutral-500">{t.role}</span></span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ───────────────── Le créateur d'OPALIS ───────────────── */}
      <section className="border-y hairline bg-[#F4F0FC] py-20 md:py-24">
        <div className="container grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-16">
          <div aria-hidden className="font-display grid h-40 w-40 place-items-center rounded-full bg-[#1E0A3C] text-[88px] font-semibold leading-none text-white shadow-[0_30px_60px_-30px_rgba(53,18,105,.8)] md:h-52 md:w-52 md:text-[120px]">L</div>
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Conçu par Lionel</h2>
            <p className="mt-5 text-lg leading-relaxed text-neutral-700">OPALIS est imaginé et développé par Lionel. L’idée est simple : permettre à chaque créateur de vendre son savoir en ligne avec les moyens de paiement que tout le monde utilise déjà, et donner à chacun un vrai site de vente, sans frais de départ.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/a-propos" className="btn-primary">Découvrir le projet</Link>
              <Link href="/contact" className="btn-outline">Écrire à l’équipe</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────── FAQ ───────────────── */}
      {faqs.length > 0 && (
        <section className="bg-white py-20 md:py-24">
          <div className="container grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className="font-display text-4xl font-semibold tracking-[-0.03em]">Questions fréquentes</h2>
              <p className="mt-4 text-neutral-600">Une question sur un produit ? Écrivez au vendeur depuis sa fiche. Pour le reste, l’équipe répond sous 24 h ouvrées.</p>
              <Link href="/contact" className="btn-outline mt-6">Contacter le support</Link>
            </div>
            <Accordion items={faqs.map((f) => ({ q: f.question, a: f.answer }))} />
          </div>
        </section>
      )}

      {/* ───────────────── Newsletter ───────────────── */}
      <section className="bg-white pb-20 md:pb-28">
        <div className="container">
          <div className="relative overflow-hidden rounded-3xl bg-[#1E0A3C] px-6 py-14 text-white md:px-16 md:py-20">
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_80%_at_100%_0%,#6428C8_0%,transparent_60%)]" />
            <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] text-white md:text-5xl">Les nouveautés, une fois par semaine.</h2>
                <p className="mt-4 text-white/70">Nouveaux produits, offres réservées aux abonnés et ressources gratuites. Désinscription en un clic.</p>
              </div>
              <NewsletterForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
