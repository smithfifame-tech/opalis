'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Heart, Menu, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/components/cart/CartProvider';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { useSavedList } from '@/components/engage/store';

/** En-tête du mini-site d'un vendeur : son logo, son nom, ses couleurs, ses favoris et le panier. */
export function SiteHeader({ base, name, logo, productIds, contactHref, dark }: {
  base: string; name: string; logo: string | null; productIds: string[]; contactHref: string; dark: boolean;
}) {
  const pathname = usePathname();
  const { count, setOpen } = useCart();
  const { items } = useSavedList('opl_favs');
  const favs = items.filter((p) => productIds.includes(p.id)).length;
  const [menu, setMenu] = useState(false);
  const links = [{ href: base, label: 'Accueil' }, { href: `${base}#produits`, label: 'Produits' }, { href: `${base}#a-propos`, label: 'À propos' }];
  const bar = dark ? 'border-white/10 bg-[#0d0d12]/90 text-white' : 'border-neutral-200 bg-white/90 text-ink';
  return (
    <>
      <header className={`sticky top-0 z-40 border-b backdrop-blur ${bar}`}>
        <div className="container flex h-16 items-center gap-4">
          <Link href={base} className="flex min-w-0 items-center gap-2.5">
            {logo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
              : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--brand)] font-semibold text-[var(--on-brand)]">{name.slice(0, 1).toUpperCase()}</span>}
            <span className="truncate text-lg font-semibold tracking-tight">{name}</span>
          </Link>
          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Navigation du site">
            {links.map((l) => <Link key={l.href} href={l.href} className={`rounded-md px-3 py-2 text-[15px] opacity-80 transition hover:opacity-100 ${pathname === l.href ? 'font-medium opacity-100' : ''}`}>{l.label}</Link>)}
            <Link href={contactHref} className="rounded-md px-3 py-2 text-[15px] opacity-80 transition hover:opacity-100">Contact</Link>
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <Link href={`${base}/favoris`} className="relative grid h-10 w-10 place-items-center rounded-md transition hover:bg-black/5" aria-label={`Mes favoris${favs ? `, ${favs}` : ''}`}>
              <Heart size={19} className={favs ? 'fill-[var(--brand)] text-[var(--brand)]' : ''} />
              {favs > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1 text-[11px] font-semibold text-[var(--on-brand)]">{favs}</span>}
            </Link>
            <button onClick={() => setOpen(true)} className="relative inline-flex h-10 items-center gap-2 rounded-md bg-[var(--brand)] px-3.5 text-sm font-medium text-[var(--on-brand)] transition hover:opacity-90" aria-label={`Panier, ${count} article(s)`}>
              <ShoppingBag size={17} /><span className="hidden sm:inline">Panier</span>
              {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-semibold text-white">{count}</span>}
            </button>
            <button onClick={() => setMenu((m) => !m)} className="grid h-10 w-10 place-items-center rounded-md md:hidden" aria-label="Menu" aria-expanded={menu}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
        {menu && (
          <nav className="container grid gap-1 pb-4 md:hidden" aria-label="Navigation mobile">
            {links.map((l) => <Link key={l.href} href={l.href} onClick={() => setMenu(false)} className="rounded-md px-3 py-2.5">{l.label}</Link>)}
            <Link href={`${base}/favoris`} onClick={() => setMenu(false)} className="rounded-md px-3 py-2.5">Mes favoris</Link>
            <Link href={contactHref} onClick={() => setMenu(false)} className="inline-flex items-center gap-2 rounded-md px-3 py-2.5"><MessageCircle size={16} />Contacter</Link>
          </nav>
        )}
      </header>
      <CartDrawer />
    </>
  );
}
