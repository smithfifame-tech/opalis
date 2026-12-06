'use client';
import { ChevronLeft, ChevronRight, Maximize, Minimize, Minus, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Spinner } from '../ui/Basics';

/* Lecteur PDF sécurisé (pdf.js chargé depuis cdnjs) : rendu canvas, aucune option de téléchargement,
   filigrane nominatif, navigation, zoom, plein écran, progression mémorisée. */

const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs';
const WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PdfDoc = any;

export function PdfReader({ productId, title, initialPage, watermark, src, trackProgress = true }: { productId: string; title: string; initialPage: number; watermark: string; src?: string; trackProgress?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PdfDoc>(null);
  const [page, setPage] = useState(Math.max(1, initialPage));
  const [pages, setPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [fs, setFs] = useState(false);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const lib = await import(/* webpackIgnore: true */ PDFJS);
        lib.GlobalWorkerOptions.workerSrc = WORKER;
        const d = await lib.getDocument({ url: src ?? `/api/content/${productId}`, withCredentials: true, disableStream: true, rangeChunkSize: 1024 * 1024 }).promise;
        if (cancelled) return;
        setDoc(d); setPages(d.numPages); setPage((p) => Math.min(p, d.numPages)); setState('ready');
      } catch (e) { console.error(e); if (!cancelled) setState('error'); }
    })();
    return () => { cancelled = true; };
  }, [productId, src]);

  const render = useCallback(async () => {
    if (!doc || !canvas.current || !stage.current) return;
    setRendering(true);
    const p = await doc.getPage(page);
    const base = p.getViewport({ scale: 1 });
    const fit = Math.min((stage.current.clientWidth - 32) / base.width, 2.4);
    const vp = p.getViewport({ scale: fit * zoom });
    const ratio = window.devicePixelRatio || 1;
    const c = canvas.current; const ctx = c.getContext('2d')!;
    c.width = Math.floor(vp.width * ratio); c.height = Math.floor(vp.height * ratio);
    c.style.width = `${Math.floor(vp.width)}px`; c.style.height = `${Math.floor(vp.height)}px`;
    await p.render({ canvasContext: ctx, viewport: vp, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined }).promise;
    setRendering(false);
  }, [doc, page, zoom]);

  useEffect(() => { render(); }, [render]);
  useEffect(() => { const r = () => render(); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, [render]);

  // Progression (débouncée)
  useEffect(() => {
    if (!pages || !trackProgress) return;
    const t = setTimeout(() => {
      fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId, position: page, percent: Math.round((page / pages) * 100) }) }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [page, pages, productId, trackProgress]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') setPage((p) => Math.min(pages, p + 1));
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') setPage((p) => Math.max(1, p - 1));
      if (e.key === '+') setZoom((z) => Math.min(3, z + 0.2));
      if (e.key === '-') setZoom((z) => Math.max(0.5, z - 0.2));
    };
    const fsc = () => setFs(Boolean(document.fullscreenElement));
    window.addEventListener('keydown', key); document.addEventListener('fullscreenchange', fsc);
    return () => { window.removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', fsc); };
  }, [pages]);

  const toggleFs = () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.());
  const pct = pages ? Math.round((page / pages) * 100) : 0;

  return (
    <div ref={root} className="flex h-full flex-col bg-neutral-100">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline bg-white px-4 py-2.5">
        <div className="flex items-center gap-1">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn-ghost h-9 w-9 p-0" aria-label="Page précédente"><ChevronLeft size={18} /></button>
          <form onSubmit={(e) => { e.preventDefault(); const v = Number(new FormData(e.currentTarget).get('p')); if (v >= 1 && v <= pages) setPage(v); }} className="flex items-center gap-1.5 text-sm">
            <input name="p" key={page} defaultValue={page} className="input h-9 w-14 px-2 text-center tabular" aria-label="Numéro de page" /><span className="text-neutral-500 tabular">/ {pages || '–'}</span>
          </form>
          <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages} className="btn-ghost h-9 w-9 p-0" aria-label="Page suivante"><ChevronRight size={18} /></button>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.2).toFixed(1)))} className="btn-ghost h-9 w-9 p-0" aria-label="Réduire"><Minus size={16} /></button>
          <span className="w-12 text-center text-sm tabular">{Math.round(zoom * 100)} %</span>
          <button onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(1)))} className="btn-ghost h-9 w-9 p-0" aria-label="Agrandir"><Plus size={16} /></button>
          <button onClick={() => setZoom(1)} className="btn-ghost h-9 w-9 p-0" aria-label="Ajuster à la largeur"><RotateCcw size={15} /></button>
          <button onClick={toggleFs} className="btn-ghost h-9 w-9 p-0" aria-label="Plein écran">{fs ? <Minimize size={16} /> : <Maximize size={16} />}</button>
        </div>
      </div>
      <div className="h-1 bg-violet-50"><div className="h-1 bg-violet transition-all" style={{ width: `${pct}%` }} /></div>
      <div ref={stage} className="relative flex-1 overflow-auto p-4" onContextMenu={(e) => e.preventDefault()}>
        {state === 'loading' && <div className="grid h-full place-items-center text-sm text-neutral-500"><span className="flex items-center gap-2"><Spinner />Ouverture sécurisée de « {title} »…</span></div>}
        {state === 'error' && <div className="grid h-full place-items-center text-center"><div><p className="font-semibold">Impossible d’ouvrir le document.</p><p className="mt-1 text-sm text-neutral-500">Vérifiez votre connexion puis rechargez la page.</p><button onClick={() => location.reload()} className="btn-primary btn-sm mt-4">Recharger</button></div></div>}
        <div className={`relative mx-auto w-fit select-none shadow-lift ${state !== 'ready' ? 'hidden' : ''}`}>
          <canvas ref={canvas} className={`block bg-white transition-opacity ${rendering ? 'opacity-70' : ''}`} />
          <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden" aria-hidden>
            <p className="rotate-[-28deg] whitespace-nowrap text-[clamp(12px,2.2vw,22px)] font-medium tracking-widest text-violet/[0.10]">{watermark} · {watermark} · {watermark}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between border-t hairline bg-white px-4 py-2 text-xs text-neutral-500"><span>Progression : {pct} %</span><span>← → pour tourner les pages</span></div>
    </div>
  );
}
