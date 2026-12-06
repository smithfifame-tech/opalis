import { Banknote, Clock, Smartphone } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { StatCard } from '@/components/admin/Charts';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { requireSeller, sellerWallet, marketplaceConfig } from '@/lib/marketplace';
import { FALLBACK_NETWORKS } from '@/lib/payments';
import { store } from '@/lib/store';
import { formatDateTime, formatPrice } from '@/lib/format';
import { requestWithdrawalAction } from '../actions';

export const metadata = { title: 'Portefeuille' };

const KIND: Record<string, string> = { sale: 'Vente', refund: 'Remboursement', withdrawal: 'Retrait', withdrawal_reversal: 'Retrait annulé', adjustment: 'Ajustement' };
const WSTATUS: Record<string, [string, string]> = { requested: ['En attente', 'badge-outline'], processing: ['Envoi en cours', 'badge-violet'], paid: ['Envoyé', 'badge-solid'], rejected: ['Refusé', 'badge-ink'], failed: ['Échoué', 'badge-ink'] };

export default async function Wallet() {
  const { seller } = await requireSeller();
  const [w, cfg, { rows: withdrawals }] = await Promise.all([sellerWallet(seller.id), marketplaceConfig(), store().list('withdrawals', { eq: { seller_id: seller.id }, order: { column: 'created_at', ascending: false } })]);
  const open = withdrawals.find((x) => x.status === 'requested' || x.status === 'processing');
  const net = FALLBACK_NETWORKS.find((n) => n.code === seller.network)?.name ?? seller.network;
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Portefeuille" intro={`Vos gains, vos retraits et leur historique. Les gains sont retirables ${cfg.holdDays ? `${cfg.holdDays} jour(s) après chaque vente` : 'immédiatement'}.`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Disponible au retrait" value={formatPrice(w.available)} />
        <StatCard label="En cours de libération" value={formatPrice(w.pending)} hint={w.nextRelease ? `Prochaine : ${formatDateTime(w.nextRelease)}` : undefined} />
        <StatCard label="Gains totaux" value={formatPrice(w.earned)} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr] [&>*]:min-w-0">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-semibold"><Banknote size={18} className="text-violet" />Retirer mes gains</h2>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-neutral-600"><Smartphone size={14} />Vers {seller.phone} · {net} <a href="/vendeur/boutique" className="link ml-1">modifier</a></p>
          {open ? (
            <p className="mt-5 rounded-md bg-violet-50 p-4 text-sm text-violet-deep"><Clock size={15} className="mr-1.5 inline" />Demande de {formatPrice(open.amount)} en cours. Vous serez notifié dès l’envoi.</p>
          ) : w.available < cfg.minWithdrawal ? (
            <p className="mt-5 rounded-md bg-neutral-50 p-4 text-sm text-neutral-600">Le retrait est possible à partir de {formatPrice(cfg.minWithdrawal)} disponibles.</p>
          ) : (
            <ActionForm action={requestWithdrawalAction} className="mt-5 space-y-4" resetOnSuccess>
              <div><label htmlFor="amount" className="field-label">Montant (FCFA)</label>
                <input id="amount" name="amount" type="number" min={cfg.minWithdrawal} max={Math.floor(w.available)} defaultValue={Math.floor(w.available)} required className="input tabular" />
                <p className="field-hint">Entre {formatPrice(cfg.minWithdrawal)} et {formatPrice(Math.floor(w.available))}. Les frais de l’opérateur peuvent s’appliquer.</p></div>
              <Submit className="btn-violet w-full" pendingLabel="Envoi…">Demander le retrait</Submit>
            </ActionForm>
          )}
          <h3 className="mt-8 text-sm font-semibold">Mes retraits</h3>
          <ul className="mt-3 divide-y divide-neutral-100 text-sm">
            {withdrawals.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 py-3">
                <div><p className="font-medium tabular">{formatPrice(x.amount)}</p><p className="text-xs text-neutral-500">{formatDateTime(x.created_at)}{x.note && x.status !== 'paid' ? ` · ${x.note}` : ''}</p></div>
                <span className={WSTATUS[x.status][1]}>{WSTATUS[x.status][0]}</span>
              </li>
            ))}
            {!withdrawals.length && <li className="py-3 text-neutral-500">Aucun retrait pour l’instant.</li>}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="font-semibold">Historique des mouvements</h2>
          <ul className="mt-4 divide-y divide-neutral-100 text-sm">
            {w.entries.slice(0, 60).map((e) => {
              const pending = e.amount > 0 && new Date(e.available_at).getTime() > Date.now();
              return (
                <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0"><p className="font-medium">{KIND[e.kind]}{pending && <span className="ml-2 text-xs font-normal text-neutral-500">disponible le {formatDateTime(e.available_at)}</span>}</p><p className="truncate text-xs text-neutral-500">{e.note} · {formatDateTime(e.created_at)}</p></div>
                  <span className={`shrink-0 font-semibold tabular ${e.amount >= 0 ? 'text-violet-deep' : 'text-ink'}`}>{e.amount >= 0 ? '+' : '−'}{formatPrice(Math.abs(e.amount))}</span>
                </li>
              );
            })}
            {!w.entries.length && <li className="py-3 text-neutral-500">Aucun mouvement pour l’instant.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
