import type { Metadata } from 'next';
import { PAGE_BG } from '@/lib/photos';
import Link from 'next/link';
import { ArrowRight, BarChart3, Clock, PlayCircle } from 'lucide-react';
import { Breadcrumb, Price, Rating, SectionHeading } from '@/components/ui/Basics';
import { VideoMockup } from '@/components/illustrations/Mockups';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { AddToCartButton } from '@/components/cart/CartButtons';
import { cartPayload } from '@/components/product/ProductCard';
import { getCategories, listProducts } from '@/lib/catalog';
import { PHOTOS } from '@/lib/photos';
import { coverSrc } from '@/lib/media';

export const metadata: Metadata = { title: 'Formations', description: 'Formations vidéo avec chapitres, progression et reprise automatique.' };
export const dynamic = 'force-dynamic';

export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ categorie?: string; niveau?: string }> }) {
  const sp = await searchParams;
  const [{ products }, cats] = await Promise.all([listProducts({ type: 'course', category: sp.categorie, level: sp.niveau, perPage: 50 }), getCategories('course')]);
  const levels = ['Débutant', 'Intermédiaire', 'Avancé'];
  const link = (patch: Record<string, string | undefined>) => { const q = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]); return `/formations${q.size ? `?${q}` : ''}`; };

  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PAGE_BG.formations} alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/50" />
        <div className="absolute inset-0 grid-lines opacity-[0.12] [filter:invert(1)]" />
        <div className="container relative grid gap-12 py-16 md:py-24 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <div className="[&_a]:text-white/60 [&_span]:text-white"><Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Formations' }]} /></div>
            <h1 className="mt-6 text-display-lg text-white">Bibliothèque de formations</h1>
            <p className="mt-5 max-w-lg text-lg text-white/65">Des parcours vidéo structurés en modules courts. Votre progression est enregistrée et la lecture reprend là où vous l’avez laissée.</p>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-white/70">
              <span className="flex items-center gap-2"><PlayCircle size={16} className="text-violet-300" />{products.reduce((s, p) => s + p.curriculum.reduce((a, m) => a + m.lessons.length, 0), 0)}+ leçons</span>
              <span className="flex items-center gap-2"><Clock size={16} className="text-violet-300" />Accès illimité</span>
              <span className="flex items-center gap-2"><BarChart3 size={16} className="text-violet-300" />Tous niveaux</span>
            </div>
          </div>
          {products[0] && <VideoMockup title={products[0].title} variant={products[0].cover_variant} image={coverSrc(products[0])} />}
        </div>
      </section>

      <section className="container py-12">
        <div className="flex flex-col gap-4 border-b hairline pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <Link href={link({ categorie: undefined })} className={`chip ${!sp.categorie ? 'chip-active' : ''}`}>Toutes les catégories</Link>
            {cats.map((c) => <Link key={c.id} href={link({ categorie: c.slug })} className={`chip ${sp.categorie === c.slug ? 'chip-active' : ''}`}>{c.name} <span className="text-xs text-neutral-400">{c.count}</span></Link>)}
          </div>
          <div className="flex flex-wrap gap-2">
            {levels.map((l) => <Link key={l} href={link({ niveau: sp.niveau === l ? undefined : l })} className={`chip ${sp.niveau === l ? 'chip-active' : ''}`}>{l}</Link>)}
          </div>
        </div>

        {products.length === 0 ? (
          <p className="py-20 text-center text-neutral-500">Aucune formation pour ces critères. <Link href="/formations" className="link">Voir toutes les formations</Link></p>
        ) : (
          <div className="mt-10 space-y-6">
            {products.map((c) => (
              <article key={c.id} className="card card-hover grid overflow-hidden md:grid-cols-[260px_1fr_260px]">
                <Link href={`/produit/${c.slug}`} className="relative block bg-violet-50 p-6"><div className="mx-auto w-36 overflow-hidden rounded-sm shadow-lift"><ProductCover variant={c.cover_variant} image={coverSrc(c)} title={c.title} type="course" className="w-full" /></div></Link>
                <div className="p-6 md:p-8">
                  <div className="flex flex-wrap gap-2"><span className="badge-violet">{c.categoryName}</span><span className="badge-outline">{c.level}</span>{c.badge && <span className="badge-ink">{c.badge}</span>}</div>
                  <h2 className="mt-4 text-2xl font-semibold"><Link href={`/produit/${c.slug}`} className="hover:text-violet">{c.title}</Link></h2>
                  <p className="mt-2 text-neutral-600">{c.description}</p>
                  <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-500">
                    <span className="flex items-center gap-1.5"><Clock size={15} />{c.duration}</span>
                    <span className="flex items-center gap-1.5"><PlayCircle size={15} />{c.curriculum.reduce((a, m) => a + m.lessons.length, 0)} leçons · {c.curriculum.length} modules</span>
                    <Rating value={c.rating} count={c.reviews_count} size={12} />
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-3 border-t hairline p-6 md:border-l md:border-t-0">
                  <Price value={c.finalPrice} compareAt={c.compareAt} size="lg" />
                  <Link href={`/produit/${c.slug}`} className="btn-primary">Voir le détail <ArrowRight size={16} /></Link>
                  <AddToCartButton product={cartPayload(c)} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section border-t hairline">
        <div className="container grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="duotone aspect-[4/3] rounded-xl"><img src={PHOTOS.headphones.src} alt={PHOTOS.headphones.alt} loading="lazy" /></div>
          <div>
            <SectionHeading eyebrow="Comment ça marche" title="Apprendre à votre rythme" />
            <ol className="space-y-6">
              {[['Choisissez votre formation', 'Consultez le programme détaillé et le niveau requis.'], ['Payez en Mobile Money', 'Le paiement est vérifié auprès de la passerelle en quelques secondes.'], ['Accédez au lecteur', 'Chapitres, progression, reprise automatique, plein écran.']].map(([t, d], i) => (
                <li key={t} className="flex gap-5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink font-mono text-sm text-white">{i + 1}</span><div><p className="font-semibold">{t}</p><p className="mt-1 text-neutral-600">{d}</p></div></li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
