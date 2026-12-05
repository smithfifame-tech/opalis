'use client';
import { Tag, X } from 'lucide-react';
import { useState } from 'react';
import { formatPrice } from '@/lib/format';
import { Spinner } from '../ui/Basics';
import type { QuoteResult } from './useQuote';

export function CouponField({ quote, coupon, setCoupon, loading }: { quote: QuoteResult | null; coupon: string; setCoupon: (c: string) => void; loading: boolean }) {
  const [value, setValue] = useState('');
  const applied = quote?.coupon?.ok ? quote.coupon : null;
  const apply = () => { if (value.trim()) setCoupon(value.trim().toUpperCase()); };
  if (applied) return (
    <div className="flex items-center justify-between rounded-md bg-violet-50 px-3 py-2.5 text-sm">
      <span className="flex items-center gap-2 font-medium text-violet-deep"><Tag size={15} />{applied.code} appliqué</span>
      <button type="button" onClick={() => setCoupon('')} className="text-neutral-500 hover:text-ink" aria-label="Retirer le code"><X size={15} /></button>
    </div>
  );
  return (
    <div>
      <label htmlFor="coupon" className="field-label">Code promotionnel</label>
      <div className="flex gap-2">
        <input id="coupon" value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } }} enterKeyHint="done" placeholder="BIENVENUE10" className="input uppercase" aria-invalid={!!(coupon && quote?.coupon && !quote.coupon.ok)} />
        <button type="button" onClick={apply} className="btn-outline shrink-0" disabled={loading}>{loading && coupon === value.toUpperCase() ? <Spinner /> : 'Appliquer'}</button>
      </div>
      {coupon && quote?.coupon && !quote.coupon.ok && <p className="field-error" role="alert">{quote.coupon.message}</p>}
    </div>
  );
}

export function Totals({ quote, loading }: { quote: QuoteResult | null; loading: boolean }) {
  if (!quote) return <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-5" />)}</div>;
  return (
    <dl className={`space-y-3 text-sm transition-opacity ${loading ? 'opacity-50' : ''}`}>
      <div className="flex justify-between"><dt className="text-neutral-600">Sous-total</dt><dd className="tabular">{formatPrice(quote.subtotal)}</dd></div>
      <div className="flex justify-between"><dt className="text-neutral-600">Réductions</dt><dd className="tabular text-violet">{quote.discount ? `− ${formatPrice(quote.discount)}` : '—'}</dd></div>
      <div className="flex justify-between border-t hairline pt-4 text-base"><dt className="font-semibold">Total</dt><dd className="text-xl font-semibold tabular">{formatPrice(quote.total)}</dd></div>
      <p className="text-xs text-neutral-500">Prix TTC, en francs CFA. Aucun frais caché.</p>
    </dl>
  );
}
