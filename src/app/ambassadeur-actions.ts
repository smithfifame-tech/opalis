'use server';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth';
import { joinAmbassador, requestUserWithdrawal } from '@/lib/ambassadors';

type R = { ok?: boolean; error?: string; message?: string } | null;

export async function joinAmbassadorAction(): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Connectez-vous pour devenir ambassadeur.' };
  try {
    const a = await joinAmbassador(user);
    revalidatePath('/compte/ambassadeur');
    return { ok: true, message: `Bienvenue ! Votre code ambassadeur : ${a.code}` };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function ambassadorWithdrawAction(_: R, fd: FormData): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Connectez-vous.' };
  try {
    await requestUserWithdrawal(user, {
      amount: Number(String(fd.get('amount') ?? '').replace(/[^\d]/g, '')),
      phone: String(fd.get('phone') ?? ''), network: String(fd.get('network') ?? ''),
    });
    revalidatePath('/compte/ambassadeur');
    return { ok: true, message: 'Demande de retrait envoyée. Vous serez prévenu dès l’envoi sur votre Mobile Money.' };
  } catch (e) { return { error: (e as Error).message }; }
}
