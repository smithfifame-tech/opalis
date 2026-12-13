import { FlashCountdown } from '@/components/product/FlashCountdown';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { BadgeCheck, BookOpen, Check, Clock, FileText, Globe, Infinity as InfinityIcon, Layers, Lock, PlayCircle, ShieldCheck, Smartphone, Sparkles, MessageCircle, Gift } from 'lucide-react';
import { Breadcrumb, Price, Rating, SectionHeading } from '@/components/ui/Basics';
import { Accordion, Tabs } from '@/components/ui/Interactive';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ProductCard, cartPayload } from '@/components/product/ProductCard';
import { AddToCartButton, BuyNowButton } from '@/components/cart/CartButtons';
import { getProductBySlug, getReviews, getSimilar } from '@/lib/catalog';
import { formatDate, typeLabel, typeLabelPlural } from '@/lib/format';
import { getCurrentUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { hasAccess } from '@/lib/access';
import { coverSrc } from '@/lib/media';
import { formatPrice } from '@/lib/format';
import { FavoriteButton } from '@/components/engage/FavoriteButton';
import { ShareButton } from '@/components/engage/ShareButton';
import { ShareLinks } from '@/components/share/ShareLinks';
import { WhatsAppIcon } from '@/components/share/WhatsAppIcon';
import { ambassadorConfig, ambassadorLink, getAmbassador, rateFor } from '@/lib/ambassadors';
import { PreviewButton } from '@/components/engage/PreviewButton';
import { RecentlyViewed, TrackView } from '@/components/engage/Recent';
import { ScrollProgress } from '@/components/motion/Effects';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return p ? { title: p.title, description: p.subtitle } : { title: 'Produit introuvable' };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const [reviews, similar, user, seller, ambCfg] = await Promise.all([getReviews(p.id), getSimilar(p), getCurrentUser(), p.seller_id ? store().get('sellers', p.seller_id) : null, ambassadorConfig()]);
  const ambassador = user ? await getAmbassador(user.id) : null;
  const ambRate = rateFor(seller, ambCfg.defaultPercent);
  const ambGain = seller && user && seller.user_id === user.id ? 0 : Math.round((p.finalPrice * ambRate) / 100);
  const waNumber = seller?.whatsapp?.replace(/[^\d]/g, '') || null;
  const owned = await hasAccess(user, p.id) && p.type !== 'service';
  const reader = p.type === 'course' ? `/lecteur/video/${p.id}` : `/lecteur/ebook/${p.id}`;
  const specs = [
    p.format && [Layers, 'Format', p.format], p.pages && [FileText, 'Pages', `${p.pages}`], p.duration && [Clock, 'Durée', p.duration],
    p.level && [BookOpen, 'Niveau', p.level], [Globe, 'Langue', p.language], p.delivery_days && [Clock, 'Délai', `${p.delivery_days} jours ouvrés`],
    p.type !== 'service' && [InfinityIcon, 'Accès', 'Illimité, mises à jour incluses'],
  ].filter(Boolean) as [typeof Clock, string, string][];
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => r.rating === s).length }));
  const saved = { id: p.id, slug: p.slug, title: p.title, type: p.type, price: p.finalPrice, coverVariant: p.cover_variant, coverImage: coverSrc(p) };

  // Données structurées : Google peut afficher prix, note et disponibilité dans ses résultats
  const site = (process.env.SITE_URL || '').replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: p.subtitle || p.description.slice(0, 300), sku: p.id,
    ...(coverSrc(p) ? { image: coverSrc(p)!.startsWith('http') ? coverSrc(p) : `${site}${coverSrc(p)}` } : {}),
    ...(p.sellerName ? { brand: { '@type': 'Brand', name: p.sellerName } } : {}),
    offers: { '@type': 'Offer', price: p.finalPrice, priceCurrency: p.currency || 'XOF', availability: 'https://schema.org/InStock', url: `${site}/produit/${p.slug}` },
    ...(p.reviews_count > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(p.rating.toFixed(1)), reviewCount: p.reviews_count } } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <ScrollProgress />
      <TrackView product={saved} />
      <div className="container pt-8"><Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: typeLabelPlural[p.type], href: p.type === 'course' ? '/formations' : p.type === 'service' ? '/services' : `/boutique?type=${p.type}` }, { label: p.title }]} /></div>
      <section className="container grid gap-12 py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <ProductGallery p={p} />
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge-violet">{typeLabel[p.type]}</span>
            {p.categoryName && <span className="badge-outline">{p.categoryName}</span>}
            {p.sponsored && <span className="badge gap-1 bg-violet text-white"><Sparkles size={11} />À la une</span>}
            {p.promoPercent ? <span className="badge-solid">Promotion -{p.promoPercent} %</span> : p.badge && <span className="badge-ink">{p.badge}</span>}
          </div>
          {p.promoPercent && p.promoEndsAt ? <FlashCountdown endsAt={p.promoEndsAt} percent={p.promoPercent} flash={p.flash} className="mt-4" /> : null}
          <h1 className="mt-5 text-display-md">{p.title}</h1>
          <p className="mt-3 text-lg text-neutral-600">{p.subtitle}</p>
          {p.sellerName && p.sellerSlug && (
            <Link href={`/vendeurs/${p.sellerSlug}`} className="group mt-4 inline-flex items-center gap-2.5 rounded-full border border-neutral-200 py-1 pl-1 pr-4 text-sm transition hover:border-violet hover:bg-violet-50">
              {p.sellerLogo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={p.sellerLogo} alt="" className="h-7 w-7 rounded-full object-cover" />
                : <span className="grid h-7 w-7 place-items-center rounded-full bg-violet text-xs font-semibold text-white">{p.sellerName.slice(0, 1).toUpperCase()}</span>}
              <span>Vendu par <strong className="group-hover:text-violet-deep">{p.sellerName}</strong></span><BadgeCheck size={15} className="text-violet" />
            </Link>
          )}
          {p.sellerSlug && (
            <Link href={`/compte/messages/nouveau?vendeur=${encodeURIComponent(p.sellerSlug)}&produit=${encodeURIComponent(p.slug)}`} className="ml-2 mt-4 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-4 py-1.5 text-sm font-medium text-violet-deep transition hover:bg-violet hover:text-white">
              <MessageCircle size={15} />Contacter le vendeur
            </Link>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm"><Rating value={p.rating} count={p.reviews_count} /><span className="text-neutral-500">{p.sales_count.toLocaleString('fr-FR')} {p.type === 'service' ? 'commandes' : 'ventes'}</span></div>

          <div className="mt-8 rounded-xl border border-neutral-200 p-6">
            <div className="flex items-end justify-between gap-4">
              <div>{p.type === 'service' && <p className="text-sm text-neutral-500">À partir de</p>}<Price value={p.finalPrice} compareAt={p.compareAt} size="lg" /></div>
              {p.compareAt && <span className="badge-solid">Économisez {Math.round((1 - p.finalPrice / p.compareAt) * 100)} %</span>}
            </div>
            {owned ? (
              <div className="mt-6 space-y-3">
                <p className="flex items-center gap-2 rounded-md bg-violet-50 px-4 py-3 text-sm text-violet-deep"><BadgeCheck size={17} /> Ce produit est dans votre bibliothèque.</p>
                <Link href={reader} className="btn-primary btn-lg w-full">{p.type === 'course' ? <PlayCircle size={18} /> : <BookOpen size={18} />} {p.type === 'course' ? 'Continuer la formation' : 'Lire maintenant'}</Link>
              </div>
            ) : (
              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                <BuyNowButton product={cartPayload(p)} className="btn-lg" label={p.type === 'service' ? 'Commander' : 'Acheter maintenant'} />
                <AddToCartButton product={cartPayload(p)} className="btn-lg" />
              </div>
            )}
            {!owned && p.preview_path && <PreviewButton productId={p.id} title={p.title} type={p.type} poster={coverSrc(p)} />}
            <ul className="mt-6 space-y-2.5 border-t hairline pt-5 text-sm text-neutral-600">
              <li className="flex items-center gap-2.5"><ShieldCheck size={16} className="text-violet" />Paiement Mobile Money sécurisé via SaaSPay</li>
              <li className="flex items-center gap-2.5"><Lock size={16} className="text-violet" />{p.type === 'service' ? 'Prise de contact sous 24 h après paiement' : 'Accès débloqué dès la confirmation du paiement'}</li>
              <li className="flex items-center gap-2.5"><Smartphone size={16} className="text-violet" />Ordinateur, tablette et mobile</li>
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <ShareButton title={p.title} path={`/produit/${p.slug}`} price={formatPrice(p.finalPrice)} />
            <div className="flex items-center gap-2">
              {waNumber && <a href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Bonjour, j’ai une question sur « ${p.title} » (OPALIS).`)}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white hover:bg-[#1ebe5a]"><WhatsAppIcon size={15} />Le vendeur sur WhatsApp</a>}
              <FavoriteButton product={saved} className="border border-neutral-200" />
            </div>
          </div>

          {ambGain > 0 && (
            <div className="mt-5 rounded-xl bg-[#F4F0FC] p-5">
              <p className="flex items-center gap-2 font-semibold text-violet-deep"><Gift size={17} />Gagnez {formatPrice(ambGain)} en recommandant ce produit</p>
              {ambassador
                ? <div className="mt-3"><ShareLinks compact url={ambassadorLink(ambassador.code, `/produit/${p.slug}`)} text={`Je te recommande « ${p.title} » sur OPALIS :`} /></div>
                : <p className="mt-1 text-sm text-neutral-600">Devenez ambassadeur gratuitement : partagez votre lien et touchez {ambRate} % de chaque vente. <Link href="/compte/ambassadeur" className="font-medium text-violet underline">Obtenir mon lien</Link></p>}
            </div>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-neutral-200 bg-neutral-200">
            {specs.map(([I, k, v]) => (
              <div key={k} className="bg-white p-4"><dt className="flex items-center gap-1.5 text-xs text-neutral-500"><I size={13} />{k}</dt><dd className="mt-1 text-sm font-medium">{v}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container pb-20">
        <Tabs tabs={[
          { label: 'Description', content: (
            <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
              <div><p className="text-lg leading-relaxed text-ink">{p.description}</p>
                <h3 className="mt-10 text-xl font-semibold">Caractéristiques</h3>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">{p.features.map((f) => <li key={f} className="flex gap-3 rounded-lg border border-neutral-200 p-4 text-sm"><Check size={18} className="shrink-0 text-violet" />{f}</li>)}</ul>
              </div>
              <div className="rounded-xl bg-violet-deep p-7 text-white">
                <p className="text-sm uppercase tracking-wider text-violet-200">Contenu inclus</p>
                <ul className="mt-5 space-y-3">{p.includes.map((i) => <li key={i} className="flex gap-3"><BadgeCheck size={18} className="shrink-0 text-violet-200" />{i}</li>)}</ul>
              </div>
            </div>) },
          ...(p.curriculum.length ? [{ label: 'Programme', count: p.curriculum.reduce((s, m) => s + m.lessons.length, 0), content: (
            <div className="max-w-3xl space-y-4">
              {p.curriculum.map((m, i) => (
                <div key={m.title} className="rounded-lg border border-neutral-200">
                  <div className="flex items-center justify-between border-b hairline bg-neutral-50 px-5 py-4"><p className="font-semibold"><span className="mr-3 font-mono text-violet">{String(i + 1).padStart(2, '0')}</span>{m.title}</p><span className="text-xs text-neutral-500">{m.lessons.length} leçons</span></div>
                  <ul>{m.lessons.map((l) => <li key={l.title} className="flex items-center justify-between px-5 py-3 text-sm"><span className="flex items-center gap-3"><PlayCircle size={15} className="text-neutral-400" />{l.title}</span><span className="font-mono text-neutral-500">{l.duration}</span></li>)}</ul>
                </div>
              ))}
            </div>) }] : []),
          { label: 'Avis vérifiés', count: reviews.length, content: (
            <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
              <div>
                <p className="text-5xl font-semibold tracking-tight text-violet-deep tabular">{p.rating.toFixed(1)}</p>
                <Rating value={p.rating} /><p className="mt-1 text-sm text-neutral-500">{reviews.length} avis</p>
                <div className="mt-6 space-y-2">{dist.map((d) => (
                  <div key={d.s} className="flex items-center gap-3 text-sm"><span className="w-3 tabular">{d.s}</span><div className="h-2 flex-1 rounded-full bg-violet-50"><div className="h-2 rounded-full bg-violet" style={{ width: `${reviews.length ? (d.n / reviews.length) * 100 : 0}%` }} /></div><span className="w-4 text-neutral-500 tabular">{d.n}</span></div>
                ))}</div>
              </div>
              <ul className="space-y-4">{reviews.map((r) => (
                <li key={r.id} className="rounded-lg border border-neutral-200 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2"><Rating value={r.rating} size={13} />{r.verified && <span className="inline-flex items-center gap-1 text-xs font-medium text-violet"><BadgeCheck size={14} />Achat vérifié</span>}</div>
                  <p className="mt-3 font-semibold">{r.title}</p><p className="mt-1.5 text-neutral-600">{r.body}</p>
                  <p className="mt-4 text-xs text-neutral-500">{r.author} · {formatDate(r.created_at)}</p>
                </li>))}
                {!reviews.length && <li className="rounded-lg border border-dashed border-neutral-300 p-8 text-center text-neutral-500">Aucun avis pour le moment. Les avis sont réservés aux clients ayant acheté ce produit.</li>}
              </ul>
            </div>) },
          ...(p.faq.length ? [{ label: 'FAQ', content: <div className="max-w-3xl"><Accordion items={p.faq.map((f) => ({ q: f.q, a: f.a }))} /></div> }] : []),
        ]} />
      </section>

      <RecentlyViewed excludeId={p.id} />

      {similar.length > 0 && (
        <section className="section border-t hairline bg-violet-50/50">
          <div className="container">
            <SectionHeading eyebrow="Vous aimerez aussi" title="Produits similaires" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{similar.map((s) => <ProductCard key={s.id} p={s} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
