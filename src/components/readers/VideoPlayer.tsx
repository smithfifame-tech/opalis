'use client';
import { Check, Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

/* Lecteur vidéo moderne : chapitres, contrôles personnalisés, vitesse, plein écran,
   reprise automatique et sauvegarde de la progression. */

const fmt = (s: number) => { if (!isFinite(s)) return '0:00'; const m = Math.floor(s / 60), x = Math.floor(s % 60); return `${m}:${String(x).padStart(2, '0')}`; };

export function VideoPlayer({ productId, title, chapters, resumeAt, poster }: { productId: string; title: string; chapters: { title: string; start: number }[]; resumeAt: number; poster?: string | null }) {
  const v = useRef<HTMLVideoElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [fs, setFs] = useState(false);
  const [resumed, setResumed] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const lastSave = useRef(0);

  const save = (pos: number, d = dur) => {
    if (!d) return;
    lastSave.current = Date.now();
    fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ productId, position: Math.floor(pos), percent: Math.round((pos / d) * 100) }) }).catch(() => {});
  };

  useEffect(() => {
    const el = v.current; if (!el) return;
    const onMeta = () => { setDur(el.duration); if (resumeAt > 3 && resumeAt < el.duration - 3) { el.currentTime = resumeAt; setResumed(resumeAt); setTimeout(() => setResumed(null), 4000); } };
    const onTime = () => { setT(el.currentTime); if (Date.now() - lastSave.current > 5000) save(el.currentTime, el.duration); };
    const onEnd = () => { setPlaying(false); save(el.duration, el.duration); };
    el.addEventListener('loadedmetadata', onMeta); el.addEventListener('timeupdate', onTime); el.addEventListener('ended', onEnd);
    el.addEventListener('waiting', () => setBuffering(true)); el.addEventListener('playing', () => setBuffering(false));
    const fsc = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', fsc);
    return () => { el.removeEventListener('loadedmetadata', onMeta); el.removeEventListener('timeupdate', onTime); el.removeEventListener('ended', onEnd); document.removeEventListener('fullscreenchange', fsc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = () => { const el = v.current!; if (el.paused) { el.play().then(() => setPlaying(true)).catch(() => {}); } else { el.pause(); setPlaying(false); save(el.currentTime); } };
  const seek = (s: number) => { const el = v.current!; el.currentTime = Math.max(0, Math.min(dur, s)); setT(el.currentTime); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) return;
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
      if (e.key === 'ArrowRight') seek((v.current?.currentTime ?? 0) + 10);
      if (e.key === 'ArrowLeft') seek((v.current?.currentTime ?? 0) - 10);
      if (e.key === 'f') wrap.current && (document.fullscreenElement ? document.exitFullscreen() : wrap.current.requestFullscreen());
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  const current = [...chapters].reverse().find((c) => t >= c.start);
  const pct = dur ? (t / dur) * 100 : 0;

  return (
    <div className="grid h-full lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col bg-ink">
        <div ref={wrap} className="group relative flex flex-1 items-center bg-black">
          <video ref={v} src={`/api/content/${productId}`} poster={poster ?? undefined} className="h-full max-h-[78vh] w-full" playsInline preload="metadata" controlsList="nodownload noremoteplayback" disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()} onClick={toggle} onError={() => setError(true)} />
          {error && <div className="absolute inset-0 grid place-items-center bg-ink text-center text-white"><div><p className="font-semibold">Lecture impossible</p><p className="mt-1 text-sm text-white/60">Rechargez la page ou contactez le support.</p></div></div>}
          {!playing && !error && <button onClick={toggle} className="absolute inset-0 m-auto grid h-20 w-20 place-items-center rounded-full bg-white/95 text-ink shadow-glow transition-transform hover:scale-105" aria-label="Lecture"><Play size={30} className="ml-1" /></button>}
          {buffering && playing && <span className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
          {resumed !== null && <div className="absolute left-4 top-4 flex items-center gap-2 rounded-md bg-white/95 px-3 py-2 text-sm text-ink"><Check size={15} className="text-violet" />Reprise à {fmt(resumed)} <button onClick={() => seek(0)} className="ml-2 text-violet underline">Recommencer</button></div>}
          <div className={clsx('absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12 transition-opacity', playing ? 'opacity-0 group-hover:opacity-100 focus-within:opacity-100' : 'opacity-100')}>
            <div className="relative h-1.5 cursor-pointer rounded-full bg-white/25" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * dur); }}>
              {chapters.map((c) => <span key={c.start} className="absolute top-0 h-1.5 w-0.5 bg-black/60" style={{ left: `${dur ? (c.start / dur) * 100 : 0}%` }} />)}
              <div className="h-1.5 rounded-full bg-violet-400" style={{ width: `${pct}%` }} />
              <input type="range" min={0} max={dur || 0} step={0.1} value={t} onChange={(e) => seek(Number(e.target.value))} className="absolute inset-0 w-full cursor-pointer opacity-0" aria-label="Position" />
            </div>
            <div className="mt-3 flex items-center gap-2 text-white">
              <button onClick={toggle} className="grid h-9 w-9 place-items-center rounded-md hover:bg-white/10" aria-label={playing ? 'Pause' : 'Lecture'}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
              <button onClick={() => seek(t - 10)} className="grid h-9 w-9 place-items-center rounded-md hover:bg-white/10" aria-label="Reculer de 10 s"><RotateCcw size={17} /></button>
              <button onClick={() => seek(t + 10)} className="grid h-9 w-9 place-items-center rounded-md hover:bg-white/10" aria-label="Avancer de 10 s"><RotateCw size={17} /></button>
              <button onClick={() => { const el = v.current!; el.muted = !el.muted; setMuted(el.muted); }} className="grid h-9 w-9 place-items-center rounded-md hover:bg-white/10" aria-label={muted ? 'Activer le son' : 'Couper le son'}>{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
              <span className="text-sm tabular text-white/80">{fmt(t)} / {fmt(dur)}</span>
              <span className="ml-2 hidden truncate text-sm text-white/60 sm:inline">{current?.title}</span>
              <select value={rate} onChange={(e) => { const r = Number(e.target.value); v.current!.playbackRate = r; setRate(r); }} className="ml-auto h-9 rounded-md bg-white/10 px-2 text-sm text-white outline-none" aria-label="Vitesse">
                {[0.75, 1, 1.25, 1.5, 2].map((r) => <option key={r} value={r} className="text-ink">{r}×</option>)}
              </select>
              <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen())} className="grid h-9 w-9 place-items-center rounded-md hover:bg-white/10" aria-label="Plein écran">{fs ? <Minimize size={17} /> : <Maximize size={17} />}</button>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 p-5 text-white"><p className="text-xs uppercase tracking-wider text-violet-300">En cours</p><p className="mt-1 text-lg font-semibold">{current?.title ?? title}</p></div>
      </div>
      <aside className="border-l hairline bg-white">
        <div className="border-b hairline p-5">
          <p className="text-sm font-semibold">Chapitres</p>
          <div className="mt-3 flex items-center gap-3"><div className="h-1.5 flex-1 rounded-full bg-violet-50"><div className="h-1.5 rounded-full bg-violet" style={{ width: `${pct}%` }} /></div><span className="text-xs tabular text-neutral-500">{Math.round(pct)} %</span></div>
        </div>
        <ol className="p-2">
          {chapters.map((c, i) => {
            const active = current?.start === c.start; const done = t > (chapters[i + 1]?.start ?? dur) - 0.5;
            return (
              <li key={c.start}>
                <button onClick={() => { seek(c.start); if (!playing) toggle(); }} className={clsx('flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm transition-colors', active ? 'bg-violet-50 text-violet-deep' : 'hover:bg-neutral-50')}>
                  <span className={clsx('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold', done ? 'bg-violet text-white' : active ? 'bg-ink text-white' : 'border border-neutral-300 text-neutral-500')}>{done ? <Check size={13} /> : i + 1}</span>
                  <span className="flex-1 font-medium">{c.title}</span><span className="font-mono text-xs text-neutral-500">{fmt(c.start)}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="px-5 pb-5 text-xs text-neutral-500">Raccourcis : espace (lecture), ← → (10 s), F (plein écran). Votre progression est enregistrée automatiquement.</p>
      </aside>
    </div>
  );
}
