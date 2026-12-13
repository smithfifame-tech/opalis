'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin, revokeSessions } from '@/lib/auth';
import { blockIp, logSecurity, unblockIp } from '@/lib/guard';
import { runHealthScan } from '@/lib/monitor';
import { runRepair } from '@/lib/monitor-repairs';

type R = { ok?: boolean; error?: string; message?: string } | null;
const done = (message: string): R => { revalidatePath('/admin/securite'); revalidatePath('/admin', 'layout'); return { ok: true, message }; };

export async function securityScanAction(): Promise<R> {
  await requireAdmin();
  try { const run = await runHealthScan('admin'); return done(`Contrôle terminé : ${run.summary}`); }
  catch (e) { return { error: `Contrôle interrompu : ${(e as Error).message}` }; }
}

export async function blockIpFormAction(_: R, fd: FormData): Promise<R> {
  const admin = await requireAdmin();
  const ip = String(fd.get('ip') ?? '').trim();
  const days = Math.max(0, Math.min(365, Number(fd.get('days') ?? 7)));
  if (!/^[0-9a-f:.]{3,45}$/i.test(ip)) return { error: 'Adresse IP invalide.' };
  await blockIp(ip, String(fd.get('reason') ?? '').trim().slice(0, 200) || `Bloquée par ${admin.name}`, days ? days * 24 : null, admin.email);
  return done(days ? `Adresse ${ip} bloquée ${days} jour(s).` : `Adresse ${ip} bloquée définitivement.`);
}

export async function unblockIpAction(ip: string): Promise<R> {
  await requireAdmin();
  await unblockIp(ip);
  return done(`Adresse ${ip} débloquée.`);
}

export async function releaseWithdrawalAction(id: string): Promise<R> {
  const admin = await requireAdmin();
  try { const msg = await runRepair({ action: 'release_withdrawal', target: id, label: '' }); await logSecurity('withdrawal_released', { userId: admin.id, email: admin.email, detail: { id } }); return done(msg); }
  catch (e) { return { error: (e as Error).message }; }
}

export async function holdWithdrawalAction(id: string): Promise<R> {
  await requireAdmin();
  try { return done(await runRepair({ action: 'hold_withdrawal', target: id, label: '' })); }
  catch (e) { return { error: (e as Error).message }; }
}

export async function revokeUserAction(userId: string): Promise<R> {
  const admin = await requireAdmin();
  await revokeSessions(userId, admin.email);
  return done(userId === admin.id ? 'Vos sessions sont fermées : reconnectez-vous.' : 'Toutes les sessions de ce compte sont fermées.');
}
