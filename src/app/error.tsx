'use client';
import Link from 'next/link';
import { ErrorArt } from '@/components/illustrations/Art';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[70vh] place-items-center px-4 text-center">
      <div>
        <ErrorArt className="mx-auto w-52" />
        <h1 className="mt-6 text-display-md">Un imprévu est survenu.</h1>
        <p className="mt-3 text-neutral-600">Nos équipes sont informées. Vous pouvez réessayer.</p>
        <div className="mt-8 flex justify-center gap-3"><button onClick={reset} className="btn-primary">Réessayer</button><Link href="/" className="btn-outline">Accueil</Link></div>
      </div>
    </div>
  );
}
