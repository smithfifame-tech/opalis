'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { analyzeWithAI, runHealthScan } from '@/lib/monitor';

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
