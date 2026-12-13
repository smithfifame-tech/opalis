import Link from 'next/link';
import { AlertTriangle, CheckCircle2, CircleAlert, EyeOff, Lightbulb, RefreshCw, RotateCcw, Settings2, Sparkles, Wand2, Wrench } from 'lucide-react';
import { AssistantChat } from '@/components/admin/AssistantChat';
import { REPAIRS, configStatus, type Repair } from '@/lib/monitor-repairs';
import { AdminTitle } from '@/components/admin/AdminShell';
import { StatCard } from '@/components/admin/Charts';
import { ActionButton } from '@/components/admin/ActionButton';
import { store } from '@/lib/store';
import { aiEnabled, healthScore } from '@/lib/monitor';
import { formatDateTime, relativeTime } from '@/lib/format';
import type { IssueSeverity, SiteIssue } from '@/lib/types';
import { applyRepairAction, clearResolvedAction, reanalyzeAction, repairAllAction, runScanAction, setIssueStatusAction } from './actions';

export const metadata = { title: 'Assistant IA' };
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const SEV: Record<IssueSeverity, [string, string, number]> = {
  critical: ['Critique', 'bg-ink text-white', 0], high: ['Élevée', 'bg-violet text-white', 1], medium: ['Moyenne', 'badge-violet', 2], low: ['Faible', 'bg-neutral-100 text-neutral-600', 3], info: ['Info', 'bg-neutral-100 text-neutral-500', 4],
};
const KIND: Record<string, string> = { js_error: 'Erreur navigateur', server_error: 'Erreur serveur', broken_image: 'Affichage', page_error: 'Page', slow_page: 'Lenteur', data: 'Données', improvement: 'Amélioration', config: 'Réglage', payment: 'Paiement', security: 'Sécurité' };
const SOURCE: Record<string, string> = { client: 'vu chez un visiteur', server: 'vu sur le serveur', scan: 'diagnostic automatique', ai: 'proposé par l’IA' };

