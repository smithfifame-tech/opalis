import { handle, readJson, str } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { hasAccess, saveProgress } from '@/lib/access';
import { HttpError } from '@/lib/security';

export const POST = handle(async (req: Request) => {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, 'Non connecté.');
  const b = await readJson<{ productId?: string; position?: number; percent?: number }>(req);
  const productId = str(b.productId, 64);
  if (!(await hasAccess(user, productId))) throw new HttpError(403, 'Accès refusé.');
  await saveProgress(user.id, productId, Math.max(0, Number(b.position) || 0), Number(b.percent) || 0);
  return { ok: true };
});
