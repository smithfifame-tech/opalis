import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { PageTitle } from '@/components/account/Shell';
import { ConversationList } from '@/components/messages/Views';
import { listConversations } from '@/lib/messages';

export const metadata = { title: 'Messages' };
export const dynamic = 'force-dynamic';

export default async function CustomerMessagesPage() {
  const user = await requireUser('/compte/messages');
  const items = await listConversations('customer', user.id);
  return (
    <>
      <PageTitle title="Messages" intro="Vos échanges avec les vendeurs : questions avant achat, suivi d’une commande, aide sur un produit." />
      <ConversationList items={items} base="/compte/messages"
        empty={<><p>Aucune conversation pour le moment.</p><p className="text-sm">Sur une fiche produit ou une boutique, cliquez sur « Contacter le vendeur ».</p><Link href="/boutique" className="btn-outline btn-sm mt-2">Parcourir la boutique</Link></>} />
    </>
  );
}
