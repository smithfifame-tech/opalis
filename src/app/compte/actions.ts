'use server';
import { revalidatePath } from 'next/cache';
import { changePassword, requireUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { HttpError } from '@/lib/security';

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;
const fail = (e: unknown): ActionState => ({ error: e instanceof HttpError ? e.message : 'Une erreur est survenue.' });

export async function updateProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const name = String(fd.get('name') ?? '').trim().slice(0, 100);
  const phone = String(fd.get('phone') ?? '').trim().slice(0, 30);
  if (name.length < 2) return { error: 'Le nom doit contenir au moins 2 caractères.' };
  if (phone && !/^\+?[0-9\s().-]{8,20}$/.test(phone)) return { error: 'Numéro de téléphone invalide.' };
  await store().update('users', { eq: { id: u.id } }, { name, phone: phone || null });
  revalidatePath('/compte', 'layout');
  return { ok: true, message: 'Profil mis à jour.' };
}

export async function updatePreferences(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  await store().update('users', { eq: { id: u.id } }, { newsletter: fd.get('newsletter') === 'on' });
  revalidatePath('/compte/parametres');
  return { ok: true, message: 'Préférences enregistrées.' };
}

export async function updatePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const next = String(fd.get('next') ?? ''), confirm = String(fd.get('confirm') ?? '');
  if (next !== confirm) return { error: 'Les deux mots de passe ne correspondent pas.' };
  try { await changePassword(u.id, String(fd.get('current') ?? ''), next); return { ok: true, message: 'Mot de passe modifié.' }; }
  catch (e) { return fail(e); }
}

export async function markNotifications(fd: FormData) {
  const u = await requireUser();
  const id = String(fd.get('id') ?? '');
  await store().update('notifications', { eq: id ? { id, user_id: u.id } : { user_id: u.id } }, { read: true });
  revalidatePath('/compte', 'layout');
}

export async function deleteNotification(fd: FormData) {
  const u = await requireUser();
  await store().remove('notifications', { id: String(fd.get('id')), user_id: u.id });
  revalidatePath('/compte/notifications');
}

export async function closeTicket(fd: FormData) {
  const u = await requireUser();
  await store().update('tickets', { eq: { id: String(fd.get('id')), user_id: u.id } }, { status: 'closed' });
  revalidatePath('/compte/support');
}
