import Link from 'next/link';
import { ArrowRight, ExternalLink, Rocket, Store } from 'lucide-react';
import { PageHero } from '@/components/ui/PageHero';
import { NetworkLogo } from '@/components/social/NetworkLogo';
import { sponsoredSocialPages } from '@/lib/social-pages';
import { NETWORKS, networkInfo } from '@/lib/social';
import { PAGE_BG } from '@/lib/photos';

export const metadata = { title: 'Pages à découvrir', description: 'Les pages Facebook, Instagram, TikTok, YouTube et autres mises en avant par les créateurs et entrepreneurs d’OPALIS.' };
export const dynamic = 'force-dynamic';

export default async function DiscoverPagesPage({ searchParams }: { searchParams: Promise<{ reseau?: string }> }) {
  const sp = await searchParams;
  const all = await sponsoredSocialPages(48);
  const filter = sp.reseau && networkInfo(sp.reseau) ? sp.reseau : null;
  const pages = filter ? all.filter((p) => p.network === filter) : all;
  const present = NETWORKS.filter((n) => all.some((p) => p.network === n.key));

  return (
    <>
      <PageHero image={PAGE_BG.reseaux} title="Pages à découvrir" crumbs={[{ label: 'Accueil', href: '/' }, { label: 'Pages à découvrir' }]}
        intro="Les pages que les entrepreneurs d’OPALIS mettent en avant en ce moment. Suivez celles qui vous intéressent.">
        <Link href="/compte/reseaux" className="btn btn-lg shrink-0 bg-white text-ink hover:bg-violet-50"><Rocket size={18} />Booster ma page</Link>
      </PageHero>

      <section className="bg-white py-14 md:py-20">
        <div className="container">
          {present.length > 1 && (
            <nav aria-label="Filtrer par réseau" className="mb-10 flex flex-wrap gap-2">
              <Link href="/reseaux" className={`rounded-full px-4 py-2 text-sm ${!filter ? 'bg-ink text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}`}>Tous</Link>
              {present.map((n) => <Link key={n.key} href={`/reseaux?reseau=${n.key}`} className={`inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm ${filter === n.key ? 'bg-ink text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}`}><NetworkLogo network={n.key} size={26} rounded="rounded-full" />{n.name}</Link>)}
            </nav>
          )}

          {pages.length ? (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {pages.map((p) => {
                const n = networkInfo(p.network)!;
                return (
                  <li key={p.id} className="flex flex-col rounded-2xl bg-white p-6 ring-1 ring-neutral-200 transition hover:ring-violet-300">
                    <div className="flex items-center gap-4">
                      <NetworkLogo network={p.network} size={52} rounded="rounded-2xl" />
                      <div className="min-w-0"><p className="truncate text-lg font-semibold">{p.ownerName}</p><p className="truncate text-sm text-neutral-500">{p.handle} sur {n.name}</p></div>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-2">
                      <a href={p.url} target="_blank" rel="noopener noreferrer nofollow sponsored" className="btn-violet btn-sm"><ExternalLink size={14} />Suivre sur {n.name}</a>
                      {p.shopSlug && <Link href={`/vendeurs/${p.shopSlug}`} className="btn-outline btn-sm"><Store size={14} />Sa boutique</Link>}
                    </div>
                    <p className="mt-4 text-xs text-neutral-400">Page mise en avant</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mx-auto max-w-xl rounded-3xl bg-[#F4F0FC] p-10 text-center">
              <div className="flex justify-center -space-x-2">{NETWORKS.slice(0, 5).map((n) => <NetworkLogo key={n.key} network={n.key} size={44} rounded="rounded-full" className="ring-4 ring-[#F4F0FC]" />)}</div>
              <p className="font-display mt-6 text-2xl font-semibold">Aucune page mise en avant pour le moment</p>
              <p className="mt-2 text-neutral-600">Soyez le premier : collez le lien de votre page et boostez-la pour apparaître ici et sur l’accueil.</p>
              <Link href="/compte/reseaux" className="btn-primary mt-6">Connecter ma page <ArrowRight size={16} /></Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
