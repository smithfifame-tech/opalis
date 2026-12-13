import Link from 'next/link';
import { BookOpen, Download, PlayCircle, ShieldCheck } from 'lucide-react';
import { downloadLimit } from '@/lib/protection';
import { requireUser } from '@/lib/auth';
import { getLibrary } from '@/lib/access';
import { PageTitle } from '@/components/account/Shell';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { EmptyArt } from '@/components/illustrations/Art';
import { formatDate, typeLabel } from '@/lib/format';
import { coverSrc } from '@/lib/media';

export const metadata = { title: 'Bibliothèque' };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const [all, limit] = await Promise.all([getLibrary(user.id), downloadLimit()]);
  const lib = sp.type ? all.filter((l) => l.product.type === sp.type) : all;
  const tabs = [['', 'Tout', all.length], ['ebook', 'Ebooks', all.filter((l) => l.product.type === 'ebook').length], ['course', 'Formations', all.filter((l) => l.product.type === 'course').length], ['document', 'Documents', all.filter((l) => l.product.type === 'document').length]] as const;
  return (
    <>
      <PageTitle title="Bibliothèque" intro={<>Tous les contenus débloqués sur votre compte. <span className="inline-flex items-center gap-1 text-violet-deep"><ShieldCheck size={14} />Chaque ebook est marqué à votre nom : merci de ne pas le partager.</span></>} action={<Link href="/deblocage" className="btn-outline btn-sm">Utiliser un code</Link>} />
      <div className="mb-6 flex gap-2 overflow-x-auto scrollbar-none">
        {tabs.map(([v, l, n]) => <Link key={v} href={v ? `/compte/bibliotheque?type=${v}` : '/compte/bibliotheque'} className={`chip shrink-0 ${(sp.type ?? '') === v ? 'chip-active' : ''}`}>{l} <span className="text-xs text-neutral-400">{n}</span></Link>)}
      </div>
      {lib.length === 0 ? (
        <div className="card flex flex-col items-center py-16 text-center"><EmptyArt className="w-44" /><p className="mt-5 font-semibold">Aucun contenu ici pour l’instant</p><p className="mt-1 text-sm text-neutral-500">Vos achats apparaîtront dès la confirmation du paiement.</p><Link href="/boutique" className="btn-primary mt-5">Explorer la boutique</Link></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lib.map(({ product: p, progress, entitlement }) => {
            const href = p.type === 'course' ? `/lecteur/video/${p.id}` : `/lecteur/ebook/${p.id}`;
            return (
              <article key={p.id} className="card flex gap-4 p-4">
                <Link href={href} className="h-32 w-24 shrink-0 overflow-hidden rounded-sm shadow-soft"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="h-full w-full" /></Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="badge-violet w-fit">{typeLabel[p.type]}</span>
                  <p className="mt-2 line-clamp-2 font-semibold">{p.title}</p>
                  <p className="text-xs text-neutral-500">Ajouté le {formatDate(entitlement.created_at)}</p>
                  <div className="mt-auto pt-3">
                    <div className="mb-2 flex items-center gap-2"><div className="h-1.5 flex-1 rounded-full bg-violet-50"><div className="h-1.5 rounded-full bg-violet" style={{ width: `${progress?.percent ?? 0}%` }} /></div><span className="text-xs text-neutral-500 tabular">{progress?.percent ?? 0} %</span></div>
                    <Link href={href} className="btn-primary btn-sm w-full">{p.type === 'course' ? <PlayCircle size={15} /> : <BookOpen size={15} />}{progress?.percent ? 'Continuer' : p.type === 'course' ? 'Regarder' : 'Lire'}</Link>
                    {p.type !== 'course' && p.type !== 'service' && /\.pdf$/i.test(p.file_name ?? p.file_path ?? '') && (() => {
                      const left = limit ? Math.max(0, limit - (entitlement.downloads ?? 0)) : null;
                      return left === 0
                        ? <p className="mt-2 text-center text-xs text-neutral-500">Téléchargements épuisés : lecture en ligne illimitée.</p>
                        : <a href={`/api/content/${p.id}?telecharger=1`} className="btn-ghost btn-sm mt-1 w-full text-neutral-600" title="Copie PDF à votre nom, pour lire hors connexion"><Download size={14} />Télécharger{left !== null ? ` (${left} restant${left > 1 ? 's' : ''})` : ''}</a>;
                    })()}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