function IssueCard({ i, improvement = false }: { i: SiteIssue; improvement?: boolean }) {
  const d = (i.detail ?? {}) as { stack?: string; ua?: string; src?: string; method?: string; route?: string; digest?: string; repair?: Repair };
  const repair = d.repair && d.repair.action in REPAIRS ? d.repair : null;
  return (
    <article className="card p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`badge ${SEV[i.severity][1]}`}>{SEV[i.severity][0]}</span>
        <span className="badge-outline">{KIND[i.kind] ?? i.kind}</span>
        <span className="text-neutral-500">{SOURCE[i.source]} · {i.occurrences > 1 ? `${i.occurrences} fois · ` : ''}{relativeTime(i.last_seen)}</span>
      </div>
      <h3 className="mt-3 font-semibold leading-snug">{i.title}</h3>
      {i.path && <Link href={i.path} target="_blank" className="mt-1 inline-block font-mono text-xs text-violet hover:underline">{i.path}</Link>}
      {i.message && <p className="mt-2 text-sm text-neutral-600">{i.message}</p>}
      {i.resolution && <p className="mt-2 text-xs text-neutral-500">{i.resolution}</p>}
      {(i.ai_diagnosis || i.ai_fix) && (
        <div className="mt-4 space-y-3 rounded-lg bg-violet-50 p-4 text-sm text-violet-deep">
          {i.ai_diagnosis && <p><strong className="flex items-center gap-1.5"><Sparkles size={14} />{improvement ? 'Pourquoi' : 'Diagnostic'}</strong><span className="mt-1 block whitespace-pre-line">{i.ai_diagnosis}</span></p>}
          {i.ai_fix && <p><strong className="flex items-center gap-1.5"><Wrench size={14} />{improvement ? 'Comment faire' : 'Correctif proposé'}</strong><span className="mt-1 block whitespace-pre-line">{i.ai_fix}</span></p>}
        </div>
      )}
      {(d.stack || d.ua || d.src || d.digest) && (
        <details className="mt-3 text-xs text-neutral-500">
          <summary className="cursor-pointer select-none">Détails techniques</summary>
          <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-md bg-neutral-50 p-3 font-mono text-[11px] leading-relaxed text-neutral-700">{[d.method && d.route && `${d.method} ${d.route}`, d.digest && `digest: ${d.digest}`, d.src && `image: ${d.src}`, d.ua && `navigateur: ${d.ua}`, d.stack].filter(Boolean).join('\n')}</pre>
        </details>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {i.status === 'open' ? <>
          {repair && <ActionButton action={applyRepairAction.bind(null, i.id)} className="btn-primary btn-sm" confirm={REPAIRS[repair.action].confirm} title={REPAIRS[repair.action].describe}><Wand2 size={14} />{REPAIRS[repair.action].label}</ActionButton>}
          <ActionButton action={setIssueStatusAction.bind(null, i.id, 'fixed')} className={repair ? 'btn-outline btn-sm' : 'btn-violet btn-sm'}><CheckCircle2 size={14} />{improvement ? 'Fait' : 'Corrigé'}</ActionButton>
          {!improvement && <ActionButton action={reanalyzeAction.bind(null, i.id)} className="btn-outline btn-sm"><Sparkles size={14} />Réanalyser</ActionButton>}
          <ActionButton action={setIssueStatusAction.bind(null, i.id, 'ignored')} className="btn-ghost btn-sm" confirm="Ignorer ce point ? Il ne sera plus signalé, même s’il se reproduit."><EyeOff size={14} />Ignorer</ActionButton>
        </> : <ActionButton action={setIssueStatusAction.bind(null, i.id, 'open')} className="btn-ghost btn-sm"><RotateCcw size={14} />Rouvrir</ActionButton>}
      </div>
    </article>
  );
}

export default async function AiMonitorPage() {
  const s = store();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [{ rows: open }, { rows: autoFixed }, { rows: runs }, score, config] = await Promise.all([
    s.list('site_issues', { eq: { status: 'open' }, order: { column: 'last_seen', ascending: false }, limit: 200 }),
    s.list('site_issues', { in: { status: ['auto_fixed', 'fixed'] }, gte: { updated_at: since }, order: { column: 'updated_at', ascending: false }, limit: 30 }),
    s.list('monitor_runs', { order: { column: 'created_at', ascending: false }, limit: 10 }),
    healthScore(), configStatus(),
  ]);
  const repairable = open.filter((i) => { const r = (i.detail as { repair?: Repair } | null)?.repair; return r && r.action in REPAIRS && !REPAIRS[r.action].confirm; }).length;
  const problems = open.filter((i) => i.kind !== 'improvement').sort((a, b) => SEV[a.severity][2] - SEV[b.severity][2]);
  const ideas = open.filter((i) => i.kind === 'improvement').sort((a, b) => SEV[a.severity][2] - SEV[b.severity][2]);
  const last = runs[0];
  const ai = aiEnabled();

  return (
    <>
      <AdminTitle title="Assistant IA" intro="Il surveille le site en continu, corrige seul ce qui peut l’être sans risque, vous explique le reste et propose des améliorations."
        action={<div className="flex flex-wrap gap-2">
          {repairable > 0 && <ActionButton action={repairAllAction} className="btn-violet btn-sm"><Wand2 size={15} />Tout réparer ({repairable})</ActionButton>}
          <ActionButton action={runScanAction} className="btn-primary btn-sm"><RefreshCw size={15} />Lancer un diagnostic</ActionButton>
        </div>} />

      {!ai && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-deep">
          <AlertTriangle size={17} className="shrink-0" />
          <span className="flex-1">Analyse IA inactive : l’assistant fonctionne avec ses règles intégrées. Ajoutez la variable <span className="font-mono">ANTHROPIC_API_KEY</span> dans Vercel pour des diagnostics détaillés et des améliorations anticipées.</span>
        </div>
      )}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Santé du site" value={`${score}/100`} hint={score >= 90 ? 'Excellent' : score >= 70 ? 'Quelques points à surveiller' : 'Action recommandée'} />
        <StatCard label="Problèmes à traiter" value={String(problems.length)} hint={`${problems.filter((i) => i.severity === 'critical' || i.severity === 'high').length} prioritaires`} />
        <StatCard label="Corrigés (30 jours)" value={String(autoFixed.length)} hint={`${autoFixed.filter((i) => i.status === 'auto_fixed').length} automatiquement`} />
        <StatCard label="Dernier diagnostic" value={last ? relativeTime(last.created_at) : 'Jamais'} hint={last ? `${last.pages_checked} pages · ${(last.duration_ms / 1000).toFixed(0)} s${last.ai_used ? ' · IA' : ''}` : 'Lancez le premier'} />
      </div>

      <AssistantChat aiOn={ai} />

      <section className="card mb-10 p-6">
        <h2 className="mb-4 flex items-center gap-2 font-semibold"><Settings2 size={17} className="text-violet" />Réglages du site</h2>
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {config.map((c) => (
            <li key={c.key} className={`rounded-xl p-4 text-sm ${c.ok ? 'bg-neutral-50' : 'bg-violet-50 ring-1 ring-violet-200'}`}>
              <p className="flex items-center gap-2 font-medium">{c.ok ? <CheckCircle2 size={16} className="text-violet" /> : <CircleAlert size={16} className="text-violet-deep" />}{c.label}</p>
              <p className="mt-1 text-xs text-neutral-600">{c.href && !c.ok ? <Link href={c.href} className="underline">{c.detail}</Link> : c.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><AlertTriangle size={18} className="text-violet" />À traiter</h2>
        {problems.length ? <div className="grid gap-4 xl:grid-cols-2">{problems.map((i) => <IssueCard key={i.id} i={i} />)}</div>
          : <p className="card flex items-center gap-3 p-6 text-sm text-neutral-600"><CheckCircle2 size={18} className="text-violet" />Aucun problème ouvert. Le site fonctionne normalement.</p>}
      </section>

      <section className="mb-10">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Lightbulb size={18} className="text-violet" />Améliorations proposées</h2>
        {ideas.length ? <div className="grid gap-4 xl:grid-cols-2">{ideas.map((i) => <IssueCard key={i.id} i={i} improvement />)}</div>
          : <p className="card p-6 text-sm text-neutral-500">Aucune suggestion pour l’instant. {ai ? 'L’IA en propose au plus une série par jour.' : 'Activez l’analyse IA pour recevoir des propositions anticipées.'}</p>}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b hairline px-6 py-4">
            <h2 className="flex items-center gap-2 font-semibold"><Wrench size={16} className="text-violet" />Corrections récentes</h2>
            {autoFixed.length > 0 && <ActionButton action={clearResolvedAction} className="btn-ghost btn-sm" confirm="Archiver (supprimer) tous les éléments corrigés ?">Archiver</ActionButton>}
          </div>
          {autoFixed.length ? <ul className="divide-y divide-neutral-100">{autoFixed.map((i) => (
            <li key={i.id} className="px-6 py-3.5 text-sm">
              <p className="flex items-center gap-2 font-medium">{i.status === 'auto_fixed' ? <span className="badge bg-violet text-white">Auto</span> : <span className="badge bg-neutral-100 text-neutral-600">Résolu</span>}<span className="truncate">{i.title}</span></p>
              <p className="mt-1 text-xs text-neutral-500">{i.resolution ?? i.message} · {relativeTime(i.updated_at)}</p>
            </li>))}</ul>
            : <p className="px-6 py-8 text-center text-sm text-neutral-500">Rien à signaler sur les 30 derniers jours.</p>}
        </section>

        <section className="card overflow-hidden">
          <h2 className="border-b hairline px-6 py-4 font-semibold">Historique des diagnostics</h2>
          {runs.length ? <ul className="divide-y divide-neutral-100">{runs.map((r) => (
            <li key={r.id} className="flex items-center gap-4 px-6 py-3.5 text-sm">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-50 font-semibold tabular text-violet-deep">{r.health_score}</span>
              <div className="min-w-0"><p className="truncate">{r.summary}</p><p className="text-xs text-neutral-500">{formatDateTime(r.created_at)} · {r.trigger === 'cron' ? 'planifié' : r.trigger === 'auto' ? 'automatique' : 'manuel'}{r.ai_used ? ' · analyse IA' : ''}</p></div>
            </li>))}</ul>
            : <p className="px-6 py-8 text-center text-sm text-neutral-500">Aucun diagnostic encore.</p>}
        </section>
      </div>

      <section className="mt-10 rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        <h2 className="mb-3 font-semibold text-ink">Ce que fait l’assistant</h2>
        <ul className="grid gap-2 md:grid-cols-2">
          <li>• Capte les erreurs vues par les visiteurs (pages en erreur, scripts, images cassées) et les erreurs du serveur.</li>
          <li>• Teste les pages clés chaque jour et à chaque passage dans l’administration (au plus toutes les 6 h).</li>
          <li>• Corrige seul ce qui est sans risque : images disparues, boosts expirés, accès non livrés après un paiement, notes incohérentes, abonnements expirés, liens invalides.</li>
          <li>• Vérifie auprès de SaaSPay les paiements restés en attente : une commande n’est livrée que si SaaSPay confirme le paiement.</li>
          <li>• Contrôle les réglages indispensables (paiement, e-mails, stockage, sécurité) et les retraits en retard, sans jamais déplacer d’argent lui-même.</li>
          <li>• Propose un bouton de réparation en un clic quand c’est possible, et « Tout réparer » pour les traiter d’un coup.</li>
          <li>• Pour les erreurs de code, donne la cause et la modification exacte à appliquer : le code n’est jamais réécrit seul en production, pour ne pas risquer de casser le site.</li>
          <li>• Répond à vos questions sur l’état du site dans la conversation ci-dessus.</li>
          <li>• Anticipe : suggère des améliorations (ventes, affichage mobile, rapidité) à partir des chiffres du site.</li>
          <li>• Vous prévient dans le tableau de bord et par e-mail dès qu’il y a du nouveau.</li>
        </ul>
      </section>
    </>
  );
}
