import { assertIpAllowed } from '@/lib/guard';
import { handle, readJson, str } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { redeemCode } from '@/lib/access';
import { clientIp, HttpError, rateLimit } from '@/lib/security';

export const POST = handle(async (req: Request) => {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, 'Connectez-vous pour débloquer votre produit.');
  await assertIpAllowed(req.headers);
  if (!rateLimit(`unlock:${user.id}:${clientIp(req.headers)}`, 8, 10 * 60_000)) throw new HttpError(429, 'Trop d’essais. Réessayez dans quelques minutes.');
  const { code } = await readJson<{ code?: string }>(req);
  const r = await redeemCode(user, str(code, 40));
  const reader = r.product.type === 'course' ? `/lecteur/video/${r.product.id}` : `/lecteur/ebook/${r.product.id}`;
  return { product: { id: r.product.id, title: r.product.title, type: r.product.type, cover_variant: r.product.cover_variant, cover_image: r.product.cover_image }, already: r.already, href: reader };
});
