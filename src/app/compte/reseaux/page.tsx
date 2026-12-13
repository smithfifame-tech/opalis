import { requireUser } from '@/lib/auth';
import { PageTitle } from '@/components/account/Shell';
import { SocialManager } from '@/components/social/SocialManager';

export const metadata = { title: 'Mes réseaux sociaux' };
export const dynamic = 'force-dynamic';

export default async function AccountSocialPage({ searchParams }: { searchParams: Promise<{ commande?: string }> }) {
  const [user, sp] = await Promise.all([requireUser('/compte/reseaux'), searchParams]);
  return (
    <>
      <PageTitle title="Mes réseaux sociaux" intro="Connectez vos pages Facebook, Instagram, TikTok, YouTube et les autres avec un simple lien, puis boostez-les sur OPALIS." />
      <SocialManager userId={user.id} commande={sp.commande} />
    </>
  );
}
