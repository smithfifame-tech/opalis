'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BookOpen, FileText, GraduationCap, Home, LifeBuoy, LogOut, Menu, Package, Settings, User, X, KeyRound, Shield, Store, Wallet, PlusCircle, BarChart3, Boxes, Rocket, MessageCircle, Megaphone, Globe, Sparkles, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Logo } from '../ui/Basics';

export interface NavItem { href: string; label: string; icon: keyof typeof ICONS; badge?: number }
const ICONS = { Home, User, Package, BookOpen, GraduationCap, FileText, Bell, LifeBuoy, Settings, KeyRound, Shield, Store, Wallet, PlusCircle, BarChart3, Boxes, Rocket, MessageCircle, Megaphone, Globe, Sparkles, Zap };

/** Coque à barre latérale, partagée par l'espace client (variante claire). */
export function SidebarShell({ nav, user, children, footer }: { nav: NavItem[]; user: { name: string; email: string; role: string; avatar?: string | null }; children: React.ReactNode; footer?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const isActive = (href: string) => (href === '/compte' || href === '/vendeur' || href === '/vendeur/produits' ? pathname === href : pathname.startsWith(href));
  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); router.push('/'); router.refresh(); }

  const side = (
    <div className="flex h-full flex-col">
      <div className="flex h-[72px] items-center justify-between px-6"><Link href="/"><Logo /></Link><button onClick={() => setOpen(false)} className="btn-ghost h-9 w-9 p-0 lg:hidden" aria-label="Fermer"><X size={18} /></button></div>
      <div className="mx-4 flex items-center gap-3 rounded-lg bg-violet-50 p-3">
        {user.avatar
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={user.avatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
          : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet font-semibold text-white">{user.name[0]?.toUpperCase()}</span>}
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-neutral-500">{user.email}</p></div>
      </div>
      <nav className="mt-6 flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Espace client">
        {nav.map((n) => {
          const I = ICONS[n.icon];
          return (
            <Link key={n.href} href={n.href} className={clsx('relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] transition-all duration-200', isActive(n.href) ? 'bg-ink text-white' : 'text-neutral-600 hover:translate-x-1 hover:bg-violet-50 hover:text-violet-deep')}>
              <I size={18} />{n.label}
              {n.badge ? <span className={clsx('ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold', isActive(n.href) ? 'bg-white text-ink' : 'bg-violet text-white')}>{n.badge}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="border-t hairline p-3">
        {footer}
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-neutral-600 hover:bg-neutral-100 hover:text-ink"><LogOut size={18} />Déconnexion</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-50 lg:grid lg:grid-cols-[272px_1fr] print:block print:bg-white">
      <aside className="sticky top-0 hidden h-screen border-r hairline bg-white lg:block print:!hidden">{side}</aside>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', stiffness: 380, damping: 40 }} className="absolute left-0 top-0 h-full w-[280px] bg-white shadow-lift">{side}</motion.aside>
          </div>
        )}
      </AnimatePresence>
      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b hairline bg-white/90 px-4 backdrop-blur lg:hidden print:hidden">
          <button onClick={() => setOpen(true)} className="btn-ghost h-10 w-10 p-0" aria-label="Menu"><Menu size={20} /></button>
          <Link href="/"><Logo /></Link><span className="w-10" />
        </div>
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}

export function PageTitle({ title, intro, action }: { title: string; intro?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-3xl font-semibold tracking-tight">{title}</h1>{intro && <p className="mt-1.5 text-neutral-600">{intro}</p>}</div>{action}
    </div>
  );
}
