import { CheckCircle2, CircleSlash } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { AdminForm } from '@/components/admin/Forms';
import { StatCard } from '@/components/admin/Charts';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { formatDateTime } from '@/lib/format';
import { sendTestEmail } from '../actions';

export const metadata = { title: 'E-mails' };

const TEMPLATES: [string, string, string][] = [
  ['order_paid', 'Commande confirmée', 'Récapitulatif, codes d’accès uniques, lien vers la bibliothèque.'],
  ['payment_failed', 'Paiement non abouti', 'Lien pour réessayer le paiement de la commande.'],
  ['admin_order', 'Nouvelle commande (admin)', 'Notification interne à chaque paiement confirmé.'],
  ['welcome', 'Bienvenue', 'Envoyé à la création de compte.'],
  ['ticket_reply', 'Réponse du support', 'Contenu de la réponse + lien vers le ticket.'],
  ['service_ack', 'Demande de prestation reçue', 'Accusé de réception, délai de rappel.'],
  ['manual_codes', 'Codes d’accès manuels', 'Codes générés depuis l’administration.'],
  ['refund', 'Remboursement', 'Confirmation de remboursement et désactivation des accès.'],
];

export default async function EmailsAdmin() {
  const { rows } = await store().list('email_logs', { order: { column: 'created_at', ascending: false }, limit: 300 });
  const configured = Boolean(process.env.RESEND_API_KEY);
  return (
    <>
      <AdminTitle title="E-mails" intro="E-mails automatiques transactionnels et journal d’envoi." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5"><p className="text-sm text-neutral-500">Fournisseur</p><p className="mt-2 flex items-center gap-2 text-lg font-semibold">{configured ? <><CheckCircle2 size={19} className="text-violet" />Resend</> : <><CircleSlash size={19} />Simulation</>}</p><p className="mt-1 text-xs text-neutral-500">{configured ? process.env.EMAIL_FROM : 'Définissez RESEND_API_KEY pour envoyer réellement.'}</p></div>
        <StatCard label="Envoyés" value={String(rows.filter((r) => r.status === 'sent').length)} />
        <StatCard label="Simulés" value={String(rows.filter((r) => r.status === 'simulated').length)} />
        <StatCard label="Échecs" value={String(rows.filter((r) => r.status === 'failed').length)} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <DataTable headers={['Destinataire', 'Objet', 'Modèle', 'Date', 'Statut']} pageSize={15} placeholder="Destinataire, objet…"
          filters={[{ value: 'sent', label: 'Envoyés' }, { value: 'simulated', label: 'Simulés' }, { value: 'failed', label: 'Échecs' }]}
          rows={rows.map((r) => ({ id: r.id, filter: r.status, search: `${r.to_email} ${r.subject} ${r.template}`,
            cells: [r.to_email, <span key="s" className="max-w-[280px] truncate">{r.subject}{r.error && <span className="block text-xs text-neutral-500">{r.error}</span>}</span>, <span key="t" className="font-mono text-xs">{r.template}</span>, <span key="d" className="text-neutral-500">{formatDateTime(r.created_at)}</span>, <StatusBadge key="st" status={r.status} />] }))} />
        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold">Envoyer un e-mail de test</h2>
            <AdminForm action={sendTestEmail} submit="Envoyer le test" className="mt-4 space-y-3" submitClass="btn-primary w-full">
              <input name="to" type="email" className="input" placeholder="vous@exemple.com" required aria-label="Destinataire" />
            </AdminForm>
          </section>
          <section className="card p-5">
            <h2 className="font-semibold">Modèles automatiques</h2>
            <ul className="mt-3 space-y-3 text-sm">{TEMPLATES.map(([k, t, d]) => <li key={k}><p className="font-medium">{t} <span className="font-mono text-xs text-neutral-400">{k}</span></p><p className="text-neutral-500">{d}</p></li>)}</ul>
          </section>
        </aside>
      </div>
    </>
  );
}
