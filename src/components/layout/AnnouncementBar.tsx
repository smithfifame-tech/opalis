'use client';
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { StoreSettings } from '@/lib/types';

export function AnnouncementBar({ a, demo }: { a: StoreSettings['announcement']; demo: boolean }) {
  const [hidden, setHidden] = useState(false);
  const key = `opalis.ann.${a.text.length}`;
  useEffect(() => { try { setHidden(sessionStorage.getItem(key) === '1'); } catch {} }, [key]);
  if (!a.enabled || hidden) return demo ? <DemoStrip /> : null;
  return (
    <>
      {demo && <DemoStrip />}
      <div className="relative bg-violet-deep text-white">
        <div className="container flex min-h-10 items-center justify-center gap-3 py-2 pr-10 text-center text-[13px]">
          <span className="hidden rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider sm:inline">Nouveau</span>
          <span className="text-white/90">{a.text}</span>
          {a.link_href && <Link href={a.link_href} className="inline-flex shrink-0 items-center gap-1 font-medium underline-offset-4 hover:underline">{a.link_label} <ArrowRight size={13} /></Link>}
        </div>
        <button onClick={() => { setHidden(true); try { sessionStorage.setItem(key, '1'); } catch {} }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-white/60 hover:text-white" aria-label="Masquer l’annonce"><X size={15} /></button>
      </div>
    </>
  );
}

function DemoStrip() {
  return (
    <div className="bg-ink py-1.5 text-center text-[12px] text-white/80">
      Mode démonstration — données d’exemple, paiement simulé. <Link href="/connexion" className="font-medium text-violet-300 hover:text-white">Comptes de test →</Link>
    </div>
  );
}
