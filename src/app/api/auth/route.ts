import { handle, readJson, str } from '@/lib/api';
import { login, register } from '@/lib/auth';
import { clientIp, HttpError, rateLimit } from '@/lib/security';
import { sendWelcomeEmail } from '@/lib/emails';

export const POST = handle(async (req: Request) => {
  const ip = clientIp(req.headers);
  const body = await readJson<{ mode?: string; email?: string; password?: string; name?: string; newsletter?: boolean }>(req);
  if (!rateLimit(`auth:${ip}`, 10, 5 * 60_000)) throw new HttpError(429, 'Trop de tentatives. Patientez quelques minutes.');
  const email = str(body.email, 200), password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  if (body.mode === 'register') {
    const u = await register({ name: str(body.name, 100), email, password, newsletter: Boolean(body.newsletter) });
    await sendWelcomeEmail(u.name, u.email).catch(() => {});
    return { user: { name: u.name, role: u.role } };
  }
  const u = await login(email, password);
  return { user: { name: u.name, role: u.role } };
});
