import Link from 'next/link';
import { ExternalLink, User } from 'lucide-react';
import { SidebarShell, type NavItem } from '@/components/account/Shell';
import { requireSeller } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { unreadCount } from '@/lib/messages';
import { shopLogoSrc } from '@/lib/media';

export const dynamic = 'force-dynamic';

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, seller } = await requireSeller();
  const [{ count: drafts }, unreadMessages] = await Promise.all([
    store().list('products', { eq: { seller_id: seller.id, status: 'draft' }, limit: 1 }),
    unreadCount('seller', seller.id).catch(() => 0),
  ]);
  const nav: NavItem[] = [
    { href: '/vendeur', label: 'Tableau de bord', icon: 'Home' },
    { href: '/vendeur/produits', label: 'Mes produits', icon: 'Boxes', badge: drafts },
    { href: '/vendeur/produits/nouveau', label: 'Ajouter un produit', icon: 'PlusCircle' },
    { href: '/vendeur/site', label: 'Mon site', icon: 'Globe' },
    { href: '/vendeur/pro', label: seller.plan === 'pro' && seller.pro_until && new Date(seller.pro_until) > new Date() ? 'Assistant IA (Pro)' : 'Offre Pro (IA)', icon: 'Sparkles' },
    { href: '/vendeur/messages', label: 'Messages clients', icon: 'MessageCircle', badge: unreadMessages },
    { href: '/vendeur/reseaux', label: 'Mes réseaux sociaux', icon: 'Megaphone' },
    { href: '/vendeur/boosts', label: 'Booster mes ventes', icon: 'Rocket' },
    { href: '/vendeur/ventes-flash', label: 'Ventes flash', icon: 'Zap' },
    { href: '/vendeur/ventes', label: 'Ventes', icon: 'BarChart3' },
    { href: '/vendeur/portefeuille', label: 'Portefeuille', icon: 'Wallet' },
    { href: '/vendeur/boutique', label: 'Ma boutique', icon: 'Store' },
  ];
  return (
    <SidebarShell nav={nav} user={{ name: seller.shop_name, email: user.email, role: 'seller', avatar: shopLogoSrc(seller) }}
      footer={<>
        <Link href={`/s/${seller.slug}`} target="_blank" className="mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-violet hover:bg-violet-50"><ExternalLink size={18} />Voir mon site</Link>
        <Link href="/compte" className="mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-neutral-600 hover:bg-neutral-100"><User size={18} />Mon compte client</Link>
      </>}>
      {children}
    </SidebarShell>
  );
}
