'use client';
import { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';

const pad = (n: number) => String(n).padStart(2, '0');

/** Compte à rebours d'une vente flash / promotion limitée. Disparaît à la fin. */
export function FlashCountdown({ endsAt, percent, flash = true, className = '' }: { endsAt: string; percent: number; flash?: boolean; className?: string }) {
  const end = new Date(endsAt).getTime();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [end]);
  if (left === 0 || end - Date.now() > 8 * 86_400_000) return null;
  const s = Math.floor((left ?? 0) / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (
    <div className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-[var(--brand,#6428C8)] px-4 py-2.5 text-[var(--on-brand,#fff)] ${className}`} role="timer" aria-live="off">
      <span className="inline-flex items-center gap-1.5 font-semibold"><Zap size={16} />{flash ? 'Vente flash' : 'Promotion'} -{percent} %</span>
      {left !== null && <span className="tabular text-sm opacity-90">se termine dans {d > 0 ? `${d} j ` : ''}{pad(h)} h {pad(m)} min {pad(sec)} s</span>}
    </div>
  );
}
