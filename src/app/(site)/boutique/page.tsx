import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Breadcrumb, Pagination, SectionHeading } from '@/components/ui/Basics';
import { ProductCard } from '@/components/product/ProductCard';
import { Filters, ShopSearch, SortSelect } from '@/components/shop/ShopControls';
import { EmptyArt } from '@/components/illustrations/Art';
import { decorate, getCategories, listProducts, productsWhere, typeCounts, type SortKey } from '@/lib/catalog';
import { sponsoredProducts } from '@/lib/boosts';
import { SponsoredStrip } from '@/components/product/Sponsored';
import { typeLabelPlural } from '@/lib/format';
import type { ProductType } from '@/lib/types';

export const metadata: Metadata = { title: 'Boutique', description: 'Ebooks, formations, documents et services : tout le catalogue OPALIS.' };
export const dynamic = 'force-dynamic';

type SP = Promise<Record<string, string | undefined>>;

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const type = (['ebook', 'course', 'document', 'service'].includes(sp.type ?? '') ? sp.type : '') as ProductType | '';
  const page = Math.max(1, Number(sp.page) || 1);
  const [res, categories, counts, popular] = await Promise.all([
    listProducts({ q: sp.q, type, category: sp.categorie, sort: (sp.tri as SortKey) || 'populaires', page, level: sp.niveau, maxPrice: Number(sp.prix_max) || undefined }),
    getCategories(), typeCounts(), productsWhere({ bestseller: true }, 4),
  ]);
  // « À la une » : uniquement en première page, sans recherche, et cohérent avec les filtres actifs
  const sponsored = page === 1 && !sp.q
    ? await decorate((await sponsoredProducts(12)).filter((p) => (!type || p.type === type) && (!res.category || p.category_id === res.category.id)).slice(0, 3))
    : [];
  const title = res.category?.name ?? (type ? typeLabelPlural[type] : 'La boutique');
  const hrefFor = (p: number) => { const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]); q.set('page', String(p)); return `/boutique?${q}`; };

  return (
    <>
      <section className="border-b hairline bg-violet-soft">
        <div className="container py-12 md:py-16">
          <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Boutique', href: type || res.category ? '/boutique' : undefined }, ...(type || res.category ? [{ label: title }] : [])]} />
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-display-lg">{title}</h1>
              <p className="mt-3 max-w-xl text-neutral-600">{res.category?.description ?? 'Des contenus conçus par des praticiens, livrés dès la confirmation de votre paiement.'}</p>
            </div>
            <Suspense><ShopSearch /></Suspense>
          </div>
        </div>
      </section>

      <section className="container py-10 md:py-14">
        <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
          <Suspense><Filters categories={categories} counts={counts} /></Suspense>
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b hairline pb-5">
              <p className="text-sm text-neutral-600" aria-live="polite"><span className="font-semibold text-ink tabular">{res.total}</span> produit{res.total > 1 ? 's' : ''}{sp.q ? <> pour « <span className="text-ink">{sp.q}</span> »</> : null}</p>
              <Suspense><SortSelect /></Suspense>
            </div>
            <SponsoredStrip products={sponsored} />
            {res.products.length ? (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{res.products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
                <div className="mt-12"><Pagination page={res.page} pages={res.pages} hrefFor={hrefFor} /></div>
              </>
            ) : (
              <div className="flex flex-col items-center rounded-lg border border-dashed border-neutral-300 px-6 py-20 text-center">
                <EmptyArt className="w-52" />
                <h2 className="mt-6 text-xl font-semibold">Aucun produit ne correspond</h2>
                <p className="mt-2 max-w-sm text-neutral-500">Essayez d’autres mots-clés ou retirez quelques filtres.</p>
                <Link href="/boutique" className="btn-primary mt-6">Réinitialiser la recherche</Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section border-t hairline bg-violet-50/50">
        <div className="container">
          <SectionHeading eyebrow="Populaires" title="Les plus demandés" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{popular.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>
      </section>
    </>
  );
}
