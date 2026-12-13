'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Heart, Menu, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/components/cart/CartProvider';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { useSavedList } from '@/components/engage/store';

/** En-tête du mini-site d'un vendeur : son logo, son nom, ses couleurs, ses favoris et le panier. */
export function SiteHeader({ base, name, logo, productIds, contactHref, variant = 'bar' }: {
  base: string; name: string; logo: string | null; productIds: string[]; contactHref: string; variant?: 'bar' | 'center' | 'float' | 'line';
}) {
  const pathname = usePathname();
  const { count, setOpen } = useCart();
  const { items } = useSavedList('opl_favs');
  const favs = items.filter((p) => productIds.includes(p.id)).length;
  const [menu, setMenu] = useState(false);
  const links = [{ href: base, label: 'Accueil' }, { href: `${base}#produits`, label: 'Produits' }, { href: `${base}#a-propos`, label: 'À propos' }, { href: contactHref, label: 'Contact' }];
  const hover = 'hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)]';
  const brand = (
    <Link href={base} className="flex min-w-0 items-center gap-2.5">
      {logo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-[min(var(--radius),999px)] object-cover" />
        : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[min(var(--radius),999px)] bg-[var(--brand)] font-semibold text-[var(--on-brand)]">{name.slice(0, 1).toUpperCase()}</span>}
      <span className="tpl-title truncate text-lg !leading-none">{name}</span>
    </Link>
  );
  const nav = (cls = '') => (
    <nav className={`hidden items-center gap-1 md:flex ${cls}`} aria-label="Navigation du site">
      {links.map((l) => <Link key={l.label} href={l.href} className={`rounded-[var(--btn-radius)] px-3 py-2 text-[15px] transition ${hover} ${pathname === l.href ? 'font-semibold' : 'opacity-80 hover:opacity-100'}`}>{l.label}</Link>)}
    </nav>
  );
  const actions = (
    <div className="ml-auto flex items-center gap-1.5">
      <Link href={`${base}/favoris`} className={`relative grid h-10 w-10 place-items-center rounded-[var(--btn-radius)] transition ${hover}`} aria-label={`Mes favoris${favs ? `, ${favs}` : ''}`}>
        <Heart size={19} className={favs ? 'fill-[var(--brand)] text-[var(--brand)]' : ''} />
        {favs > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1 text-[11px] font-semibold text-[var(--on-brand)]">{favs}</span>}
      </Link>
      <button onClick={() => setOpen(true)} className="relative inline-flex h-10 items-center gap-2 rounded-[var(--btn-radius)] bg-[var(--brand)] px-3.5 text-sm font-semibold text-[var(--on-brand)] transition hover:brightness-110" aria-label={`Panier, ${count} article(s)`}>
        <ShoppingBag size={17} /><span className="hidden sm:inline">Panier</span>
        {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--ink)] px-1 text-[11px] font-semibold text-[var(--bg)]">{count}</span>}
      </button>
      <button onClick={() => setMenu((m) => !m)} className="grid h-10 w-10 place-items-center rounded-[var(--btn-radius)] md:hidden" aria-label="Menu" aria-expanded={menu}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
    </div>
  );
  const mobile = menu && (
    <nav className="container grid gap-1 pb-4 md:hidden" aria-label="Navigation mobile">
      {links.map((l) => <Link key={l.label} href={l.href} onClick={() => setMenu(false)} className="rounded-md px-3 py-2.5">{l.label}</Link>)}
      <Link href={`${base}/favoris`} onClick={() => setMenu(false)} className="inline-flex items-center gap-2 rounded-md px-3 py-2.5"><Heart size={16} />Mes favoris</Link>
      <Link href={contactHref} onClick={() => setMenu(false)} className="inline-flex items-center gap-2 rounded-md px-3 py-2.5"><MessageCircle size={16} />Écrire au vendeur</Link>
    </nav>
  );

  let header: React.ReactNode;
  if (variant === 'float') {
    header = (
      <header className="sticky top-3 z-40 px-3">
        <div className="mx-auto max-w-6xl rounded-[max(var(--radius),16px)] border border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_82%,transparent)] shadow-[0_18px_50px_-24px_rgba(0,0,0,.45)] backdrop-blur-xl">
          <div className="flex h-14 items-center gap-3 px-3 md:px-4">{brand}{nav('ml-4')}{actions}</div>
          {mobile}
        </div>
      </header>
    );
  } else if (variant === 'center') {
    header = (
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] backdrop-blur">
        <div className="container grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3">
          <span className="hidden md:block" />
          <div className="col-start-1 justify-self-start md:col-start-2 md:justify-self-center">{brand}</div>
          <div className="col-start-3 justify-self-end">{actions}</div>
        </div>
        <div className="hidden border-t border-[var(--line)] md:block">{nav('container justify-center py-1')}</div>
        {mobile}
      </header>
    );
  } else if (variant === 'line') {
    header = (
      <header className="relative z-40 border-b-2 border-[var(--ink)] bg-[var(--bg)]">
        <div className="container flex h-16 items-center gap-4">{brand}{nav('ml-auto mr-2')}<div className="ml-auto md:ml-0">{actions}</div></div>
        {mobile}
      </header>
    );
  } else {
    header = (
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_90%,transparent)] backdrop-blur">
        <div className="container flex h-16 items-center gap-4">{brand}{nav('ml-6')}{actions}</div>
        {mobile}
      </header>
    );
  }
  return <>{header}<CartDrawer /></>;
}
