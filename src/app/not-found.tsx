import Link from 'next/link';
import { NotFoundArt } from '@/components/illustrations/Art';
import { Logo } from '@/components/ui/Basics';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-violet-soft px-4 text-center">
      <div>
        <Link href="/" className="inline-block"><Logo /></Link>
        <NotFoundArt className="mx-auto mt-12 w-72" />
        <h1 className="mt-8 text-display-md">Cette page n’existe pas.</h1>
        <p className="mt-3 text-neutral-600">Le lien est peut-être erroné ou la page a été déplacée.</p>
        <div className="mt-8 flex justify-center gap-3"><Link href="/" className="btn-primary">Retour à l’accueil</Link><Link href="/boutique" className="btn-outline">La boutique</Link></div>
      </div>
    </div>
  );
}
