'use server';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth';
import { initPayment } from '@/lib/payments';
import { boostPageFree, boostPageWithWallet, createPageBoostOrder, removeSocialPage, saveSocialPage } from '@/lib/social-pages';

type R = { ok?: boolean; error?: string; message?: string; redirectUrl?: string } | null;

const refresh = () => { revalidatePath('/compte/reseaux'); revalidatePath('/vendeur/reseaux'); revalidatePath('/'); revalidatePath('/reseaux'); };

export async function saveSocialPageAction(_: R, fd: FormData): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Connectez-vous pour connecter votre page.' };
  try {
    const page = await saveSocialPage(user, String(fd.get('network') ?? ''), String(fd.get('url') ?? ''), String(fd.get('display_name') ?? ''));
    refresh();
    return { ok: true, message: `Page connectée : ${page.handle}` };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function removeSocialPageAction(pageId: string): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Connectez-vous.' };
  try { await removeSocialPage(user, pageId); refresh(); return { ok: true, message: 'Page retirée.' }; } catch (e) { return { error: (e as Error).message }; }
}

export async function boostSocialPageAction(pageId: string, days: number, method: 'wallet' | 'mobile_money' | 'free'): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Connectez-vous pour booster votre page.' };
  try {
    if (method === 'mobile_money') {
      const order = await createPageBoostOrder(user, pageId, Number(days));
      const { redirectUrl } = await initPayment(order);
      return { ok: true, redirectUrl };
    }
    const b = method === 'free' ? await boostPageFree(user, pageId, Number(days)) : await boostPageWithWallet(user, pageId, Number(days));
    refresh(); revalidatePath('/vendeur', 'layout');
    return { ok: true, message: `Page boostée jusqu’au ${new Date(b!.ends_at!).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.` };
  } catch (e) { return { error: (e as Error).message || 'Boost impossible pour le moment.' }; }
}
