'use client';
import { useEffect } from 'react';
import { isStaleChunkError, reloadOnce } from '@/components/motion/StaleVersionGuard';
import { reportToMonitor } from '@/components/monitor/MonitorReporter';

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { if (isStaleChunkError(error)) reloadOnce(); else reportToMonitor('error_boundary', { message: `Site entier en erreur : ${error.message || error.digest || ''}`, stack: error.stack }); }, [error]);
  return (
    <html lang="fr">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, color: '#111' }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ color: '#351269' }}>Un imprévu est survenu.</h1>
          <p>Rechargez la page pour continuer.</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: 16, background: '#111', color: '#fff', border: 0, borderRadius: 6, padding: '12px 20px', cursor: 'pointer' }}>Recharger la page</button>
        </div>
      </body>
    </html>
  );
}
