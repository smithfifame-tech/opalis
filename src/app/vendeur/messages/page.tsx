import { AdminTitle } from '@/components/admin/AdminShell';
import { ConversationList } from '@/components/messages/Views';
import { AutoRefresh } from '@/components/messages/Chat';
import { listConversations } from '@/lib/messages';
import { requireSeller } from '@/lib/marketplace';

export const metadata = { title: 'Messages clients' };
export const dynamic = 'force-dynamic';

export default async function SellerMessagesPage() {
  const { seller } = await requireSeller();
  const items = await listConversations('seller', seller.id);
  const waiting = items.filter((c) => c.last_sender === 'customer').length;
  return (
    <div className="p-4 md:p-8">
      <AutoRefresh seconds={20} />
      <AdminTitle title="Messages clients" intro={waiting ? `${waiting} client${waiting > 1 ? 's attendent' : ' attend'} votre réponse. Répondre vite augmente vos ventes.` : 'Répondez à vos clients directement sur le site.'} />
      <ConversationList items={items} base="/vendeur/messages" empty={<><p>Aucun message pour le moment.</p><p className="text-sm">Les acheteurs peuvent vous écrire depuis vos fiches produits et votre boutique.</p></>} />
    </div>
  );
}
