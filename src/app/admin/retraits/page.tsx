import { AlertTriangle, CheckCircle2, RefreshCw, Send, X } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { DetailButton } from '@/components/admin/DetailButton';
import { StatCard } from '@/components/admin/Charts';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { store } from '@/lib/store';
import { FALLBACK_NETWORKS, getPaymentMode } from '@/lib/payments';
import { formatDateTime, formatPrice } from '@/lib/format';
import { markWithdrawalPaidAction, payWithdrawalAction, refreshWithdrawalAction, rejectWithdrawalAction } from '../actions';

export const metadata = { title: 'Retraits' };
const S: Record<string, [string, string]> = { requested: ['À payer', 'badge-solid'], processing: ['Envoi en cours', 'badge-violet'], paid: ['Payé', 'badge-violet'], rejected: ['Refusé', 'badge-ink'], failed: ['Échoué', 'badge-ink'] };

export default async function WithdrawalsAdmin() {
  const [{ rows }, { rows: sellers }, mode] = await Promise.all([store().list('withdrawals', { order: { column: 'created_at', ascending: false } }), store().list('sellers'), getPaymentMode()]);
  const userIds = [...new Set(rows.filter((r) => !r.seller_id && r.user_id).map((r) => r.user_id!))];
  const { rows: users } = userIds.length ? await store().list('users', { in: { id: userIds } }) : { rows: [] };
  const todo = rows.filter((r) => r.status === 'requested');
  return (
    <>
      <AdminTitle title="Retraits" intro="Vendeurs et ambassadeurs demandent leurs gains ; vous les envoyez sur leur Mobile Money." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="À payer" value={formatPrice(todo.reduce((t, r) => t + r.amount, 0))} hint={`${todo.length} demande(s)`} />
        <StatCard label="Envoyés" value={formatPrice(rows.filter((r) => r.status === 'paid').reduce((t, r) => t + r.amount, 0))} />
        <StatCard label="En cours" value={String(rows.filter((r) => r.status === 'processing').length)} />
      </div>
      <div className="mb-6 flex gap-3 rounded-lg border border-ink/15 bg-white p-4 text-sm text-neutral-600">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-violet" />
        <p><strong className="text-ink">Deux façons de payer.</strong> « Envoyer via SaaSPay » transfère automatiquement, à condition que votre clé ait le droit PAYOUT et que l’adresse IP du serveur soit autorisée chez SaaSPay. Sinon, envoyez le montant depuis votre tableau de bord SaaSPay (Retraits) puis cliquez sur « Marquer payé » avec la référence.{mode !== 'saspay' && ' SaaSPay n’est pas encore configuré : utilisez le paiement manuel.'}</p>
      </div>
      <DataTable headers={['Vendeur', 'Montant', 'Mobile Money', 'Demandé le', 'Statut']} empty="Aucune demande de retrait."
        filters={[{ value: 'requested', label: 'À payer' }, { value: 'processing', label: 'En cours' }, { value: 'paid', label: 'Payés' }, { value: 'rejected', label: 'Refusés' }]}
        rows={rows.map((r) => {
          const s = r.seller_id ? sellers.find((x) => x.id === r.seller_id) : null;
          const u = !r.seller_id ? users.find((x) => x.id === r.user_id) : null;
          const who = s?.shop_name ?? u?.name ?? '—';
          return {
            id: r.id, filter: r.status, search: `${who} ${r.phone}`,
            cells: [
              <div key="v"><p className="font-medium">{who}</p><p className="text-xs text-neutral-500">{s ? s.legal_name : `Ambassadeur · ${u?.email ?? ''}`}</p></div>,
              <strong key="a" className="tabular">{formatPrice(r.amount)}</strong>,
              <div key="m"><p className="tabular">{r.phone}</p><p className="text-xs text-neutral-500">{FALLBACK_NETWORKS.find((n) => n.code === r.network)?.name ?? r.network}</p></div>,
              <span key="d" className="text-neutral-500">{formatDateTime(r.created_at)}</span>,
              <div key="s"><span className={S[r.status][1]}>{S[r.status][0]}</span>{r.note && r.status !== 'paid' && <p className="mt-1 max-w-[240px] text-xs text-neutral-500">{r.note}</p>}{r.reference && <p className="mt-1 font-mono text-xs text-neutral-500">{r.reference}</p>}</div>,
            ],
            actions: r.status === 'requested' ? <>
              {mode === 'saspay' && <ActionButton action={payWithdrawalAction.bind(null, r.id)} className="btn-violet btn-sm" confirm={`Envoyer ${formatPrice(r.amount)} sur le ${r.phone} via SaaSPay ?`} confirmLabel="Envoyer"><Send size={14} />Envoyer via SaaSPay</ActionButton>}
              <DetailButton title={`Retrait — ${who}`} label={<><CheckCircle2 size={15} />Marquer payé</>} size="md">
                <div className="space-y-6 p-6">
                  <p className="text-sm text-neutral-600">Envoyez <strong className="text-ink">{formatPrice(r.amount)}</strong> au <strong className="text-ink">{r.phone}</strong> depuis votre tableau de bord SaaSPay, puis indiquez la référence.</p>
                  <ActionForm action={markWithdrawalPaidAction.bind(null, r.id)} className="space-y-3">
                    <label htmlFor={`ref-${r.id}`} className="field-label">Référence du transfert</label>
                    <input id={`ref-${r.id}`} name="reference" className="input" placeholder="Identifiant de la transaction" />
                    <Submit className="btn-primary w-full"><CheckCircle2 size={15} />Confirmer le paiement</Submit>
                  </ActionForm>
                  <ActionForm action={rejectWithdrawalAction.bind(null, r.id)} className="space-y-3 border-t hairline pt-5">
                    <label htmlFor={`rej-${r.id}`} className="field-label">Ou refuser (le montant revient au bénéficiaire)</label>
                    <input id={`rej-${r.id}`} name="note" className="input" placeholder="Motif (ex. numéro invalide)" />
                    <Submit className="btn-outline btn-sm"><X size={14} />Refuser le retrait</Submit>
                  </ActionForm>
                </div>
              </DetailButton>
            </> : r.status === 'processing' ? <ActionButton action={refreshWithdrawalAction.bind(null, r.id)}><RefreshCw size={14} />Vérifier</ActionButton> : undefined,
          };
        })} />
    </>
  );
}
