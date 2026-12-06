import Link from 'next/link';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import clsx from 'clsx';
import { LogoMark } from './LogoMark';
import { WordReveal } from '../motion/Effects';

export function Logo({ light = false, className = '', size = 32 }: { light?: boolean; className?: string; size?: number }) {
  return (
    <span className={clsx('group/logo inline-flex items-center gap-2.5', className)}>
      <LogoMark variant={light ? 'white' : 'color'} size={size} className="transition-transform duration-500 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)] group-hover/logo:rotate-[22.5deg] group-hover/logo:scale-105" />
      <span className={clsx('text-[19px] font-semibold tracking-[0.14em]', light ? 'text-white' : 'text-ink')}>OPALIS</span>
    </span>
  );
}

export function SectionHeading({ eyebrow, title, intro, align = 'left', action }: {
  eyebrow?: string; title: React.ReactNode; intro?: React.ReactNode; align?: 'left' | 'center'; action?: React.ReactNode;
}) {
  return (
    <div className={clsx('mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between', align === 'center' && 'md:flex-col md:items-center text-center')}>
      <div className={clsx('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow && <p className="eyebrow mb-4"><span className="h-px w-6 bg-violet" />{eyebrow}</p>}
        {typeof title === 'string' ? <WordReveal text={title} className="text-display-lg" /> : <h2 className="text-display-lg">{title}</h2>}
        {intro && <p className="mt-5 text-lg leading-relaxed text-neutral-600">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Fil d’Ariane" className="text-sm text-neutral-500">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight size={14} className="text-neutral-300" />}
            {it.href ? <Link href={it.href} className="hover:text-violet">{it.label}</Link> : <span className="text-ink" aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Rating({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm" aria-label={`Note ${value} sur 5`}>
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-violet text-violet' : 'text-neutral-300'} strokeWidth={1.5} />
        ))}
      </span>
      <span className="font-medium text-ink tabular">{value.toFixed(1)}</span>
      {count !== undefined && <span className="text-neutral-500">({count})</span>}
    </span>
  );
}

export function Pagination({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (p: number) => string }) {
  if (pages <= 1) return null;
  const list = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1);
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1.5">
      <Link aria-disabled={page <= 1} href={hrefFor(Math.max(1, page - 1))} className={clsx('btn-outline btn-sm w-10 p-0', page <= 1 && 'pointer-events-none opacity-40')} aria-label="Page précédente"><ChevronLeft size={16} /></Link>
      {list.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - list[i - 1] > 1 && <span className="px-1 text-neutral-400">…</span>}
          <Link href={hrefFor(p)} aria-current={p === page ? 'page' : undefined}
            className={clsx('btn-sm btn w-10 p-0 tabular', p === page ? 'bg-ink text-white' : 'border border-neutral-200 hover:border-ink')}>{p}</Link>
        </span>
      ))}
      <Link aria-disabled={page >= pages} href={hrefFor(Math.min(pages, page + 1))} className={clsx('btn-outline btn-sm w-10 p-0', page >= pages && 'pointer-events-none opacity-40')} aria-label="Page suivante"><ChevronRight size={16} /></Link>
    </nav>
  );
}

export function Price({ value, compareAt, size = 'md' }: { value: number; compareAt?: number | null; size?: 'sm' | 'md' | 'lg' }) {
  const fmt = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n).replace(/ | /g, ' ')} FCFA`;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 tabular">
      <span className={clsx('whitespace-nowrap font-semibold text-ink', size === 'lg' ? 'text-3xl tracking-tight' : size === 'sm' ? 'text-sm' : 'text-[17px]')}>{fmt(value)}</span>
      {compareAt ? <span className={clsx('whitespace-nowrap text-neutral-400 line-through', size === 'lg' ? 'text-lg' : 'text-sm')}>{fmt(compareAt)}</span> : null}
    </span>
  );
}

export function Spinner({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={clsx('animate-spin', className)} aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" fill="none" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    paid: ['Payée', 'badge-solid'], succeeded: ['Réussie', 'badge-solid'], published: ['Publié', 'badge-solid'], active: ['Actif', 'badge-solid'], redeemed: ['Utilisé', 'badge-violet'],
    pending_payment: ['En attente', 'badge-outline'], pending: ['En attente', 'badge-outline'], created: ['Créée', 'badge-outline'], unpaid: ['Non payée', 'badge-outline'],
    failed: ['Échouée', 'badge-ink'], cancelled: ['Annulée', 'badge-ink'], refunded: ['Remboursée', 'badge-violet'], revoked: ['Révoqué', 'badge-ink'],
    draft: ['Brouillon', 'badge-outline'], blocked: ['Suspendu', 'badge-ink'], open: ['Ouvert', 'badge-solid'], answered: ['Répondu', 'badge-violet'], closed: ['Fermé', 'badge-outline'],
    new: ['Nouveau', 'badge-solid'], in_progress: ['En cours', 'badge-violet'], done: ['Terminé', 'badge-outline'], archived: ['Archivé', 'badge-outline'],
    sent: ['Envoyé', 'badge-solid'], simulated: ['Simulé', 'badge-violet'], inactive: ['Inactif', 'badge-outline'], hidden: ['Masqué', 'badge-outline'],
  };
  const [label, cls] = map[status] ?? [status, 'badge-outline'];
  return <span className={cls}>{label}</span>;
}
