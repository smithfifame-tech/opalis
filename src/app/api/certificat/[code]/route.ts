import { store } from '@/lib/store';
import { certificatePdf, normalizeCertCode } from '@/lib/certificates';
import { rateLimit, clientIp } from '@/lib/security';
import { siteUrl } from '@/lib/settings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!rateLimit(`cert:${clientIp(req.headers)}`, 30, 60_000)) return new Response('Trop de requêtes.', { status: 429 });
  const code = normalizeCertCode((await params).code);
  const c = code ? await store().findOne('certificates', { code }) : null;
  if (!c) return new Response('Certificat introuvable.', { status: 404 });
  const pdf = await certificatePdf(c, `${siteUrl()}/certificat/${c.code}`);
  return new Response(Buffer.from(pdf), { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="certificat-${c.code}.pdf"`, 'cache-control': 'private, max-age=3600', 'x-robots-tag': 'noindex' } });
}
