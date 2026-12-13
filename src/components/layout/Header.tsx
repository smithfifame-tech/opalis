'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Search, ShoppingBag, User, X, BookOpen, PlayCircle, FileText, Briefcase, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Logo } from '../ui/Basics';
import { Dropdown, dropdownItem } from '../ui/Interactive';
import { useCart } from '../cart/CartProvider';
import { CartDrawer } from '../cart/CartDrawer';
import { SearchModal } from './SearchModal';
import { useSavedList } from '../engage/store';

export interface HeaderUser { name: string; email: string; role: string }

const NAV = [
  { label: 'Boutique', href: '/boutique' },
  { label: 'Ebooks', href: '/boutique?type=ebook' },
  { label: 'Formations', href: '/formations' },
  { label: 'Services', href: '/services' },
  { label: 'Vendeurs', href: '/vendeurs' },
  { label: 'À propos', href: '/a-propos' },
];
const MEGA = [
  { icon: BookOpen, label: 'Ebooks', desc: 'Guides PDF à lire partout', href: '/boutique?type=ebook' },
  { icon: PlayCircle, label: 'Formations', desc: 'Cours vidéo avec progression', href: '/formations' },
  { icon: FileText, label: 'Documents', desc: 'Modèles prêts à l’emploi', href: '/boutique?type=document' },
  { icon: Briefcase, label: 'Services', desc: 'Prestations sur mesure', href: '/services' },
];

