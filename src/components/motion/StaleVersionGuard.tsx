'use client';
import { useEffect } from 'react';

/* Après une mise en ligne, un onglet resté ouvert peut réclamer des fichiers de l'ancienne version.
   On recharge alors la page une fois, silencieusement, pour récupérer la nouvelle version. */
const PATTERN = /ChunkLoadError|Loading chunk [\w-]+ failed|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed/i;
const KEY = 'opl_chunk_reload';

export function isStaleChunkError(e: unknown) {
  const msg = e instanceof Error ? `${e.name} ${e.message}` : String(e ?? '');
  return PATTERN.test(msg);
}

export function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 15000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch { /* stockage indisponible */ }
  window.location.reload();
  return true;
}

export function StaleVersionGuard() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => { if (isStaleChunkError(e.error ?? e.message)) reloadOnce(); };
    const onReject = (e: PromiseRejectionEvent) => { if (isStaleChunkError(e.reason)) reloadOnce(); };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onReject);
    return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onReject); };
  }, []);
  return null;
}
