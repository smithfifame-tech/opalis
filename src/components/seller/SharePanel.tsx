'use client';
import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, MessageCircle, Send, Share2 } from 'lucide-react';

/** Lien du produit, QR code et partage en un clic (WhatsApp, Facebook, Telegram). */
export function SharePanel({ url, title, message, qrSvg, qrPng, fileBase }: { url: string; title: string; message: string; qrSvg: string; qrPng: string; fileBase: string }) {
  const [copied, setCopied] = useState<'link' | 'msg' | null>(null);
  const copy = async (text: string, k: 'link' | 'msg') => { try { await navigator.clipboard.writeText(text); setCopied(k); setTimeout(() => setCopied(null), 1800); } catch { /* ignore */ } };
  const full = `${message}\n${url}`;
  const enc = encodeURIComponent;
  const [canShare, setCanShare] = useState(false);
  useEffect(() => { setCanShare('share' in navigator); }, []);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_260px] [&>*]:min-w-0">
      <div>
        <label className="field-label" htmlFor="product-link">Lien de votre produit</label>
        <div className="flex items-center gap-2 rounded-lg border-2 border-violet bg-white p-1.5 pl-3">
          <input id="product-link" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 truncate bg-transparent font-mono text-sm outline-none" />
          <button type="button" onClick={() => copy(url, 'link')} className="btn-violet btn-sm shrink-0">{copied === 'link' ? <><Check size={14} />Copié</> : <><Copy size={14} />Copier</>}</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`https://wa.me/?text=${enc(full)}`} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm"><MessageCircle size={15} />WhatsApp</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm"><Share2 size={15} />Facebook</a>
          <a href={`https://t.me/share/url?url=${enc(url)}&text=${enc(message)}`} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm"><Send size={15} />Telegram</a>
          {canShare && <button type="button" className="btn-outline btn-sm" onClick={() => navigator.share({ title, text: message, url }).catch(() => {})}><Share2 size={15} />Plus…</button>}
          <a href={url} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm"><ExternalLink size={15} />Ouvrir la fiche</a>
        </div>
        <div className="mt-6">
          <p className="field-label">Message prêt à envoyer</p>
          <div className="rounded-lg bg-neutral-50 p-4 text-sm leading-relaxed text-neutral-700 whitespace-pre-line">{full}</div>
          <button type="button" onClick={() => copy(full, 'msg')} className="btn-ghost btn-sm mt-2 -ml-2">{copied === 'msg' ? <><Check size={14} />Message copié</> : <><Copy size={14} />Copier le message</>}</button>
        </div>
      </div>
      <div className="flex flex-col items-center rounded-xl border hairline bg-white p-5 text-center">
        <div className="w-full max-w-[200px] [&>svg]:h-auto [&>svg]:w-full" aria-label={`QR code vers ${title}`} role="img" dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <p className="mt-3 text-xs text-neutral-500">À imprimer sur vos flyers, stories et cartes de visite : on scanne, on achète.</p>
        <a href={qrPng} download={`${fileBase}-qr.png`} className="btn-outline btn-sm mt-3"><Download size={14} />Télécharger le QR code</a>
      </div>
    </div>
  );
}
