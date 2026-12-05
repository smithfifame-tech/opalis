'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useState, useTransition } from 'react';
import { Spinner } from '../ui/Basics';

export function useQueryNav() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const set = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) { if (v) p.set(k, v); else p.delete(k); }
    p.delete('page');
    start(() => router.push(`/boutique?${p.toString()}`, { scroll: false }));
  };
  return { params, set, pending };
}

export function ShopSearch() {
  const { params, set, pending } = useQueryNav();
  const [q, setQ] = useState(params.get('q') ?? '');
  return (
    <form onSubmit={(e) => { e.preventDefault(); set({ q: q.trim() || null }); }} className="relative w-full md:max-w-md" role="search">
      <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher dans la boutique…" className="input h-12 pl-11 pr-24" aria-label="Rechercher" />
      {q && <button type="button" onClick={() => { setQ(''); set({ q: null }); }} className="absolute right-[88px] top-1/2 -translate-y-1/2 text-neutral-400 hover:text-ink" aria-label="Effacer"><X size={16} /></button>}
      <button className="btn-primary btn-sm absolute right-1.5 top-1/2 -translate-y-1/2">{pending ? <Spinner size={14} /> : 'Chercher'}</button>
    </form>
  );
}

export function SortSelect() {
  const { params, set, pending } = useQueryNav();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-neutral-500 sm:inline">Trier par</span>
      <select value={params.get('tri') ?? 'populaires'} onChange={(e) => set({ tri: e.target.value })} className="input h-10 w-auto min-w-[170px]">
        <option value="populaires">Popularité</option><option value="nouveautes">Nouveautés</option><option value="notes">Mieux notés</option>
        <option value="prix-asc">Prix croissant</option><option value="prix-desc">Prix décroissant</option>
      </select>
      {pending && <Spinner />}
    </label>
  );
}

export function Filters({ categories, counts }: { categories: { slug: string; name: string; kind: string; count: number }[]; counts: Record<string, number> }) {
  const { params, set } = useQueryNav();
  const [open, setOpen] = useState(false);
  const type = params.get('type') ?? '', cat = params.get('categorie') ?? '', level = params.get('niveau') ?? '', max = params.get('prix_max') ?? '';
  const active = [type, cat, level, max].filter(Boolean).length;
  const body = (
    <div className="space-y-8">
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Type</p>
        <div className="flex flex-wrap gap-2 lg:flex-col lg:items-stretch">
          {[['', 'Tout'], ['ebook', 'Ebooks'], ['course', 'Formations'], ['document', 'Documents'], ['service', 'Services']].map(([v, l]) => (
            <button key={v} onClick={() => set({ type: v || null, categorie: null })} className={`chip justify-between ${type === v ? 'chip-active' : ''}`}>
              {l}<span className="text-xs text-neutral-400 tabular">{v ? counts[v] : Object.values(counts).reduce((a, b) => a + b, 0)}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Catégories</p>
        <ul className="space-y-1">
          {categories.filter((c) => !type || c.kind === type).map((c) => (
            <li key={c.slug}>
              <button onClick={() => set({ categorie: cat === c.slug ? null : c.slug })} className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors ${cat === c.slug ? 'bg-violet-50 font-medium text-violet-deep' : 'hover:bg-neutral-50'}`}>
                <span className="flex items-center gap-2.5"><span className={`h-4 w-4 rounded-[4px] border ${cat === c.slug ? 'border-violet bg-violet' : 'border-ink/60'}`} />{c.name}</span>
                <span className="text-xs text-neutral-400 tabular">{c.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Niveau</p>
        <div className="flex flex-wrap gap-2">
          {['Débutant', 'Intermédiaire', 'Avancé'].map((l) => <button key={l} onClick={() => set({ niveau: level === l ? null : l })} className={`chip ${level === l ? 'chip-active' : ''}`}>{l}</button>)}
        </div>
      </div>
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Budget maximum</p>
        <div className="flex flex-wrap gap-2">
          {[['10000', '≤ 10 000'], ['50000', '≤ 50 000'], ['100000', '≤ 100 000']].map(([v, l]) => <button key={v} onClick={() => set({ prix_max: max === v ? null : v })} className={`chip ${max === v ? 'chip-active' : ''}`}>{l} F</button>)}
        </div>
      </div>
      {active > 0 && <button onClick={() => set({ type: null, categorie: null, niveau: null, prix_max: null })} className="btn-ghost btn-sm w-full"><X size={14} /> Réinitialiser les filtres</button>}
    </div>
  );
  return (
    <>
      <button onClick={() => setOpen((o) => !o)} className="btn-outline btn-sm lg:hidden" aria-expanded={open}><SlidersHorizontal size={15} /> Filtres{active ? ` (${active})` : ''}</button>
      <div className={`${open ? 'block' : 'hidden'} col-span-full rounded-lg border border-neutral-200 p-5 lg:hidden`}>{body}</div>
      <aside className="hidden lg:block" aria-label="Filtres">{body}</aside>
    </>
  );
}
