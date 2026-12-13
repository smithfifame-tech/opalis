import Link from 'next/link';
import { Ban, KeyRound, Lock, LogOut, RefreshCw, ShieldAlert, ShieldCheck, Unlock, Wrench } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { StatCard } from '@/components/admin/Charts';
import { ActionButton } from '@/components/admin/ActionButton';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { securityScore } from '@/lib/security-audit';
import { REPAIRS, type Repair } from '@/lib/monitor-repairs';
import { LIMITS } from '@/lib/guard';
import { formatDateTime, relativeTime } from '@/lib/format';
import { applyRepairAction } from '../ia/actions';
import { blockIpFormAction, releaseWithdrawalAction, revokeUserAction, securityScanAction, unblockIpAction } from './actions';

export const metadata = { title: 'Sécurité' };
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const EVENT: Record<string, string> = {
  login_ok: 'Connexion réussie', login_fail: 'Mot de passe erroné', login_locked: 'Connexion refusée (compte protégé)', account_locked: 'Compte protégé 15 min',
  admin_login_new_ip: 'Admin : nouvelle adresse', register: 'Création de compte', ip_blocked: 'Adresse IP bloquée', ip_unblocked: 'Adresse IP débloquée',
  blocked_request: 'Requête refusée (IP bloquée)', password_changed: 'Mot de passe changé', sessions_revoked: 'Sessions fermées partout',
  twofa_enabled: 'Double authentification activée', twofa_disabled: 'Double authentification désactivée', twofa_recovery_used: 'Code de secours utilisé',
  withdrawal_held: 'Retrait retenu', withdrawal_released: 'Retrait libéré', admin_role_change: 'Droits administrateur modifiés',
};
const ALERT = new Set(['login_fail', 'login_locked', 'account_locked', 'admin_login_new_ip', 'ip_blocked', 'blocked_request', 'twofa_disabled', 'withdrawal_held', 'admin_role_change', 'twofa_recovery_used']);
const SEV: Record<string, string> = { critical: 'bg-ink text-white', high: 'bg-violet text-white', medium: 'badge-violet', low: 'bg-neutral-100 text-neutral-600', info: 'bg-neutral-100 text-neutral-500' };

