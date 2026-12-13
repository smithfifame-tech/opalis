import Link from 'next/link';
import { Clock, PlayCircle } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getLibrary } from '@/lib/access';
import { PageTitle } from '@/components/account/Shell';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { CategoryArt } from '@/components/illustrations/Art';
import { coverSrc } from '@/lib/media';
import { store } from '@/lib/store';
import { CERT_MIN_PERCENT } from '@/lib/certificates';
import { CertificateButton } from '@/components/account/CertificateButton';

export const metadata = { title: 'Mes formations' };

export default async function MyCourses() {
  const user = await requireUser();
  const courses = (await getLibrary(user.id)).filter((l) => l.product.type === 'course');
  const { rows: certs } = await store().list('certificates', { eq: { user_id: user.id } });
  return (
    <>
      <PageTitle title="Mes formations" intro="Suivez votre progression module par module." />
      {courses.length === 0 ? (
        <div className="card grid items-center gap-8 overflow-hidden md:grid-cols-2">
          <CategoryArt kind="course" className="w-full" />
          <div className="p-8"><p className="text-xl font-semibold">Aucune formation pour l’instant</p><p className="mt-2 text-neutral-600">Découvrez nos parcours vidéo avec reprise automatique.</p><Link href="/formations" className="btn-primary mt-5">Voir les formations</Link></div>
        </div>
      ) : (
        <div className="space-y-4">
          {courses.map(({ product: p, progress }) => {
            const lessons = p.curriculum.reduce((s, m) => s + m.lessons.length, 0);
            const pct = progress?.percent ?? 0;
            return (
              <article key={p.id} className="card grid gap-5 p-5 md:grid-cols-[96px_1fr_auto] md:items-center">
                <div className="h-32 w-24 overflow-hidden rounded-sm shadow-soft"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type="course" className="h-full w-full" /></div>
                <div>
                  <p className="text-lg font-semibold">{p.title}</p>
                  <p className="mt-1 flex flex-wrap gap-4 text-sm text-neutral-500"><span className="flex items-center gap-1"><Clock size={14} />{p.duration}</span><span>{lessons} leçons</span><span>{p.level}</span></p>
                  <div className="mt-4 flex items-center gap-3"><div className="h-2 max-w-md flex-1 rounded-full bg-violet-50"><div className="h-2 rounded-full bg-violet" style={{ width: `${pct}%` }} /></div><span className="text-sm font-medium tabular">{pct} %</span></div>
                  <p className="mt-2 text-xs text-neutral-500">{pct === 0 ? 'Pas encore commencée' : pct >= 100 ? 'Terminée, bravo !' : `Environ ${Math.round((lessons * pct) / 100)} leçons sur ${lessons}`}</p>
                  <div className="mt-3"><CertificateButton productId={p.id} code={certs.find((c) => c.product_id === p.id)?.code ?? null} percent={pct} min={CERT_MIN_PERCENT} defaultName={user.name} /></div>
                </div>
                <Link href={`/lecteur/video/${p.id}`} className="btn-primary"><PlayCircle size={16} />{pct ? 'Reprendre' : 'Commencer'}</Link>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
