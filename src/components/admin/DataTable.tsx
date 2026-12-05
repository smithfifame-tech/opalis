'use client';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyArt } from '../illustrations/Art';

export interface Row { id: string; cells: React.ReactNode[]; search: string; actions?: React.ReactNode; filter?: string }

/** Table d'administration : recherche instantanée, filtres, pagination, affichage en cartes sur mobile. */
export function DataTable({ headers, rows, pageSize = 12, filters, placeholder = 'Rechercher…', empty = 'Aucun élément.', initialQuery = '', initialFilter = '' }: {
  headers: string[]; rows: Row[]; pageSize?: number; filters?: { value: string; label: string }[]; placeholder?: string; empty?: string; initialQuery?: string; initialFilter?: string;
}) {
  const [q, setQ] = useState(initialQuery);
  const [f, setF] = useState(initialFilter);
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => rows.filter((r) => (!f || r.filter === f) && (!q.trim() || r.search.toLowerCase().includes(q.trim().toLowerCase()))), [rows, q, f]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * pageSize, cur * pageSize);
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b hairline p-4 md:flex-row md:items-center md:justify-between">
        <label className="relative w-full md:max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={placeholder} className="input h-10 pl-9" aria-label="Rechercher" />
        </label>
        {filters && (
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
            {[{ value: '', label: 'Tous' }, ...filters].map((x) => (
              <button key={x.value} onClick={() => { setF(x.value); setPage(1); }} className={`chip h-8 shrink-0 text-xs ${f === x.value ? 'chip-active' : ''}`}>
                {x.label}<span className="text-neutral-400 tabular">{x.value ? rows.filter((r) => r.filter === x.value).length : rows.length}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {slice.length === 0 ? (
        <div className="flex flex-col items-center py-14 text-center"><EmptyArt className="w-32" /><p className="mt-3 text-sm text-neutral-500">{q || f ? 'Aucun résultat pour ces critères.' : empty}</p></div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wider text-neutral-500">
                <tr>{headers.map((h, i) => <th key={i} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}<th className="px-4 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {slice.map((r) => (
                  <tr key={r.id} className="hover:bg-violet-50/40">
                    {r.cells.map((c, i) => <td key={i} className="px-4 py-3 align-middle">{c}</td>)}
                    <td className="px-4 py-3 text-right"><div className="flex justify-end gap-1">{r.actions}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-neutral-100 md:hidden">
            {slice.map((r) => (
              <li key={r.id} className="p-4">
                <div className="space-y-1.5 text-sm">{r.cells.map((c, i) => <div key={i} className="flex items-start justify-between gap-4"><span className="shrink-0 text-xs text-neutral-500">{headers[i]}</span><span className="min-w-0 text-right">{c}</span></div>)}</div>
                {r.actions && <div className="mt-3 flex flex-wrap justify-end gap-1.5">{r.actions}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="flex items-center justify-between border-t hairline px-4 py-3 text-sm text-neutral-500">
        <span className="tabular">{filtered.length} élément{filtered.length > 1 ? 's' : ''}</span>
        <div className="flex items-center gap-1">
          <button onClick={() => setPage(cur - 1)} disabled={cur <= 1} className="btn-ghost h-8 w-8 p-0" aria-label="Page précédente"><ChevronLeft size={16} /></button>
          <span className="tabular">{cur} / {pages}</span>
          <button onClick={() => setPage(cur + 1)} disabled={cur >= pages} className="btn-ghost h-8 w-8 p-0" aria-label="Page suivante"><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  );
}
