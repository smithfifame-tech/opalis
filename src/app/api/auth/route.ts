import { handle, readJson, str } from '@/lib/api';
import { completePending2fa, login, register } from '@/lib/auth';
import { HttpError, rateLimit } from '@/lib/security';
import { assertIpAllowed } from '@/lib/guard';
import { sendWelcomeEmail } from '@/lib/emails';

export const POST = handle(async (req: Request) => {
  const ip = await assertIpAllowed(req.headers);
  const body = await readJson<{ mode?: string; email?: string; password?: string; name?: string; newsletter?: boolean; code?: string }>(req);
  if (!rateLimit(`auth:${ip}`, 10, 5 * 60_000)) throw new HttpError(429, 'Trop de tentatives. Patientez quelques minutes.');
  if (body.mode === 'pending2fa') {
    const u = await completePending2fa(str(body.code, 20), { ip, ua: req.headers.get('user-agent') ?? '' });
    return { user: { name: u.name, role: u.role } };
  }
  const email = str(body.email, 200), password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  if (body.mode === 'register') {
    const u = await register({ name: str(body.name, 100), email, password, newsletter: Boolean(body.newsletter) }, ip);
    await sendWelcomeEmail(u.name, u.email).catch(() => {});
    return { user: { name: u.name, role: u.role } };
  }
  const r = await login(email, password, { ip, ua: req.headers.get('user-agent') ?? '', code: str(body.code, 20) });
  if (r.twofa) return { twofa: true };
  return { user: { name: r.user.name, role: r.user.role } };
});
