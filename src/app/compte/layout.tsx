import Link from 'next/link';
import { Shield, Store } from 'lucide-react';
import { SidebarShell, type NavItem } from '@/components/account/Shell';
import { isAdmin, requireUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { unreadCount } from '@/lib/messages';

export const dynamic = 'force-dynamic';

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser('/compte');
  const [{ count: unread }, { count: openTickets }, seller, unreadMessages] = await Promise.all([
    store().list('notifications', { eq: { user_id: user.id, read: false }, limit: 1 }),
    store().list('tickets', { eq: { user_id: user.id, status: 'answered' }, limit: 1 }),
    store().findOne('sellers', { user_id: user.id }),
    unreadCount('customer', user.id).catch(() => 0),
  ]);
  const nav: NavItem[] = [
    { href: '/compte', label: 'Tableau de bord', icon: 'Home' },
    { href: '/compte/profil', label: 'Profil', icon: 'User' },
    { href: '/compte/bibliotheque', label: 'Bibliothèque', icon: 'BookOpen' },
    { href: '/compte/formations', label: 'Formations', icon: 'GraduationCap' },
    { href: '/compte/commandes', label: 'Commandes', icon: 'Package' },
    { href: '/compte/factures', label: 'Factures', icon: 'FileText' },
    { href: '/compte/ambassadeur', label: 'Ambassadeur', icon: 'Wallet' },
    { href: '/compte/reseaux', label: 'Réseaux sociaux', icon: 'Megaphone' },
    { href: '/compte/messages', label: 'Messages', icon: 'MessageCircle', badge: unreadMessages },
    { href: '/compte/notifications', label: 'Notifications', icon: 'Bell', badge: unread },
    { href: '/compte/support', label: 'Support', icon: 'LifeBuoy', badge: openTickets },
    { href: '/compte/parametres', label: 'Paramètres', icon: 'Settings' },
  ];
  return (
    <SidebarShell nav={nav} user={{ name: user.name, email: user.email, role: user.role }}
      footer={<>
        <Link href="/deblocage" className="mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-violet hover:bg-violet-50">Débloquer un code</Link>
        {seller?.status === 'approved' ? <Link href="/vendeur" className="mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] font-medium text-violet-deep hover:bg-violet-50"><Store size={18} />Espace vendeur</Link>
          : <Link href="/devenir-vendeur" className="mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-neutral-600 hover:bg-neutral-100"><Store size={18} />{seller ? 'Ma demande vendeur' : 'Devenir vendeur'}</Link>}
        {isAdmin(user) && <Link href="/admin" className="mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-neutral-600 hover:bg-neutral-100"><Shield size={18} />Administration</Link>}
      </>}>
      {children}
    </SidebarShell>
  );
}