export default async function SecurityPage() {
  await requireAdmin();
  const s = store();
  const day = new Date(Date.now() - 86_400_000).toISOString();
  const [sec, { rows: events }, { count: fails24 }, { rows: blocks }, { rows: admins }, { rows: held }, { rows: locked }, { rows: lastRun }] = await Promise.all([
    securityScore(),
    s.list('security_events', { order: { column: 'created_at', ascending: false }, limit: 60 }),
    s.list('security_events', { eq: { kind: 'login_fail' }, gte: { created_at: day }, limit: 1 }),
    s.list('ip_blocks', { order: { column: 'created_at', ascending: false }, limit: 100 }),
    s.list('users', { in: { role: ['admin', 'superadmin'] }, order: { column: 'created_at', ascending: true }, limit: 50 }),
    s.list('withdrawals', { eq: { status: 'requested' }, neq: { held_reason: null }, limit: 50 }),
    s.list('users', { gte: { locked_until: new Date().toISOString() }, limit: 50 }),
    s.list('monitor_runs', { order: { column: 'created_at', ascending: false }, limit: 1 }),
  ]);
  const activeBlocks = blocks.filter((b) => !b.until || new Date(b.until).getTime() > Date.now());
  const with2fa = admins.filter((a) => a.totp_enabled).length;

  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Sécurité" intro="Protection des comptes, des paiements et des retraits. L’assistant contrôle tout automatiquement chaque nuit à minuit et corrige ce qui peut l’être sans risque."
        action={<ActionButton action={securityScanAction} className="btn-violet btn-sm"><RefreshCw size={14} />Lancer le contrôle maintenant</ActionButton>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Score de sécurité" value={`${sec.score}/100`} />
        <StatCard label="Points à traiter" value={String(sec.open.length)} />
        <StatCard label="Échecs de connexion (24 h)" value={String(fails24)} />
        <StatCard label="Adresses IP bloquées" value={String(activeBlocks.length)} />
        <StatCard label="Admins avec double authentification" value={`${with2fa}/${admins.length}`} />
      </div>
      {lastRun[0] && <p className="mt-3 text-sm text-neutral-500">Dernier contrôle : {formatDateTime(lastRun[0].created_at)} ({lastRun[0].trigger === 'cron' ? 'contrôle de minuit' : 'manuel'}) : {lastRun[0].summary}</p>}

      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldAlert size={18} className="text-violet" />Points de sécurité ouverts</h2>
        {sec.open.length === 0
          ? <p className="card mt-3 flex items-center gap-2 p-5 text-sm text-neutral-600"><ShieldCheck size={18} className="text-violet" />Rien à signaler. Le prochain contrôle complet a lieu cette nuit à minuit.</p>
          : (
            <ul className="mt-3 grid gap-3 lg:grid-cols-2">
              {sec.open.map((i) => {
                const r = (i.detail as { repair?: Repair } | null)?.repair;
                const repair = r && r.action in REPAIRS ? r : null;
                return (
                  <li key={i.id} className="card p-5">
                    <div className="flex items-center gap-2 text-xs"><span className={`badge ${SEV[i.severity]}`}>{i.severity}</span><span className="text-neutral-500">{relativeTime(i.last_seen)}</span></div>
                    <p className="mt-2 font-semibold">{i.title}</p>
                    {i.message && <p className="mt-1 text-sm text-neutral-600">{i.message}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {repair && <ActionButton action={applyRepairAction.bind(null, i.id)} confirm={REPAIRS[repair.action].confirm} className="btn-violet btn-sm"><Wrench size={14} />{repair.label}</ActionButton>}
                      {i.path && <Link href={i.path} className="btn-outline btn-sm">Ouvrir</Link>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
      </section>

      {held.length > 0 && (
        <section className="mt-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Lock size={18} className="text-violet" />Retraits retenus par la sécurité</h2>
          <p className="mt-1 text-sm text-neutral-600">L’argent reste dans le portefeuille. Contactez le titulaire avant de libérer.</p>
          <div className="card mt-3 divide-y divide-neutral-100">
            {held.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <span className="font-semibold tabular">{Math.round(w.amount).toLocaleString('fr-FR')} FCFA</span>
                <span className="font-mono">{w.phone}</span><span className="text-neutral-500">{relativeTime(w.created_at)}</span>
                <span className="basis-full text-neutral-600">{w.held_reason}</span>
                <ActionButton action={releaseWithdrawalAction.bind(null, w.id)} confirm="Vous avez vérifié ce retrait avec son titulaire ? Il pourra être payé depuis Retraits." className="btn-outline btn-sm"><Unlock size={14} />Libérer</ActionButton>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="card p-5 md:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><KeyRound size={18} className="text-violet" />Administrateurs</h2>
          <ul className="mt-4 divide-y divide-neutral-100">
            {admins.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
                <span className="font-medium">{a.name}</span><span className="text-neutral-500">{a.email}</span>
                <span className={a.totp_enabled ? 'badge-violet' : 'badge bg-ink text-white'}>{a.totp_enabled ? 'Double authentification' : 'Sans double authentification'}</span>
                <span className="basis-full text-xs text-neutral-500">Dernière connexion : {a.last_login_at ? formatDateTime(a.last_login_at) : 'jamais'}</span>
                <ActionButton action={revokeUserAction.bind(null, a.id)} confirm={`Déconnecter ${a.name} sur tous ses appareils ?`} className="btn-ghost btn-sm"><LogOut size={14} />Déconnecter partout</ActionButton>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-neutral-500">Chaque administrateur active sa double authentification dans <Link href="/compte/parametres" className="text-violet underline">Mon compte → Paramètres</Link>.</p>
          {locked.length > 0 && <p className="mt-3 text-sm">Comptes protégés en ce moment (trop de mots de passe erronés) : {locked.map((u) => u.email).join(', ')}</p>}
        </section>

        <section className="card p-5 md:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Ban size={18} className="text-violet" />Adresses IP bloquées</h2>
          <ActionForm action={blockIpFormAction} resetOnSuccess className="mt-4 grid gap-2 sm:grid-cols-[1fr_90px_auto]">
            <input name="ip" className="input" placeholder="Adresse IP à bloquer" required aria-label="Adresse IP" />
            <select name="days" defaultValue="7" className="input" aria-label="Durée"><option value="1">1 jour</option><option value="7">7 jours</option><option value="30">30 jours</option><option value="0">Toujours</option></select>
            <Submit className="btn-outline">Bloquer</Submit>
            <input name="reason" className="input sm:col-span-3" placeholder="Motif (facultatif)" aria-label="Motif" />
          </ActionForm>
          {activeBlocks.length === 0 ? <p className="mt-4 text-sm text-neutral-500">Aucune adresse bloquée.</p> : (
            <ul className="mt-4 divide-y divide-neutral-100">
              {activeBlocks.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
                  <span className="font-mono font-medium">{b.ip}</span>
                  <span className="text-neutral-500">{b.until ? `jusqu’au ${formatDateTime(b.until)}` : 'définitif'}</span>
                  <ActionButton action={unblockIpAction.bind(null, b.ip)} className="btn-ghost btn-sm ml-auto"><Unlock size={14} />Débloquer</ActionButton>
                  <span className="basis-full text-xs text-neutral-500">{b.reason} · {b.created_by === 'auto' || b.created_by === 'audit' ? 'blocage automatique' : `par ${b.created_by}`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card mt-8 p-5 md:p-6">
        <h2 className="text-lg font-semibold">Protections actives</h2>
        <ul className="mt-3 grid gap-2 text-sm text-neutral-700 md:grid-cols-2">
          <li>Compte protégé {LIMITS.lockMin} min après {LIMITS.emailFails} mots de passe erronés, avec alerte au titulaire.</li>
          <li>Adresse IP bloquée {LIMITS.ipBlockHours} h après {LIMITS.ipFails} échecs de connexion en une heure.</li>
          <li>{LIMITS.registerPerIpDay} créations de compte au plus par jour et par connexion.</li>
          <li>Double authentification par code à 6 chiffres, avec codes de secours.</li>
          <li>Changement de mot de passe : tous les autres appareils sont déconnectés.</li>
          <li>Alerte e-mail à chaque connexion administrateur depuis une nouvelle adresse.</li>
          <li>Retraits suspects retenus automatiquement (jamais payés sans votre accord).</li>
          <li>Mots de passe trop simples refusés à l’inscription.</li>
          <li>Navigation HTTPS imposée, site non intégrable par un autre site, espaces privés non indexés.</li>
          <li>Base de données protégée ligne par ligne, clés de paiement chiffrées.</li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Journal de sécurité</h2>
        <div className="card mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-neutral-500"><tr><th className="p-3">Quand</th><th className="p-3">Événement</th><th className="p-3">Compte</th><th className="p-3">Adresse IP</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {events.map((e) => (
                <tr key={e.id} className={ALERT.has(e.kind) ? 'bg-violet-50/50' : ''}>
                  <td className="whitespace-nowrap p-3 text-neutral-500">{relativeTime(e.created_at)}</td>
                  <td className="p-3 font-medium">{EVENT[e.kind] ?? e.kind}</td>
                  <td className="p-3">{e.email ?? '—'}</td>
                  <td className="p-3 font-mono text-xs">{e.ip ?? '—'}</td>
                </tr>
              ))}
              {!events.length && <tr><td colSpan={4} className="p-5 text-center text-neutral-500">Le journal se remplit au fil des connexions.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
