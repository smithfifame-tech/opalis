'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

/* Accordéon */
export function Accordion({ items, defaultOpen = 0 }: { items: { q: string; a: React.ReactNode }[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  return (
    <div className="divide-y divide-neutral-200 border-y border-neutral-200">
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <div key={i}>
            <button onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-6 py-5 text-left text-[17px] font-medium text-ink hover:text-violet-deep">
              {it.q}
              <span className={clsx('grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-all duration-300', isOpen ? 'rotate-180 border-violet bg-violet text-white' : 'border-neutral-300')}>
                <ChevronDown size={16} />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }} className="overflow-hidden">
                  <div className="pb-6 pr-12 text-[15px] leading-relaxed text-neutral-600">{it.a}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

/* Onglets */
export function Tabs({ tabs, initial = 0 }: { tabs: { label: string; content: React.ReactNode; count?: number }[]; initial?: number }) {
  const [i, setI] = useState(initial);
  return (
    <div>
      <div role="tablist" className="flex gap-1 overflow-x-auto scrollbar-none border-b hairline">
        {tabs.map((t, k) => (
          <button key={t.label} role="tab" aria-selected={i === k} onClick={() => setI(k)}
            className={clsx('relative shrink-0 px-4 h-12 text-[15px] font-medium transition-colors', i === k ? 'text-violet-deep' : 'text-neutral-500 hover:text-ink')}>
            {t.label}{t.count !== undefined && <span className="ml-1.5 text-xs text-neutral-400">{t.count}</span>}
            {i === k && <motion.span layoutId="tab-underline" className="absolute inset-x-3 -bottom-px h-0.5 bg-violet" />}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={i} role="tabpanel" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="pt-8">
          {tabs[i]?.content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* Carrousel horizontal (défilement natif + boutons) */
export function Carousel({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = () => {
    const el = ref.current; if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  };
  useEffect(() => { update(); }, []);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: 'smooth' });
  return (
    <div className="relative">
      <div className="mb-6 flex justify-end gap-2">
        <button onClick={() => go(-1)} disabled={edges.start} className="btn-outline btn-sm h-10 w-10 p-0" aria-label={`${label} : précédent`}><ChevronLeft size={18} /></button>
        <button onClick={() => go(1)} disabled={edges.end} className="btn-outline btn-sm h-10 w-10 p-0" aria-label={`${label} : suivant`}><ChevronRight size={18} /></button>
      </div>
      <div ref={ref} onScroll={update} className="flex snap-x snap-mandatory gap-5 overflow-x-auto scrollbar-none pb-2 -mx-5 px-5 md:mx-0 md:px-0" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

/* Menu déroulant */
export function Dropdown({ trigger, children, align = 'right' }: { trigger: React.ReactNode; children: React.ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, []);
  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            onClick={() => setOpen(false)}
            className={clsx('absolute z-50 mt-2 min-w-[220px] rounded-lg border border-neutral-200 bg-white p-1.5 shadow-lift', align === 'right' ? 'right-0' : 'left-0')}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export const dropdownItem = 'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink hover:bg-violet-50 text-left';
