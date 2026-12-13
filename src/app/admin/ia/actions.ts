'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { analyzeWithAI, askAssistant, runHealthScan } from '@/lib/monitor';
import { REPAIRS, runRepair, type Repair } from '@/lib/monitor-repairs';

type R = { ok?: boolean; error?: string; message?: string } | null;

export async function runScanAction(): Promise<R> {
  await requireAdmin();
  try {
    const run = await runHealthScan('admin');
    revalidatePath('/admin/ia'); revalidatePath('/admin', 'layout');
    return { ok: true, message: `Diagnostic terminé : ${run.summary}` };
  } catch (e) { return { error: `Diagnostic interrompu : ${(e as Error).message}` }; }
}

export async function reanalyzeAction(issueId: string): Promise<R> {
  await requireAdmin();
  try {
    await store().update('site_issues', { eq: { id: issueId } }, { ai_diagnosis: null, ai_fix: null });
    await analyzeWithAI({ force: issueId });
    revalidatePath('/admin/ia');
    return { ok: true, message: 'Analyse mise à jour' };
  } catch (e) { return { error: `Analyse impossible : ${(e as Error).message}` }; }
}

export async function setIssueStatusAction(issueId: string, status: 'fixed' | 'ignored' | 'open'): Promise<R> {
  const admin = await requireAdmin();
  const label = { fixed: 'Marqué comme corrigé', ignored: 'Ignoré : ne sera plus signalé', open: 'Rouvert' }[status];
  await store().update('site_issues', { eq: { id: issueId } }, { status, resolution: status === 'open' ? null : `${label} par ${admin.name} le ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Lagos' })}.` });
  revalidatePath('/admin/ia'); revalidatePath('/admin', 'layout');
  return { ok: true, message: label };
}

export async function clearResolvedAction(): Promise<R> {
  await requireAdmin();
  const n = (await store().remove('site_issues', { status: 'fixed' })) + (await store().remove('site_issues', { status: 'auto_fixed' }));
  revalidatePath('/admin/ia');
  return { ok: true, message: `${n} élément(s) archivé(s)` };
}

const repairOf = (detail: unknown): Repair | null => {
  const r = (detail as { repair?: Repair } | null)?.repair;
  return r && r.action in REPAIRS && typeof r.target === 'string' ? r : null;
};

/** Applique la réparation associée à un problème (liste fermée d'actions sûres). */
export async function applyRepairAction(issueId: string): Promise<R> {
  const admin = await requireAdmin();
  const issue = await store().get('site_issues', issueId);
  const repair = issue && repairOf(issue.detail);
  if (!issue || !repair) return { error: 'Aucune réparation automatique pour ce point.' };
  try {
    const msg = await runRepair(repair);
    await store().update('site_issues', { eq: { id: issue.id } }, { status: 'fixed', resolution: `${msg} (réparé par ${admin.name} le ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Lagos' })})` });
    revalidatePath('/admin/ia'); revalidatePath('/admin', 'layout');
    return { ok: true, message: msg };
  } catch (e) { return { error: (e as Error).message }; }
}

/** Applique toutes les réparations sans confirmation nécessaire. */
export async function repairAllAction(): Promise<R> {
  const admin = await requireAdmin();
  const { rows } = await store().list('site_issues', { eq: { status: 'open' }, limit: 200 });
  let done = 0, failed = 0;
  for (const i of rows) {
    const r = repairOf(i.detail);
    if (!r || REPAIRS[r.action].confirm) continue;
    try {
      const msg = await runRepair(r);
      await store().update('site_issues', { eq: { id: i.id } }, { status: 'fixed', resolution: `${msg} (réparation groupée par ${admin.name})` });
      done++;
    } catch { failed++; }
  }
  revalidatePath('/admin/ia'); revalidatePath('/admin', 'layout');
  if (!done && !failed) return { ok: true, message: 'Aucune réparation automatique en attente.' };
  return { ok: true, message: `${done} réparation(s) effectuée(s)${failed ? `, ${failed} encore impossible(s) pour le moment` : ''}.` };
}

export async function askAssistantAction(history: { role: 'user' | 'assistant'; content: string }[]): Promise<{ answer?: string; error?: string }> {
  await requireAdmin();
  try { return { answer: await askAssistant(Array.isArray(history) ? history : []) }; } catch (e) { return { error: (e as Error).message }; }
}
