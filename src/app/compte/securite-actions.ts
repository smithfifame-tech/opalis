'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { requireUser, revokeSessions } from '@/lib/auth';
import { store } from '@/lib/store';
import { seal, open } from '@/lib/secrets';
import { hashRecovery, newRecoveryCodes, newTotpSecret, otpauthUri, verifyTotp } from '@/lib/totp';
import { logSecurity } from '@/lib/guard';
import { clientIp, rateLimit } from '@/lib/security';

type R = { ok?: boolean; error?: string; secret?: string; qr?: string; codes?: string[] };

/** Étape 1 : crée une clé secrète (pas encore active) et le QR code à scanner. */
export async function startTwofaAction(): Promise<R> {
  const u = await requireUser('/compte/parametres');
  const full = await store().get('users', u.id);
  if (full?.totp_enabled) return { error: 'La double authentification est déjà activée.' };
  const secret = newTotpSecret();
  await store().update('users', { eq: { id: u.id } }, { totp_secret: seal(secret), totp_enabled: false });
  const QR = (await import('qrcode')).default;
  const qr = await QR.toDataURL(otpauthUri(secret, u.email), { margin: 1, width: 220, errorCorrectionLevel: 'M' });
  return { secret: secret.replace(/(.{4})/g, '$1 ').trim(), qr };
}

/** Étape 2 : le code saisi prouve que l'application est bien configurée → activation + codes de secours. */
export async function confirmTwofaAction(code: string): Promise<R> {
  const u = await requireUser('/compte/parametres');
  if (!rateLimit(`2fa:${u.id}`, 10, 10 * 60_000)) return { error: 'Trop d’essais. Patientez quelques minutes.' };
  const full = await store().get('users', u.id);
  if (!full?.totp_secret) return { error: 'Recommencez l’activation.' };
  if (!verifyTotp(open(full.totp_secret), String(code ?? ''))) return { error: 'Code incorrect. Vérifiez l’heure de votre téléphone et réessayez.' };
  const codes = newRecoveryCodes();
  await store().update('users', { eq: { id: u.id } }, { totp_enabled: true, recovery_codes: codes.map(hashRecovery) });
  await logSecurity('twofa_enabled', { userId: u.id, email: u.email, ip: clientIp(await headers()) });
  await store().insert('notifications', { user_id: u.id, title: 'Double authentification activée', body: 'Un code de votre téléphone sera demandé à chaque connexion. Gardez vos codes de secours en lieu sûr.', link: '/compte/parametres', read: false });
  revalidatePath('/compte/parametres');
  return { ok: true, codes };
}

/** Désactivation : mot de passe ET code requis. */
export async function disableTwofaAction(password: string, code: string): Promise<R> {
  const u = await requireUser('/compte/parametres');
  if (!rateLimit(`2fa-off:${u.id}`, 6, 10 * 60_000)) return { error: 'Trop d’essais. Patientez quelques minutes.' };
  const full = await store().get('users', u.id);
  if (!full?.totp_enabled || !full.totp_secret) return { error: 'La double authentification n’est pas activée.' };
  if (!(await bcrypt.compare(String(password ?? ''), full.password_hash))) return { error: 'Mot de passe incorrect.' };
  const c = String(code ?? '').trim();
  const okCode = verifyTotp(open(full.totp_secret), c) || (full.recovery_codes ?? []).includes(hashRecovery(c));
  if (!okCode) return { error: 'Code de vérification incorrect.' };
  await store().update('users', { eq: { id: u.id } }, { totp_enabled: false, totp_secret: null, recovery_codes: null });
  await logSecurity('twofa_disabled', { userId: u.id, email: u.email, ip: clientIp(await headers()) });
  revalidatePath('/compte/parametres');
  return { ok: true };
}

/** Ferme la session sur tous les appareils (y compris celui-ci). */
export async function logoutEverywhereAction() {
  const u = await requireUser('/compte/parametres');
  await revokeSessions(u.id, 'user');
  redirect('/connexion?deconnecte=1');
}
