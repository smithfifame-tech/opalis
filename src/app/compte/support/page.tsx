import { requireUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { PageTitle } from '@/components/account/Shell';
import { StatusBadge } from '@/components/ui/Basics';
import { formatDateTime, relativeTime } from '@/lib/format';
import { NewTicket, ReplyTicket } from './SupportClient';
import { closeTicket } from '../actions';

export const metadata = { title: 'Support' };

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ ticket?: string }> }) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const { rows: tickets } = await store().list('tickets', { eq: { user_id: user.id }, order: { column: 'updated_at', ascending: false } });
  const current = tickets.find((t) => t.id === sp.ticket) ?? tickets[0];
  const messages = current ? (await store().list('ticket_messages', { eq: { ticket_id: current.id }, order: { column: 'created_at' } })).rows : [];
  return (
    <>
      <PageTitle title="Support" intro="Une question, un problème d’accès ou de paiement ? Nous répondons sous 24 h ouvrées." action={<NewTicket />} />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <ul className="card divide-y divide-neutral-100 self-start">
          {tickets.map((t) => (
            <li key={t.id}><a href={`/compte/support?ticket=${t.id}`} className={`block p-4 hover:bg-neutral-50 ${current?.id === t.id ? 'bg-violet-50' : ''}`}>
              <div className="flex items-center justify-between gap-2"><p className="truncate font-medium">{t.subject}</p><StatusBadge status={t.status} /></div>
              <p className="mt-1 text-xs text-neutral-500">Mis à jour {relativeTime(t.updated_at)}</p></a></li>
          ))}
          {!tickets.length && <li className="p-8 text-center text-sm text-neutral-500">Aucun ticket. Ouvrez une demande si besoin.</li>}
        </ul>
        {current ? (
          <section className="card flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline p-5">
              <div><h2 className="font-semibold">{current.subject}</h2><p className="text-xs text-neutral-500">Ouvert le {formatDateTime(current.created_at)}</p></div>
              {current.status !== 'closed' && <form action={closeTicket}><input type="hidden" name="id" value={current.id} /><button className="btn-ghost btn-sm">Clore le ticket</button></form>}
            </div>
            <ol className="flex-1 space-y-4 p-5">
              {messages.map((m) => (
                <li key={m.id} className={`max-w-[85%] rounded-lg p-4 text-sm ${m.author === 'admin' ? 'bg-violet-deep text-white' : 'ml-auto bg-neutral-100'}`}>
                  <p className={`mb-1 text-xs ${m.author === 'admin' ? 'text-violet-200' : 'text-neutral-500'}`}>{m.author === 'admin' ? 'Support OPALIS' : 'Vous'} · {relativeTime(m.created_at)}</p>
                  <p className="whitespace-pre-line">{m.body}</p>
                </li>
              ))}
            </ol>
            {current.status !== 'closed' ? <div className="border-t hairline p-5"><ReplyTicket ticketId={current.id} /></div> : <p className="border-t hairline p-5 text-center text-sm text-neutral-500">Ticket clos.</p>}
          </section>
        ) : <div className="card grid place-items-center p-12 text-neutral-500">Sélectionnez ou créez un ticket.</div>}
      </div>
    </>
  );
}
