import { assertIpAllowed } from '@/lib/guard';
import { handle, readJson, str } from '@/lib/api';
import { createOrder } from '@/lib/orders';
import { initPayment } from '@/lib/payments';
import { getCurrentUser } from '@/lib/auth';
import { clientIp, HttpError, rateLimit } from '@/lib/security';
import { store } from '@/lib/store';

export const dynamic = 'force-dynamic';

/** Crée la commande (prix recalculés côté serveur) puis ouvre la session de paiement. */
export const POST = handle(async (req: Request) => {
  await assertIpAllowed(req.headers);
  if (!rateLimit(`co:${clientIp(req.headers)}`, 8, 60_000)) throw new HttpError(429, 'Trop de tentatives. Patientez une minute.');
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, 'Créez votre compte ou connectez-vous pour payer. Vos achats y seront enregistrés.');
  const b = await readJson<Record<string, unknown>>(req);
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 30).map((i: { productId?: unknown; quantity?: unknown }) => ({ productId: str(i?.productId, 64), quantity: Number(i?.quantity) || 1 }));
  const order = await createOrder({
    items, couponCode: str(b.coupon, 40) || null, email: user.email, name: str(b.name, 120), phone: str(b.phone, 30),
    acceptTerms: b.acceptTerms === true, userId: user.id, affiliateCode: str(b.affiliate, 30) || null,
    gift: b.gift && typeof b.gift === 'object' ? { name: str((b.gift as Record<string, unknown>).name, 80), email: str((b.gift as Record<string, unknown>).email, 200), message: str((b.gift as Record<string, unknown>).message, 500) } : null,
  });
  if (!user.phone) await store().update('users', { eq: { id: user.id } }, { phone: order.phone });
  const pay = await initPayment(order);
  return { orderNumber: order.number, token: order.access_token, redirectUrl: pay.redirectUrl, mode: pay.mode };
});
