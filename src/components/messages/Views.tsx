import Link from 'next/link';
import { ArrowLeft, MessagesSquare, Package } from 'lucide-react';
import { ShopAvatar } from '@/components/engage/ShopAvatar';
import { AutoRefresh, MessageComposer, ScrollToEnd } from './Chat';
import { replyAction } from '@/app/messages-actions';
import { formatDateTime, relativeTime } from '@/lib/format';
import type { Conversation, ConversationMessage, Product, Seller } from '@/lib/types';

type Item = Conversation & { unread: number; otherName: string; seller: Seller | null };

export function ConversationList({ items, base, empty }: { items: Item[]; base: string; empty: React.ReactNode }) {
  if (!items.length) return <div className="card grid place-items-center gap-3 p-12 text-center text-neutral-500"><MessagesSquare size={28} className="text-violet" />{empty}</div>;
  return (
    <ul className="card divide-y divide-neutral-100 overflow-hidden">
      {items.map((c) => (
        <li key={c.id}>
          <Link href={`${base}/${c.id}`} className={`flex items-center gap-4 p-4 transition hover:bg-violet-50/60 md:p-5 ${c.unread ? 'bg-violet-50/50' : ''}`}>
            {base.startsWith('/compte') && c.seller ? <ShopAvatar seller={c.seller} size={44} />
              : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet font-semibold text-white">{c.otherName.slice(0, 1).toUpperCase()}</span>}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className={`truncate ${c.unread ? 'font-semibold' : 'font-medium'}`}>{c.otherName}</p>
                <span className="shrink-0 text-xs text-neutral-500">{relativeTime(c.last_message_at)}</span>
              </div>
              <p className="truncate text-xs text-violet">{c.subject}</p>
              <p className={`truncate text-sm ${c.unread ? 'text-ink' : 'text-neutral-500'}`}>{c.last_sender === (base.startsWith('/compte') ? 'customer' : 'seller') ? 'Vous : ' : ''}{c.last_message}</p>
            </div>
            {c.unread > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-violet px-1.5 text-xs font-semibold text-white">{c.unread}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ThreadView({ conv, side, messages, otherName, product, backHref, header }: {
  conv: Conversation; side: 'customer' | 'seller'; messages: ConversationMessage[]; otherName: string; product: Product | null; backHref: string; header?: React.ReactNode;
}) {
  return (
    <div className="card flex min-h-[70vh] flex-col overflow-hidden">
      <AutoRefresh />
      <div className="flex items-center gap-3 border-b hairline px-4 py-3 md:px-6">
        <Link href={backHref} className="btn-ghost h-9 w-9 shrink-0 p-0" aria-label="Retour"><ArrowLeft size={18} /></Link>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{otherName}</p>
          {product ? <Link href={`/produit/${product.slug}`} target="_blank" className="flex items-center gap-1 truncate text-xs text-violet hover:underline"><Package size={12} />{product.title}</Link>
            : <p className="truncate text-xs text-neutral-500">{conv.subject}</p>}
        </div>
        {header}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-neutral-50/60 px-4 py-6 md:px-6" style={{ maxHeight: '60vh' }}>
        {messages.map((m) => {
          const mine = m.sender === side;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed md:max-w-[70%] ${mine ? 'rounded-br-md bg-violet text-white' : 'rounded-bl-md border border-neutral-200 bg-white text-ink'}`}>
                <p className="whitespace-pre-line break-words">{m.body}</p>
                <p className={`mt-1 text-[11px] ${mine ? 'text-white/70' : 'text-neutral-400'}`}>{formatDateTime(m.created_at)}</p>
              </div>
            </div>
          );
        })}
        <ScrollToEnd dep={messages.length} />
      </div>
      <div className="border-t hairline p-4 md:p-5">
        <MessageComposer action={replyAction.bind(null, conv.id)} placeholder={side === 'seller' ? `Répondre à ${otherName}…` : `Écrire à ${otherName}…`} label="Envoyer" rows={2} />
        <p className="mt-2 text-xs text-neutral-400">Ne partagez jamais de mot de passe ni de code d’accès. Les paiements se font uniquement sur OPALIS.</p>
      </div>
    </div>
  );
}
