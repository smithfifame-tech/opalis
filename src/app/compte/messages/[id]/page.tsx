import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { ThreadView } from '@/components/messages/Views';
import { openConversation } from '@/lib/messages';

export const metadata = { title: 'Conversation' };
export const dynamic = 'force-dynamic';

export default async function CustomerThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/compte/messages/${id}`);
  const t = await openConversation(id, user.id);
  if (!t || t.side !== 'customer') notFound();
  return (
    <ThreadView conv={t.conv} side="customer" messages={t.messages} otherName={t.seller.shop_name} product={t.product} backHref="/compte/messages"
      header={<Link href={`/vendeurs/${t.seller.slug}`} target="_blank" className="btn-outline btn-sm hidden sm:inline-flex">Voir la boutique</Link>} />
  );
}
