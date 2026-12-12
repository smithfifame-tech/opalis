'use client';
import { useEffect } from 'react';

/** Signale à l'assistant IA les erreurs JavaScript et les images cassées vues par les visiteurs.
 *  Discret : au plus 10 rapports par page, jamais deux fois le même, aucune donnée personnelle. */
const sent = new Set<string>();
export function reportToMonitor(kind: string, data: { message: string; stack?: string; src?: string }) {
  try {
    const key = `${kind}|${data.message}|${data.src ?? ''}`;
    if (sent.has(key) || sent.size >= 10) return;
    sent.add(key);
    const body = JSON.stringify({ kind, path: window.location.pathname, ...data });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/monitor/report', new Blob([body], { type: 'application/json' }));
    else fetch('/api/monitor/report', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
  } catch { /* la surveillance ne doit jamais gêner le visiteur */ }
}

export function MonitorReporter() {
  useEffect(() => {
    const onError = (e: Event) => {
      const t = e.target as HTMLElement | null;
      if (t && t instanceof HTMLImageElement) {
        const src = t.currentSrc || t.src;
        if (src && !src.startsWith('data:')) reportToMonitor('broken_image', { message: `Image non chargée : ${src.split('?')[0].slice(-120)}`, src });
        return;
      }
      const ev = e as ErrorEvent;
      if (ev.message) reportToMonitor('js_error', { message: ev.message, stack: ev.error?.stack ?? `${ev.filename}:${ev.lineno}:${ev.colno}` });
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as { message?: string; stack?: string } | string | undefined;
      const message = typeof r === 'string' ? r : r?.message;
      if (message) reportToMonitor('unhandled_rejection', { message, stack: typeof r === 'object' ? r?.stack : undefined });
    };
    window.addEventListener('error', onError, true); // capture : attrape aussi les <img> en échec
    window.addEventListener('unhandledrejection', onRejection);
    return () => { window.removeEventListener('error', onError, true); window.removeEventListener('unhandledrejection', onRejection); };
  }, []);
  return null;
}
