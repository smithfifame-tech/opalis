'use client';
import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';

const WhatsApp = (p: { size?: number }) => (
  <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm5.8 14.06c-.24.68-1.42 1.3-1.95 1.35-.5.05-.97.23-3.27-.68-2.76-1.09-4.5-3.92-4.64-4.1-.13-.18-1.1-1.47-1.1-2.8s.7-1.99.95-2.26a1 1 0 0 1 .72-.34h.52c.17 0 .39-.06.61.47.24.56.79 1.92.86 2.06.07.14.11.3.02.48-.09.18-.14.3-.27.46l-.41.48c-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.89 1.05.93 1.93 1.22 2.2 1.36.28.14.44.12.6-.07.16-.18.69-.81.88-1.09.18-.27.37-.23.62-.14.25.09 1.6.75 1.87.89.27.14.46.2.52.32.07.11.07.66-.17 1.34Z" /></svg>
);

/* Partage d'un produit : WhatsApp en priorité (usage majoritaire au Bénin), partage natif du téléphone, copie du lien. */
export function ShareButton({ title, path, price }: { title: string; path: string; price: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => `${window.location.origin}${path}`;
  const text = () => `${title} — ${price} sur OPALIS 👉 ${url()}`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href="#" onClick={(e) => { e.preventDefault(); window.open(`https://wa.me/?text=${encodeURIComponent(text())}`, '_blank', 'noopener'); }}
        className="inline-flex h-9 items-center gap-2 rounded-full bg-[#111111] px-4 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-violet-deep">
        <WhatsApp /> Partager sur WhatsApp
      </a>
      <button type="button" onClick={async () => {
        if (navigator.share) { try { await navigator.share({ title, text: `${title} — ${price}`, url: url() }); return; } catch { return; } }
        try { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* ignore */ }
      }} className="inline-flex h-9 items-center gap-2 rounded-full border border-neutral-300 px-4 text-sm transition hover:-translate-y-0.5 hover:border-ink">
        {copied ? <><Check size={15} />Lien copié</> : <><Share2 size={15} />Partager</>}
      </button>
    </div>
  );
}
