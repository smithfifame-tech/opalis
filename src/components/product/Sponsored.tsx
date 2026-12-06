import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';
import { ProductCard } from './ProductCard';
import type { ProductView } from '@/lib/catalog';

/** Bandeau « À la une » de la boutique : produits boostés par leurs vendeurs. */
export function SponsoredStrip({ products }: { products: ProductView[] }) {
  if (!products.length) return null;
  return (
    <section aria-label="À la une" className="mb-10 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-5 md:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-violet-deep"><span className="grid h-7 w-7 place-items-center rounded-full bg-violet text-white"><Sparkles size={14} /></span>À la une</p>
        <Link href="/devenir-vendeur" className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-violet">Produits mis en avant par leurs créateurs <ArrowRight size={12} /></Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </section>
  );
}
