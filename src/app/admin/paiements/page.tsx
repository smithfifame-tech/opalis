import Link from 'next/link';
import { CheckCircle2, Circle, CircleSlash, ExternalLink, RefreshCw } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { StatCard } from '@/components/admin/Charts';
import { StatusBadge } from '@/components/ui/Basics';
import { store } from '@/lib/store';
import { formatDateTime, formatPrice } from '@/lib/format';
import { checkSaspaySetup, getPaymentMode, isSaspayReady, saspayConfig } from '@/lib/payments';
import { mask } from '@/lib/secrets';
import { CopyField, SaspayForm } from '@/components/admin/SaspayForm';
import { siteUrl } from '@/lib/settings';
import { clearSaspayAction, reverifyTransaction } from '../actions';

export const metadata = { title: 'Paiements' };

export default async function PaymentsAdmin() {
  const [{ rows: txs }, { rows: orders }, { rows: hooks }, mode] = await Promise.all([
    store().list('payment_transactions', { order: { column: 'created_at', ascending: false } }), store().list('orders'),
    store().list('webhook_events', { order: { column: 'created_at', ascending: false }, limit: 8 }), getPaymentMode(),
  ]);
  const ok = txs.filter((t) => t.status === 'succeeded');
  const cfg = await saspayConfig();
  const check = cfg.secretKey ? await checkSaspaySetup(cfg) : null;
  const hookUrl = `${siteUrl()}/api/webhooks/saspay`;
  const events = check?.webhook?.events ?? [];
  const steps: [boolean, string, string][] = [
    [Boolean(check?.keyOk), 'Clé API valide', check?.keyOk ? `${mask(cfg.secretKey)} · ${cfg.env === 'live' ? 'production' : 'test'}` : check?.keyError ?? 'À coller ci-dessous.'],
    [Boolean(check?.webhook?.found && check.webhook.active && check.webhook.envOk), 'Adresse de notification déclarée chez SaaSPay', check?.webhook?.found ? (check.webhook.envOk ? (check.webhook.active ? 'Trouvée et active.' : 'Trouvée mais désactivée.') : 'Déclarée dans l’autre environnement (test / production).') : 'Dans SaaSPay → Webhooks → Nouveau, collez l’adresse ci-dessous.'],
    [events.includes('transaction.success') && events.includes('transaction.failed'), 'Événements abonnés', events.length ? events.join(', ') : 'Cochez transaction.success et transaction.failed.'],
    [Boolean(cfg.webhookSecret), 'Secret de notification enregistré', cfg.webhookSecret ? 'Les notifications sont authentifiées.' : 'Collez le secret affiché par SaaSPay à la création.'],
  ];
  const ready = isSaspayReady(cfg) && steps.every((x) => x[0]);
  return (
    <>
      <AdminTitle title="Paiements" intro="Transactions SaaSPay (Mobile Money). Une commande n’est livrée qu’après relecture de la transaction auprès de l’API." />
      <section id="configuration" className="card mb-6 grid gap-8 p-6 md:p-8 lg:grid-cols-[1fr_1.1fr] [&>*]:min-w-0">
        <div>
          <p className="eyebrow">Configuration SaaSPay</p>
          <h2 className="mt-2 text-2xl font-semibold">{ready ? (cfg.env === 'live' ? 'Paiements réels actifs' : 'SaaSPay test actif') : 'Activer les paiements Mobile Money'}</h2>
          <p className="mt-2 text-sm text-neutral-600">{ready ? 'Vos clients paient sur la page sécurisée SaaSPay ; chaque paiement est relu auprès de l’API avant de livrer la commande.' : 'Tant que ces étapes ne sont pas terminées, le site reste en mode test (paiement simulé).'}</p>
          <ol className="mt-6 space-y-4">
            {steps.map(([done, t, d], i) => (
              <li key={i} className="flex gap-3">
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${done ? 'bg-violet text-white' : 'border border-neutral-300 text-neutral-400'}`}>{done ? <CheckCircle2 size={14} /> : <Circle size={10} />}</span>
                <div><p className="text-sm font-semibold">{t}</p><p className="text-xs text-neutral-500">{d}</p></div>
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-lg bg-violet-50 p-4 text-sm text-violet-deep">
            <p className="font-semibold">Dès que la clé est valide, tout fonctionne automatiquement :</p>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {['Achats des clients (site principal et sites des vendeurs)', 'Boosts « À la une » des vendeurs', 'Abonnements à l’offre Pro', 'Retraits des vendeurs vers Mobile Money'].map((x) => <li key={x} className="flex gap-2"><CheckCircle2 size={15} className="mt-0.5 shrink-0" />{x}</li>)}
            </ul>
          </div>
          <div className="mt-6">
            <p className="label">Adresse de notification à déclarer</p>
            <CopyField value={hookUrl} />
            <a href="https://app.saspay.me" target="_blank" rel="noreferrer" className="link mt-3 inline-flex items-center gap-1 text-sm">Ouvrir le tableau de bord SaaSPay <ExternalLink size={13} /></a>
          </div>
        </div>
        <div className="rounded-xl border hairline p-5 md:p-6">
          {cfg.source === 'env'
            ? <p className="text-sm text-neutral-600">Les clés sont définies dans les variables d’environnement Vercel (SASPAY_SECRET_KEY, SASPAY_WEBHOOK_SECRET). Modifiez-les là-bas.</p>
            : <SaspayForm environment={cfg.env} keyMask={mask(cfg.secretKey)} hasWebhookSecret={Boolean(cfg.webhookSecret)} />}
          {cfg.source === 'admin' && <div className="mt-5 border-t hairline pt-4"><ActionButton action={clearSaspayAction} confirm="Effacer les clés SaaSPay ? Le site repassera en mode test.">Effacer les clés</ActionButton></div>}
        </div>
      </section>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <p className="text-sm text-neutral-500">Passerelle</p>
          <p className="mt-2 flex items-center gap-2 text-lg font-semibold">{mode === 'saspay' ? <><CheckCircle2 className="text-violet" size={20} />SaaSPay {cfg.env === 'live' ? 'production' : 'sandbox'}</> : mode === 'test' ? <><CircleSlash size={20} />Mode test</> : <><CircleSlash size={20} />Fermée</>}</p>
          <a href="#configuration" className="mt-1 inline-block text-xs text-violet">Configuration</a>
        </div>
        <StatCard label="Transactions réussies" value={String(ok.length)} hint={`sur ${txs.length}`} />
        <StatCard label="Montant encaissé" value={formatPrice(ok.reduce((s, t) => s + t.amount, 0))} />
        <StatCard label="Échecs / annulations" value={String(txs.filter((t) => t.status === 'failed' || t.status === 'cancelled').length)} />
      </div>
      <DataTable headers={['Référence', 'Commande', 'Fournisseur', 'Montant', 'Date', 'Statut']} pageSize={15} placeholder="Référence, commande…"
        filters={[{ value: 'succeeded', label: 'Réussies' }, { value: 'pending', label: 'En attente' }, { value: 'failed', label: 'Échouées' }, { value: 'cancelled', label: 'Annulées' }]}
        rows={txs.map((t) => {
          const o = orders.find((x) => x.id === t.order_id);
          return {
            id: t.id, filter: t.status, search: `${t.public_id} ${o?.number} ${o?.email} ${t.provider_tx_id}`,
            cells: [
              <div key="r"><p className="font-mono text-xs">{t.public_id}</p>{t.failure_reason && <p className="max-w-[260px] truncate text-xs text-neutral-500">{t.failure_reason}</p>}</div>,
              o ? <Link key="o" href={`/admin/commandes?q=${o.number}`} className="hover:text-violet">{o.number}</Link> : '—',
              <span key="p" className="uppercase text-neutral-600">{t.provider === 'saspay' ? 'SaaSPay' : t.provider_tx_id?.startsWith('manual') ? 'Manuel' : 'Test'}</span>,
              <span key="a" className="tabular">{formatPrice(t.amount)}</span>, <span key="d" className="text-neutral-500">{formatDateTime(t.created_at)}</span>, <StatusBadge key="s" status={t.status} />,
            ],
            actions: t.provider === 'saspay' && ['created', 'pending'].includes(t.status) ? <ActionButton action={reverifyTransaction.bind(null, t.public_id)}><RefreshCw size={14} />Vérifier</ActionButton> : undefined,
          };
        })} />
      <section className="card mt-6 p-6">
        <h2 className="font-semibold">Derniers événements reçus</h2>
        <ul className="mt-2 space-y-1 text-xs">{hooks.map((h) => <li key={h.id} className="flex flex-wrap justify-between gap-2 rounded bg-neutral-50 p-2"><span className="font-mono">{h.event_id}</span><span>{formatDateTime(h.created_at)}</span><span>{h.processed_at ? 'traité' : 'ignoré / en attente'}</span></li>)}{!hooks.length && <li className="text-neutral-500">Aucun événement reçu pour l’instant.</li>}</ul>
      </section>
    </>
  );
}
