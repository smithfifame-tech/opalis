import { notFound } from 'next/navigation';
import { ThreadView } from '@/components/messages/Views';
import { openConversation } from '@/lib/messages';
import { requireSeller } from '@/lib/marketplace';

export const metadata = { title: 'Conversation' };
export const dynamic = 'force-dynamic';

export default async function SellerThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireSeller();
  const t = await openConversation(id, user.id);
  if (!t || t.side !== 'seller') notFound();
  return (
    <div className="p-4 md:p-8">
      <ThreadView conv={t.conv} side="seller" messages={t.messages} otherName={t.customerName} product={t.product} backHref="/vendeur/messages" />
    </div>
  );
}
