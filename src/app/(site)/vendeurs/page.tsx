import Link from 'next/link';
import { ArrowRight, MessageCircle, Package, ShoppingBag, Store } from 'lucide-react';
import { Breadcrumb, Rating } from '@/components/ui/Basics';
import { CertifiedBadge, ShopAvatar } from '@/components/engage/ShopAvatar';
import { FacebookGlyph } from '@/components/seller/FacebookPage';
import { listShops } from '@/lib/shops';
import { autoBannerSrc, shopBannerSrc } from '@/lib/media';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Toutes les boutiques',
  description: 'Découvrez les créateurs certifiés de la place de marché OPALIS : ebooks, formations, modèles et services numériques.',
};

export default async function ShopsIndexPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 60);
  const all = await listShops();
  const needle = q.toLowerCase();
  const shops = needle ? all.filter(({ s }) => `${s.shop_name} ${s.specialty} ${s.bio}`.toLowerCase().includes(needle)) : all;

  return (
    <>
      <section className="border-b hairline bg-violet-50/50">
        <div className="container py-10 md:py-14">
          <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Boutiques' }]} />
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-display-md text-violet-deep">Les boutiques OPALIS</h1>
              <p className="mt-3 max-w-2xl text-neutral-600">{all.length} créateur{all.length > 1 ? 's' : ''} certifié{all.length > 1 ? 's' : ''} : identité vérifiée, paiement sécurisé et messagerie pour poser vos questions avant d’acheter.</p>
            </div>
            <form action="/vendeurs" method="get" role="search" className="flex w-full max-w-sm gap-2">
              <label htmlFor="shops-q" className="sr-only">Rechercher une boutique</label>
              <input id="shops-q" name="q" defaultValue={q} placeholder="Nom, domaine…" className="input" />
              <button className="btn-primary shrink-0">Chercher</button>
            </form>
          </div>
        </div>
      </section>

      <section className="container py-12 md:py-16">
        {shops.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map(({ s, products, sales, rating }) => (
              <Link key={s.id} href={`/vendeurs/${s.slug}`} className="group card card-hover block overflow-hidden">
                <div className="relative h-28 overflow-hidden bg-violet-deep">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shopBannerSrc(s) ?? autoBannerSrc(s)} alt="" loading="lazy" className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${shopBannerSrc(s) ? '' : 'opacity-60 grayscale'}`} />
                  {s.facebook_page_url && <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-white text-violet-deep" title="Page Facebook liée"><FacebookGlyph size={14} /></span>}
                </div>
                <div className="px-6 pb-6">
                  <div className="-mt-8 w-fit rounded-full bg-white p-1 shadow-soft"><ShopAvatar seller={s} size={60} /></div>
                  <div className="mt-3 flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold group-hover:text-violet-deep">{s.shop_name}</h2><CertifiedBadge /></div>
                  {s.specialty && <p className="text-sm text-neutral-500">{s.specialty}</p>}
                  <p className="mt-3 line-clamp-2 text-sm text-neutral-600">{s.bio}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1"><Package size={13} />{products} produit{products > 1 ? 's' : ''}</span>
                    <span className="inline-flex items-center gap-1"><ShoppingBag size={13} />{sales.toLocaleString('fr-FR')} vente{sales > 1 ? 's' : ''}</span>
                    {rating && <Rating value={rating} size={12} />}
                    <span className="ml-auto inline-flex items-center gap-1 text-violet"><MessageCircle size={13} />Joignable</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-neutral-300 p-12 text-center text-neutral-500">{q ? `Aucune boutique ne correspond à « ${q} ».` : 'Aucune boutique pour le moment.'}</p>
        )}

        <div className="mt-14 flex flex-col items-start gap-5 rounded-xl bg-ink p-8 text-white md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <p className="flex items-center gap-2 text-lg font-semibold"><Store size={20} />Vous créez des produits numériques ?</p>
            <p className="mt-1 text-white/65">Ouvrez votre boutique gratuitement : nous gérons le paiement Mobile Money et la livraison.</p>
          </div>
          <Link href="/devenir-vendeur" className="btn-white shrink-0">Devenir vendeur <ArrowRight size={16} /></Link>
        </div>
      </section>
    </>
  );
}