export function Header({ user }: { user: HeaderUser | null }) {
  const pathname = usePathname();
  // Accueil = vitrine de la place de marché : pas de favoris ni de panier (ils vivent sur les sites des vendeurs et les fiches produits)
  const isHome = pathname === "/";
  const router = useRouter();
  const { count, setOpen } = useCart();
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { setMobile(false); }, [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener('scroll', on, { passive: true });
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); } };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('keydown', key); };
  }, []);
  const active = (href: string) => href.split('?')[0] === pathname && (href.includes('?') ? false : true);

  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); router.push('/'); router.refresh(); }

  return (
    <>
      <header className={clsx('sticky top-0 z-50 border-b bg-white/85 backdrop-blur-xl transition-colors', scrolled ? 'border-neutral-200' : 'border-transparent')}>
        <div className="container flex h-[72px] items-center gap-8">
          <Link href="/" aria-label="OPALIS — accueil"><Logo /></Link>
          <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Navigation principale">
            <div className="group relative">
              <Link href="/boutique" aria-current={pathname === '/boutique' ? 'page' : undefined} className={clsx('nav-link inline-flex items-center gap-1 rounded-md px-3 py-2 text-[15px] transition-colors hover:text-violet', pathname === '/boutique' ? 'text-violet-deep font-medium' : 'text-ink')}>
                Boutique <ChevronDown size={14} className="transition-transform group-hover:rotate-180" />
              </Link>
              <div className="invisible absolute left-0 top-full translate-y-2 pt-3 opacity-0 transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-focus-within:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div className="grid w-[520px] grid-cols-2 gap-1 rounded-xl border border-neutral-200 bg-white p-2 shadow-lift">
                  {MEGA.map((m) => (
                    <Link key={m.label} href={m.href} className="group/item flex gap-3 rounded-lg p-3 transition-colors hover:bg-violet-50">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-violet-50 text-violet transition-all duration-300 group-hover/item:rotate-[-6deg] group-hover/item:bg-violet group-hover/item:text-white"><m.icon size={18} /></span>
                      <span><span className="block text-sm font-semibold text-ink">{m.label}</span><span className="text-xs text-neutral-500">{m.desc}</span></span>
                    </Link>
                  ))}
                  <Link href="/boutique?tri=nouveautes" className="col-span-2 mt-1 rounded-lg bg-violet-deep px-4 py-3 text-sm text-white hover:bg-violet">Découvrir les nouveautés →</Link>
                </div>
              </div>
            </div>
            {NAV.slice(1).map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined} className={clsx('nav-link whitespace-nowrap rounded-md px-3 py-2 text-[15px] transition-colors hover:text-violet', active(n.href) ? 'text-violet-deep font-medium' : 'text-ink')}>{n.label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <button onClick={() => setSearch(true)} className="hidden h-10 items-center gap-3 rounded-md border border-neutral-200 pl-3 pr-2 text-sm text-neutral-500 hover:border-ink md:inline-flex" aria-label="Rechercher">
              <Search size={16} /> Rechercher <kbd className="rounded border border-neutral-200 px-1.5 text-[11px] font-mono">⌘K</kbd>
            </button>
            <button onClick={() => setSearch(true)} className="btn-ghost h-10 w-10 p-0 md:hidden" aria-label="Rechercher"><Search size={19} /></button>
            {!isHome && <FavLink />}
            {user ? (
              <Dropdown trigger={
                <button className="btn-ghost h-10 gap-2 px-2" aria-label="Mon compte">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-violet text-xs font-semibold text-white">{user.name.slice(0, 1).toUpperCase()}</span>
                  <ChevronDown size={14} className="hidden sm:block" />
                </button>}>
                <div className="px-3 py-2"><p className="text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-neutral-500">{user.email}</p></div>
                <div className="my-1 h-px bg-neutral-200" />
                <Link href="/compte" className={dropdownItem}><LayoutDashboard size={15} /> Mon espace</Link>
                <Link href="/compte/bibliotheque" className={dropdownItem}><BookOpen size={15} /> Bibliothèque</Link>
                <Link href="/vendeur" className={dropdownItem}><Briefcase size={15} /> Espace vendeur</Link>
                {(user.role === 'admin' || user.role === 'superadmin') && <Link href="/admin" className={dropdownItem}><Shield size={15} /> Administration</Link>}
                <button onClick={logout} className={dropdownItem}><LogOut size={15} /> Déconnexion</button>
              </Dropdown>
            ) : (
              <Link href="/connexion" className="btn-ghost hidden h-10 sm:inline-flex"><User size={17} /> Connexion</Link>
            )}
            {!isHome && <button onClick={() => setOpen(true)} className="btn-primary relative h-10 px-3.5" aria-label={`Panier, ${count} article(s)`}>
              <ShoppingBag size={17} /><span className="hidden sm:inline">Panier</span>
              {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-violet px-1 text-[11px] font-semibold tabular">{count}</span>}
            </button>}
            <button onClick={() => setMobile((m) => !m)} className="btn-ghost h-10 w-10 p-0 lg:hidden" aria-label="Menu" aria-expanded={mobile}>
              {mobile ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {mobile && (
            <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t hairline bg-white lg:hidden" aria-label="Navigation mobile">
              <div className="container py-4">
                <div className="grid grid-cols-2 gap-2">
                  {MEGA.map((m) => (
                    <Link key={m.label} href={m.href} className="flex items-center gap-3 rounded-lg border border-neutral-200 p-3">
                      <m.icon size={18} className="text-violet" /><span className="text-sm font-medium">{m.label}</span>
                    </Link>
                  ))}
                </div>
                <div className="mt-3 divide-y divide-neutral-100">
                  {[...NAV, { label: 'Contact', href: '/contact' }, { label: 'Débloquer un produit', href: '/deblocage' }].map((n) => (
                    <Link key={n.href} href={n.href} className="block py-3.5 text-[16px]">{n.label}</Link>
                  ))}
                </div>
                {!user && <Link href="/connexion" className="btn-primary mt-3 w-full">Connexion / Inscription</Link>}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
      <SearchModal open={search} onClose={() => setSearch(false)} />
      <CartDrawer />
    </>
  );
}

function FavLink() {
  const { items, ready } = useSavedList('opl_favs');
  const n = ready ? items.length : 0;
  return (
    <Link href="/favoris" className="btn-ghost relative h-10 w-10 p-0" aria-label={`Favoris${n ? `, ${n}` : ''}`}>
      <Heart size={19} className={n ? 'fill-violet/15 text-violet' : ''} />
      {n > 0 && <span key={n} className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] animate-pop-in place-items-center rounded-full bg-violet px-1 text-[10px] font-semibold text-white">{n}</span>}
    </Link>
  );
}
