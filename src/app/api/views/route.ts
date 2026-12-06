import { handle, readJson, str } from '@/lib/api';
import { store } from '@/lib/store';
import { clientIp, HttpError, rateLimit } from '@/lib/security';

/* Compteur de vues des fiches produit (dédoublonné côté navigateur : une vue par produit et par jour). */
export const POST = handle(async (req: Request) => {
  const ua = req.headers.get('user-agent') ?? '';
  if (/bot|crawl|spider|preview|headless/i.test(ua)) return { ok: true };
  if (!rateLimit(`views:${clientIp(req.headers)}`, 60, 60_000)) throw new HttpError(429, 'Trop de requêtes.');
  const { productId } = await readJson<{ productId?: string }>(req, 1024);
  const id = str(productId, 64);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: true };
  const p = await store().get('products', id);
  if (!p || p.status !== 'published') return { ok: true };
  await store().update('products', { eq: { id } }, { views: (p.views ?? 0) + 1 });
  return { ok: true };
});
