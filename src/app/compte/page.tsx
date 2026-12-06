import Link from 'next/link';
import { ArrowRight, Bell, BookOpen, Package, PlayCircle, Wallet } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getLibrary } from '@/lib/access';
import { store } from '@/lib/store';
import { formatDate, formatPrice, relativeTime } from '@/lib/format';
import { PageTitle } from '@/components/account/Shell';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { EmptyArt } from '@/components/illustrations/Art';
import { StatusBadge } from '@/components/ui/Basics';
import { SignupWelcome } from '@/components/marketing/SignupWelcome';
import { coverSrc } from '@/lib/media';

export const metadata = { title: 'Mon espace' };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ erreur?: string; bienvenue?: string }> }) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const [lib, { rows: orders }, { rows: notifs }] = await Promise.all([
    getLibrary(user.id),
    store().list('orders', { eq: { user_id: user.id }, neq: { kind: 'boost' }, order: { column: 'created_at', ascending: false } }),
    store().list('notifications', { eq: { user_id: user.id }, order: { column: 'created_at', ascending: false }, limit: 4 }),
  ]);
  const paid = orders.filter((o) => o.status === 'paid');
  const inProgress = lib.filter((l) => l.progress && l.progress.percent < 100).sort((a, b) => (b.progress!.updated_at > a.progress!.updated_at ? 1 : -1));
  const resume = inProgress[0];
  const readerHref = (type: string, id: string) => (type === 'course' ? `/lecteur/video/${id}` : `/lecteur/ebook/${id}`);

  return (
    <>
      {sp.bienvenue && <SignupWelcome name={user.name} />}
      {sp.erreur === 'acces' && <p className="mb-6 rounded-md bg-ink px-4 py-3 text-sm text-white">Cette section est réservée aux administrateurs.</p>}
      <PageTitle title={`Bonjour ${user.name.split(' ')[0]}`} intro="Retrouvez vos contenus, vos commandes et votre progression." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[[BookOpen, 'Produits possédés', lib.length], [Package, 'Commandes', orders.length], [Wallet, 'Total investi', formatPrice(paid.reduce((s, o) => s + o.total, 0))], [Bell, 'Non lues', notifs.filter((n) => !n.read).length]].map(([I, l, v]) => {
          const Icon = I as typeof Bell;
          return <div key={l as string} className="card p-5"><Icon size={18} className="text-violet" /><p className="mt-4 text-2xl font-semibold tracking-tight tabular">{v as string}</p><p className="text-sm text-neutral-500">{l as string}</p></div>;
        })}
      </div>

      {resume && (
        <Link href={readerHref(resume.product.type, resume.product.id)} className="group mt-6 flex items-center gap-6 overflow-hidden rounded-xl bg-violet-deep p-6 text-white">
          <div className="hidden h-24 w-[72px] shrink-0 overflow-hidden rounded-sm sm:block"><ProductCover variant={resume.product.cover_variant} image={coverSrc(resume.product)} title={resume.product.title} type={resume.product.type} className="h-full w-full" /></div>
          <div className="flex-1">
            <p className="text-xs uppercase tracking-wider text-violet-200">Reprendre où vous en étiez</p>
            <p className="mt-1 text-xl font-semibold">{resume.product.title}</p>
            <div className="mt-3 flex items-center gap-3"><div className="h-1.5 flex-1 rounded-full bg-white/20"><div className="h-1.5 rounded-full bg-white" style={{ width: `${resume.progress!.percent}%` }} /></div><span className="text-sm tabular">{resume.progress!.percent} %</span></div>
          </div>
          <span className="btn-white hidden sm:inline-flex"><PlayCircle size={16} />Continuer</span>
        </Link>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Commandes récentes</h2><Link href="/compte/commandes" className="text-sm text-violet hover:underline">Tout voir</Link></div>
          {orders.length ? (
            <ul className="mt-4 divide-y divide-neutral-100">{orders.slice(0, 5).map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                <div><p className="font-medium">{o.number}</p><p className="text-neutral-500">{formatDate(o.created_at)}</p></div>
                <StatusBadge status={o.status} /><span className="font-semibold tabular">{formatPrice(o.total)}</span>
              </li>))}
            </ul>
          ) : <div className="py-10 text-center"><EmptyArt className="mx-auto w-32" /><p className="mt-3 text-sm text-neutral-500">Aucune commande pour le moment.</p><Link href="/boutique" className="btn-primary btn-sm mt-4">Découvrir le catalogue</Link></div>}
        </section>
        <section className="card p-6">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Notifications</h2><Link href="/compte/notifications" className="text-sm text-violet hover:underline">Tout voir</Link></div>
          <ul className="mt-4 space-y-3">{notifs.map((n) => (
            <li key={n.id} className="flex gap-3 text-sm"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-neutral-300' : 'bg-violet'}`} /><div><p className="font-medium">{n.title}</p><p className="text-neutral-500">{n.body}</p><p className="mt-0.5 text-xs text-neutral-400">{relativeTime(n.created_at)}</p></div></li>))}
            {!notifs.length && <li className="py-6 text-center text-sm text-neutral-500">Rien de neuf.</li>}
          </ul>
        </section>
      </div>

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Ma bibliothèque</h2><Link href="/compte/bibliotheque" className="inline-flex items-center gap-1 text-sm text-violet hover:underline">Tout voir <ArrowRight size={14} /></Link></div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {lib.slice(0, 6).map((l) => (
            <Link key={l.product.id} href={readerHref(l.product.type, l.product.id)} className="group">
              <div className="overflow-hidden rounded-sm shadow-soft transition-transform group-hover:-translate-y-1"><ProductCover variant={l.product.cover_variant} image={coverSrc(l.product)} title={l.product.title} type={l.product.type} className="w-full" /></div>
              <p className="mt-2 line-clamp-1 text-sm font-medium">{l.product.title}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
