'use client';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Award, Download } from 'lucide-react';
import { getCertificateAction } from '@/app/compte/certificat-actions';

/** Certificat de réussite d'une formation : à obtenir une fois la formation terminée. */
export function CertificateButton({ productId, code, percent, min, defaultName }: { productId: string; code: string | null; percent: number; min: number; defaultName: string }) {
  const [c, setC] = useState(code);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  if (c) return (
    <div className="flex flex-wrap gap-2">
      <a href={`/api/certificat/${c}`} className="btn-outline btn-sm"><Download size={14} />Mon certificat (PDF)</a>
      <Link href={`/certificat/${c}`} className="btn-ghost btn-sm">Lien de vérification</Link>
    </div>
  );
  if (percent < min) return <p className="flex items-center gap-1.5 text-xs text-neutral-500"><Award size={14} />Certificat de réussite disponible à la fin de la formation.</p>;
  if (!open) return <button type="button" className="btn-violet btn-sm" onClick={() => setOpen(true)}><Award size={14} />Obtenir mon certificat</button>;
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); setErr(''); start(async () => { const r = await getCertificateAction(productId, name); if (r.error) setErr(r.error); else setC(r.code!); }); }}>
      <label className="sr-only" htmlFor={`cert-${productId}`}>Nom inscrit sur le certificat</label>
      <input id={`cert-${productId}`} className="input h-9 w-56" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Nom inscrit sur le certificat" />
      <button className="btn-violet btn-sm" disabled={pending}>Créer le certificat</button>
      {err && <p className="basis-full text-xs text-ink">{err}</p>}
    </form>
  );
}
