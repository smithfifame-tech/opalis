import { assertIpAllowed } from '@/lib/guard';
import { handle, readJson, str } from '@/lib/api';
import { store } from '@/lib/store';
import { clientIp, HttpError, isEmail, rateLimit } from '@/lib/security';
import { sendSimpleEmail } from '@/lib/emails';

export const POST = handle(async (req: Request) => {
  await assertIpAllowed(req.headers);
  if (!rateLimit(`nl:${clientIp(req.headers)}`, 5, 60_000)) throw new HttpError(429, 'Trop de tentatives. Réessayez dans une minute.');
  const body = await readJson<{ email?: string; consent?: boolean }>(req);
  const email = str(body.email, 200).toLowerCase();
  if (!isEmail(email)) throw new HttpError(422, 'Adresse e-mail invalide.');
  if (!body.consent) throw new HttpError(422, 'Le consentement est requis.');
  const existing = await store().findOne('newsletter', { email });
  if (!existing) {
    await store().insert('newsletter', { email, consent_at: new Date().toISOString() });
    await sendSimpleEmail(email, 'Inscription confirmée', 'Bienvenue dans la newsletter', 'Merci pour votre inscription. Vous recevrez un conseil utile par semaine, sans spam.', 'newsletter');
  }
  return { message: existing ? 'Vous êtes déjà inscrit(e). Merci !' : 'Inscription confirmée. Vérifiez votre boîte de réception.' };
});
