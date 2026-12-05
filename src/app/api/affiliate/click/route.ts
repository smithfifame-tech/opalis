import { handle, readJson, str } from '@/lib/api';
import { store } from '@/lib/store';
import { clientIp, rateLimit } from '@/lib/security';

export const POST = handle(async (req: Request) => {
  if (!rateLimit(`aff:${clientIp(req.headers)}`, 10, 60_000)) return { ok: true };
  const { code } = await readJson<{ code?: string }>(req);
  const a = await store().findOne('affiliates', { code: str(code, 30).toUpperCase(), active: true });
  if (a) await store().update('affiliates', { eq: { id: a.id } }, { clicks: a.clicks + 1 });
  return { ok: true };
});
