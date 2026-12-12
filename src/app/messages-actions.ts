'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { replyToConversation, startConversation } from '@/lib/messages';

type R = { ok?: boolean; error?: string; message?: string } | null;

/** Premier message d'un client à une boutique → ouvre la conversation. */
export async function startConversationAction(sellerId: string, productId: string | null, _: R, fd: FormData): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Connectez-vous pour écrire au vendeur.' };
  let id: string;
  try {
    id = (await startConversation(user.id, sellerId, productId, String(fd.get('body') ?? ''))).id;
  } catch (e) { return { error: (e as Error).message || 'Envoi impossible.' }; }
  revalidatePath('/compte/messages');
  redirect(`/compte/messages/${id}`);
}

/** Réponse dans une conversation (client ou vendeur : le côté est déduit du compte connecté). */
export async function replyAction(conversationId: string, _: R, fd: FormData): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Session expirée : reconnectez-vous.' };
  try { await replyToConversation(conversationId, user.id, String(fd.get('body') ?? '')); }
  catch (e) { return { error: (e as Error).message || 'Envoi impossible.' }; }
  revalidatePath(`/compte/messages/${conversationId}`); revalidatePath(`/vendeur/messages/${conversationId}`);
  revalidatePath('/compte/messages'); revalidatePath('/vendeur/messages');
  return { ok: true, message: 'Message envoyé' };
}
