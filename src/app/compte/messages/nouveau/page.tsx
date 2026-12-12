import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { PageTitle } from '@/components/account/Shell';
import { CertifiedBadge, ShopAvatar } from '@/components/engage/ShopAvatar';
import { MessageComposer } from '@/components/messages/Chat';
import { startConversationAction } from '@/app/messages-actions';
import { getSellerBySlug } from '@/lib/marketplace';
import { store } from '@/lib/store';

export const metadata = { title: 'Contacter le vendeur' };
export const dynamic = 'force-dynamic';

export default async function NewMessagePage({ searchParams }: { searchParams: Promise<{ vendeur?: string; produit?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser('/compte/messages');
  const seller = sp.vendeur ? await getSellerBySlug(sp.vendeur.slice(0, 80)) : null;
  if (!seller || seller.status !== 'approved') notFound();
  if (seller.user_id === user.id) redirect('/vendeur/messages');
  const product = sp.produit ? await store().findOne('products', { slug: sp.produit.slice(0, 160) }) : null;
  const p = product && product.seller_id === seller.id && product.status === 'published' ? product : null;
  // Conversation déjà ouverte sur ce sujet : on y retourne directement
  const existing = await store().findOne('conversations', { seller_id: seller.id, customer_id: user.id, product_id: p?.id ?? null });
  if (existing) redirect(`/compte/messages/${existing.id}`);
  return (
    <>
      <PageTitle title="Contacter le vendeur" intro="Posez votre question : le vendeur reçoit votre message et vous répond ici même." />
      <div className="card max-w-3xl p-6 md:p-8">
        <div className="mb-6 flex items-center gap-4">
          <ShopAvatar seller={seller} size={56} />
          <div className="min-w-0"><p className="text-lg font-semibold">{seller.shop_name}</p><CertifiedBadge className="mt-1" /></div>
        </div>
        {p && <p className="mb-5 rounded-lg bg-violet-50 px-4 py-3 text-sm text-violet-deep">À propos de : <Link href={`/produit/${p.slug}`} className="font-medium underline">{p.title}</Link></p>}
        <MessageComposer action={startConversationAction.bind(null, seller.id, p?.id ?? null)} autoFocus rows={5}
          placeholder={p ? `Bonjour, j’ai une question sur « ${p.title} »…` : 'Bonjour, …'} />
      </div>
    </>
  );
}
