'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ErrorArt } from '@/components/illustrations/Art';
import { isStaleChunkError, reloadOnce } from '@/components/motion/StaleVersionGuard';
import { reportToMonitor } from '@/components/monitor/MonitorReporter';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [reloading, setReloading] = useState(false);
  useEffect(() => {
    if (isStaleChunkError(error) && reloadOnce()) setReloading(true);
    else { console.error(error); reportToMonitor('error_boundary', { message: error.message || `Erreur ${error.digest ?? ''}`, stack: error.stack }); }
  }, [error]);
  if (reloading) return <div className="grid min-h-[70vh] place-items-center text-neutral-500">Mise à jour du site…</div>;
  return (
    <div className="grid min-h-[70vh] place-items-center px-4 text-center">
      <div>
        <ErrorArt className="mx-auto w-52" />
        <h1 className="mt-6 text-display-md">Un imprévu est survenu.</h1>
        <p className="mt-3 text-neutral-600">Rechargez la page ou réessayez dans un instant.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button onClick={() => window.location.reload()} className="btn-primary">Recharger la page</button>
          <button onClick={reset} className="btn-outline">Réessayer</button>
          <Link href="/" className="btn-ghost">Accueil</Link>
        </div>
        {error.digest && <p className="mt-6 font-mono text-xs text-neutral-400">Réf. {error.digest}</p>}
      </div>
    </div>
  );
}
