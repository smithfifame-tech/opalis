'use client';
import { useEffect, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppIcon';

/** Lien à partager : copie en un clic, envoi direct sur WhatsApp, ou partage natif du téléphone. */
export function ShareLinks({ url, text, compact = false }: { url: string; text: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare('share' in navigator), []);
  const message = `${text}\n${url}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch {
      const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  const native = async () => { try { await navigator.share({ text, url }); } catch { /* annulé */ } };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!compact && <input readOnly value={url} aria-label="Votre lien" className="input min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />}
      <button type="button" onClick={copy} className="btn-outline btn-sm">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copié' : 'Copier'}</button>
      <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white hover:bg-[#1ebe5a]"><WhatsAppIcon size={15} />WhatsApp</a>
      {canShare && <button type="button" onClick={native} className="btn-ghost btn-sm" aria-label="Partager"><Share2 size={14} /></button>}
    </div>
  );
}
