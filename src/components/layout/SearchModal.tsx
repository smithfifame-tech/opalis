'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Modal } from '../ui/Modal';
import { ProductCover } from '../illustrations/ProductCover';
import { Spinner } from '../ui/Basics';
import { formatPrice, typeLabel } from '@/lib/format';
import { coverSrc } from '@/lib/media';

interface Hit { id: string; slug: string; title: string; type: string; finalPrice: number; cover_variant: number; cover_image?: string | null; subtitle: string }

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 60); }, [open]);
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true); setError(false);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error();
        setHits((await res.json()).results);
      } catch (e) { if ((e as Error).name !== 'AbortError') setError(true); }
      finally { setLoading(false); }
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, open]);

  return (
    <Modal open={open} onClose={onClose} size="lg">
      <form onSubmit={(e) => { e.preventDefault(); onClose(); router.push(`/boutique?q=${encodeURIComponent(q)}`); }} className="-m-6 mb-0">
        <label className="flex items-center gap-3 border-b hairline px-6 h-16">
          <Search size={20} className="text-violet" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un ebook, une formation, un service…" className="h-full flex-1 bg-transparent text-lg outline-none placeholder:text-neutral-400" aria-label="Recherche" />
          {loading && <Spinner />}
        </label>
      </form>
      <div className="-mx-2 mt-4 min-h-[200px]">
        {error && <p className="px-2 py-10 text-center text-sm text-neutral-500">La recherche est momentanément indisponible. Réessayez.</p>}
        {!error && !loading && hits.length === 0 && <p className="px-2 py-10 text-center text-sm text-neutral-500">Aucun résultat pour « {q} ». Essayez un autre mot-clé.</p>}
        <ul>
          {hits.map((h) => (
            <li key={h.id}>
              <Link href={`/produit/${h.slug}`} onClick={onClose} className="flex items-center gap-4 rounded-lg px-2 py-2.5 hover:bg-violet-50">
                <div className="h-14 w-[42px] shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={h.cover_variant} image={coverSrc(h)} title={h.title} type={h.type} className="h-full w-full" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{h.title}</p>
                  <p className="truncate text-sm text-neutral-500">{typeLabel[h.type]} · {h.subtitle}</p>
                </div>
                <span className="text-sm font-semibold tabular">{formatPrice(h.finalPrice)}</span>
              </Link>
            </li>
          ))}
        </ul>
        {q && hits.length > 0 && (
          <Link href={`/boutique?q=${encodeURIComponent(q)}`} onClick={onClose} className="mt-2 flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium text-violet hover:bg-violet-50">
            Voir tous les résultats <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </Modal>
  );
}
