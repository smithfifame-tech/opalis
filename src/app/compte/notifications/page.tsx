import Link from 'next/link';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { PageTitle } from '@/components/account/Shell';
import { relativeTime } from '@/lib/format';
import { deleteNotification, markNotifications } from '../actions';

export const metadata = { title: 'Notifications' };

export default async function NotificationsPage() {
  const user = await requireUser();
  const { rows } = await store().list('notifications', { eq: { user_id: user.id }, order: { column: 'created_at', ascending: false } });
  return (
    <>
      <PageTitle title="Notifications" intro="Paiements, accès, réponses du support et nouveautés."
        action={rows.some((n) => !n.read) ? <form action={markNotifications}><button className="btn-outline btn-sm"><CheckCheck size={15} />Tout marquer comme lu</button></form> : null} />
      <div className="card divide-y divide-neutral-100">
        {rows.map((n) => (
          <div key={n.id} className={`flex items-start gap-4 p-5 ${n.read ? '' : 'bg-violet-50/50'}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${n.read ? 'bg-neutral-100 text-neutral-500' : 'bg-violet text-white'}`}><Bell size={17} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{n.title}</p><p className="text-sm text-neutral-600">{n.body}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-500"><span>{relativeTime(n.created_at)}</span>
                {n.link && <Link href={n.link} className="font-medium text-violet hover:underline">Ouvrir</Link>}
                {!n.read && <form action={markNotifications}><input type="hidden" name="id" value={n.id} /><button className="hover:text-ink">Marquer comme lu</button></form>}
              </div>
            </div>
            <form action={deleteNotification}><input type="hidden" name="id" value={n.id} /><button className="rounded-md p-2 text-neutral-400 hover:bg-neutral-100 hover:text-ink" aria-label="Supprimer"><Trash2 size={16} /></button></form>
          </div>
        ))}
        {!rows.length && <p className="p-12 text-center text-neutral-500">Aucune notification.</p>}
      </div>
    </>
  );
}
