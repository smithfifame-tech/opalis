import { handle, readJson, str } from '@/lib/api';
import { initPayment } from '@/lib/payments';
import { store } from '@/lib/store';
import { HttpError, safeEqual } from '@/lib/security';
import { getCurrentUser } from '@/lib/auth';

/** Relance le paiement d'une commande échouée ou en attente (numéro + jeton). */
export const POST = handle(async (req: Request) => {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, 'Connectez-vous pour relancer le paiement.');
  const b = await readJson<{ order?: string; token?: string }>(req);
  const order = await store().findOne('orders', { number: str(b.order, 40) });
  if (!order || !safeEqual(order.access_token, str(b.token, 100))) throw new HttpError(404, 'Commande introuvable.');
  if (order.user_id ? order.user_id !== user.id : order.email.toLowerCase() !== user.email.toLowerCase()) throw new HttpError(403, 'Cette commande appartient à un autre compte.');
  const pay = await initPayment(order);
  return { redirectUrl: pay.redirectUrl };
});
