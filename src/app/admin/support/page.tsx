import Link from 'next/link';
import clsx from 'clsx';
import { Check } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { AdminForm } from '@/components/admin/Forms';
import { ActionButton } from '@/components/admin/ActionButton';
import { StatusBadge } from '@/components/ui/Basics';
import { Tabs } from '@/components/ui/Interactive';
import { store } from '@/lib/store';
import { formatDateTime, relativeTime } from '@/lib/format';
import { markContactRead, replyTicket, setTicketStatus } from '../actions';

export const metadata = { title: 'Support' };

export default async function SupportAdmin({ searchParams }: { searchParams: Promise<{ ticket?: string }> }) {
  const sp = await searchParams;
  const [{ rows: tickets }, { rows: contacts }] = await Promise.all([
    store().list('tickets', { order: { column: 'updated_at', ascending: false } }), store().list('contact_messages', { order: { column: 'created_at', ascending: false } }),
  ]);
  const current = tickets.find((t) => t.id === sp.ticket) ?? tickets.find((t) => t.status === 'open') ?? tickets[0];
  const messages = current ? (await store().list('ticket_messages', { eq: { ticket_id: current.id }, order: { column: 'created_at' } })).rows : [];
  return (
    <>
      <AdminTitle title="Support" intro="Tickets clients et messages du formulaire de contact." />
      <Tabs tabs={[
        { label: 'Tickets', count: tickets.filter((t) => t.status === 'open').length, content: (
          <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
            <ul className="card max-h-[70vh] divide-y divide-neutral-100 overflow-y-auto self-start">
              {tickets.map((t) => (
                <li key={t.id}><Link href={`/admin/support?ticket=${t.id}`} className={clsx('block p-4 hover:bg-neutral-50', current?.id === t.id && 'bg-violet-50')}>
                  <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-medium">{t.subject}</p><StatusBadge status={t.status} /></div>
                  <p className="mt-1 flex justify-between text-xs text-neutral-500"><span className="truncate">{t.email}</span><span>{relativeTime(t.updated_at)}</span></p>
                  {t.priority === 'high' && <span className="badge-ink mt-2">Urgent</span>}
                </Link></li>
              ))}
              {!tickets.length && <li className="p-8 text-center text-sm text-neutral-500">Aucun ticket.</li>}
            </ul>
            {current ? (
              <section className="card flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline p-5">
                  <div><h2 className="font-semibold">{current.subject}</h2><p className="text-xs text-neutral-500">{current.email} · ouvert le {formatDateTime(current.created_at)}</p></div>
                  <div className="flex gap-2">{current.status !== 'closed' ? <ActionButton action={setTicketStatus.bind(null, current.id, 'closed')}>Clore</ActionButton> : <ActionButton action={setTicketStatus.bind(null, current.id, 'open')}>Rouvrir</ActionButton>}</div>
                </div>
                <ol className="flex-1 space-y-4 p-5">
                  {messages.map((m) => (
                    <li key={m.id} className={clsx('max-w-[85%] rounded-lg p-4 text-sm', m.author === 'admin' ? 'ml-auto bg-violet-deep text-white' : 'bg-neutral-100')}>
                      <p className={clsx('mb-1 text-xs', m.author === 'admin' ? 'text-violet-200' : 'text-neutral-500')}>{m.author === 'admin' ? 'Équipe' : 'Client'} · {formatDateTime(m.created_at)}</p><p className="whitespace-pre-line">{m.body}</p>
                    </li>
                  ))}
                </ol>
                <div className="border-t hairline p-5">
                  <AdminForm action={replyTicket.bind(null, current.id)} submit="Envoyer la réponse" reset className="space-y-3" submitClass="btn-primary">
                    <textarea name="body" rows={4} className="input" placeholder="Votre réponse (envoyée par e-mail et visible dans l’espace client)…" required aria-label="Réponse" />
                  </AdminForm>
                </div>
              </section>
            ) : <div className="card grid place-items-center p-12 text-neutral-500">Aucun ticket sélectionné.</div>}
          </div>) },
        { label: 'Messages de contact', count: contacts.filter((c) => !c.read).length, content: (
          <ul className="space-y-3">
            {contacts.map((c) => (
              <li key={c.id} className={clsx('card p-5', !c.read && 'border-violet-200 bg-violet-50/40')}>
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{c.subject}</p><span className="text-xs text-neutral-500">{formatDateTime(c.created_at)}</span></div>
                <p className="mt-1 text-sm text-neutral-600">{c.name} · <a href={`mailto:${c.email}`} className="text-violet">{c.email}</a></p>
                <p className="mt-3 whitespace-pre-line text-sm">{c.message}</p>
                <div className="mt-4 flex gap-2"><a href={`mailto:${c.email}?subject=${encodeURIComponent('Re : ' + c.subject)}`} className="btn-primary btn-sm">Répondre</a>{!c.read && <ActionButton action={markContactRead.bind(null, c.id)}><Check size={14} />Marquer comme lu</ActionButton>}</div>
              </li>
            ))}
            {!contacts.length && <li className="card p-10 text-center text-neutral-500">Aucun message.</li>}
          </ul>) },
      ]} />
    </>
  );
}
