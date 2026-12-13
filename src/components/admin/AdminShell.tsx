'use client';
import { LogoMark } from '@/components/ui/LogoMark';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3, BookText, Boxes, CreditCard, ExternalLink, FolderTree, Gift, HandCoins, KeyRound, LayoutDashboard, LifeBuoy, LogOut, Mail, Menu,
  Megaphone, Package, PlusSquare, Settings, ShieldAlert, ShieldCheck, ShoppingCart, Users, Video, Briefcase, X, Store, Banknote, Rocket, Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import clsx from 'clsx';

const GROUPS = [
  { title: 'Pilotage', items: [['/admin', 'Tableau de bord', LayoutDashboard], ['/admin/statistiques', 'Statistiques', BarChart3]] },
  { title: 'Catalogue', items: [['/admin/produits', 'Produits', Boxes], ['/admin/produits/nouveau', 'Ajouter un produit', PlusSquare], ['/admin/categories', 'Catégories', FolderTree], ['/admin/ebooks', 'Ebooks', BookText], ['/admin/videos', 'Vidéos', Video], ['/admin/services', 'Services', Briefcase]] },
  { title: 'Ventes', items: [['/admin/commandes', 'Commandes', ShoppingCart], ['/admin/paiements', 'Paiements', CreditCard], ['/admin/clients', 'Clients', Users], ['/admin/codes', 'Codes d’accès', KeyRound]] },
  { title: 'Place de marché', items: [['/admin/vendeurs', 'Vendeurs', Store], ['/admin/retraits', 'Retraits vendeurs', Banknote], ['/admin/boosts', 'Boosts', Rocket]] },
  { title: 'Marketing', items: [['/admin/promotions', 'Promotions', Megaphone], ['/admin/coupons', 'Coupons', Gift], ['/admin/affiliations', 'Affiliations', HandCoins]] },
  { title: 'Relation client', items: [['/admin/support', 'Support', LifeBuoy], ['/admin/emails', 'E-mails', Mail]] },
  { title: 'Système', items: [['/admin/ia', 'Assistant IA', Sparkles], ['/admin/securite', 'Sécurité', ShieldAlert], ['/admin/paiements#configuration', 'Clé API SaaSPay', KeyRound], ['/admin/parametres', 'Paramètres', Settings], ['/admin/administrateurs', 'Administrateurs', ShieldCheck]] },
] as const;

export function AdminShell({ user, badges, demo, children }: { user: { name: string; email: string; role: string }; badges: Record<string, number>; demo: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const active = (href: string) => (href === '/admin' ? pathname === '/admin' : href === '/admin/produits' ? pathname === href || /^\/admin\/produits\/(?!nouveau)/.test(pathname) : pathname.startsWith(href));
  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); router.push('/'); router.refresh(); }

  const nav = (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href="/admin" className="flex items-center gap-2.5">
          <LogoMark variant="white" size={28} />
          <span className="text-sm font-semibold tracking-[0.14em]">OPALIS</span><span className="rounded bg-violet px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">Admin</span>
        </Link>
        <button onClick={() => setOpen(false)} className="rounded p-1.5 text-white/60 hover:text-white lg:hidden" aria-label="Fermer"><X size={18} /></button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Administration">
        {GROUPS.map((g) => (
          <div key={g.title} className="mt-5">
            <p className="px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/35">{g.title}</p>
            <ul className="mt-1.5 space-y-0.5">
              {g.items.map(([href, label, Icon]) => (
                <li key={href}>
                  <Link href={href} className={clsx('relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-all duration-200', active(href) ? 'bg-white/10 text-white' : 'text-white/60 hover:translate-x-1 hover:bg-white/5 hover:text-white')}>
                    {active(href) && <motion.span layoutId="admin-active" className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-violet-400" />}
                    <Icon size={16} />{label}
                    {badges[href] ? <span className="ml-auto rounded-full bg-violet px-1.5 text-[11px] font-semibold tabular">{badges[href]}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-white/60 hover:bg-white/5 hover:text-white"><ExternalLink size={16} />Voir la boutique</Link>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-white/60 hover:bg-white/5 hover:text-white"><LogOut size={16} />Déconnexion</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F6FA] lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-screen lg:block">{nav}</aside>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', stiffness: 380, damping: 40 }} className="absolute left-0 top-0 h-full w-[264px]">{nav}</motion.aside>
          </div>
        )}
      </AnimatePresence>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b hairline bg-white/90 px-4 backdrop-blur md:px-8">
          <button onClick={() => setOpen(true)} className="btn-ghost h-10 w-10 p-0 lg:hidden" aria-label="Menu"><Menu size={20} /></button>
          {demo && <span className="badge-outline hidden sm:inline-flex">Mode démo · données en mémoire</span>}
          <div className="ml-auto flex items-center gap-3">
            <Link href="/admin/commandes?statut=pending_payment" className="btn-ghost btn-sm hidden sm:inline-flex"><Package size={15} />En attente</Link>
            <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-full bg-violet text-sm font-semibold text-white">{user.name[0]}</span>
              <div className="hidden leading-tight md:block"><p className="text-sm font-medium">{user.name}</p><p className="text-xs text-neutral-500">{user.role === 'superadmin' ? 'Super-admin' : 'Admin'}</p></div></div>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-8 md:px-8">{children}</main>
      </div>
    </div>
  );
}

export function AdminTitle({ title, intro, action }: { title: string; intro?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">{title}</h1>{intro && <p className="mt-1 text-neutral-600">{intro}</p>}</div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}
