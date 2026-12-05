import { handle, readJson, str } from '@/lib/api';
import { initPayment } from '@/lib/payments';
import { store } from '@/lib/store';
import { HttpError, safeEqual } from '@/lib/security';

/** Relance le paiement d'une commande échouée ou en attente (numéro + jeton). */
export const POST = handle(async (req: Request) => {
  const b = await readJson<{ order?: string; token?: string }>(req);
  const order = await store().findOne('orders', { number: str(b.order, 40) });
  if (!order || !safeEqual(order.access_token, str(b.token, 100))) throw new HttpError(404, 'Commande introuvable.');
  const pay = await initPayment(order);
  return { redirectUrl: pay.redirectUrl };
});
