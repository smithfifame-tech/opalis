import Link from 'next/link';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { LockArt } from '../illustrations/Art';
import { Logo } from '../ui/Basics';

export function ReaderTopBar({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b hairline px-4">
      <Link href="/compte/bibliotheque" className="btn-ghost btn-sm -ml-2"><ArrowLeft size={16} /><span className="hidden sm:inline">Bibliothèque</span></Link>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{title}</p><p className="truncate text-xs text-neutral-500">{subtitle}</p></div>
      <span className="hidden items-center gap-1.5 text-xs text-neutral-500 md:flex"><ShieldCheck size={14} className="text-violet" />Accès sécurisé</span>
      <Link href="/" className="hidden sm:block"><Logo /></Link>
    </header>
  );
}

export function Locked({ slug, title }: { slug?: string; title?: string }) {
  return (
    <div className="grid flex-1 place-items-center p-6 text-center">
      <div className="max-w-sm">
        <LockArt className="mx-auto w-32" />
        <h1 className="mt-6 text-2xl font-semibold">Contenu verrouillé</h1>
        <p className="mt-2 text-neutral-600">{title ? `« ${title} » n’est pas encore dans votre bibliothèque.` : 'Ce contenu n’est pas accessible.'} L’accès est ouvert après vérification du paiement ou avec un code unique.</p>
        <div className="mt-6 flex flex-col gap-2">
          {slug && <Link href={`/produit/${slug}`} className="btn-primary"><Lock size={15} />Acheter ce produit</Link>}
          <Link href="/deblocage" className="btn-outline">J’ai un code d’accès</Link>
        </div>
      </div>
    </div>
  );
}
