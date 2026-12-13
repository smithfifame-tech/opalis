import { AdminTitle } from '@/components/admin/AdminShell';
import { SocialManager } from '@/components/social/SocialManager';
import { requireSeller } from '@/lib/marketplace';

export const metadata = { title: 'Mes réseaux sociaux' };
export const dynamic = 'force-dynamic';

export default async function SellerSocialPage({ searchParams }: { searchParams: Promise<{ commande?: string }> }) {
  const [{ user }, sp] = await Promise.all([requireSeller(), searchParams]);
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Mes réseaux sociaux" intro="Un lien par réseau : vos pages s’affichent sur votre boutique et votre site, et vous pouvez les booster sur l’accueil d’OPALIS." />
      <SocialManager userId={user.id} commande={sp.commande} />
    </div>
  );
}
