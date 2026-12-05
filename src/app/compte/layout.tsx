import Link from 'next/link';
import { Shield } from 'lucide-react';
import { SidebarShell, type NavItem } from '@/components/account/Shell';
import { isAdmin, requireUser } from '@/lib/auth';
import { store } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser('/compte');
  const [{ count: unread }, { count: openTickets }] = await Promise.all([
    store().list('notifications', { eq: { user_id: user.id, read: false }, limit: 1 }),
    store().list('tickets', { eq: { user_id: user.id, status: 'answered' }, limit: 1 }),
  ]);
  const nav: NavItem[] = [
    { href: '/compte', label: 'Tableau de bord', icon: 'Home' },
    { href: '/compte/profil', label: 'Profil', icon: 'User' },
    { href: '/compte/bibliotheque', label: 'Bibliothèque', icon: 'BookOpen' },
    { href: '/compte/formations', label: 'Formations', icon: 'GraduationCap' },
    { href: '/compte/commandes', label: 'Commandes', icon: 'Package' },
    { href: '/compte/factures', label: 'Factures', icon: 'FileText' },
    { href: '/compte/notifications', label: 'Notifications', icon: 'Bell', badge: unread },
    { href: '/compte/support', label: 'Support', icon: 'LifeBuoy', badge: openTickets },
    { href: '/compte/parametres', label: 'Paramètres', icon: 'Settings' },
  ];
  return (
    <SidebarShell nav={nav} user={{ name: user.name, email: user.email, role: user.role }}
      footer={<>
        <Link href="/deblocage" className="mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-violet hover:bg-violet-50">Débloquer un code</Link>
        {isAdmin(user) && <Link href="/admin" className="mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-neutral-600 hover:bg-neutral-100"><Shield size={18} />Administration</Link>}
      </>}>
      {children}
    </SidebarShell>
  );
}
