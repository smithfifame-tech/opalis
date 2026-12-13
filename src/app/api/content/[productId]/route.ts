import { NextResponse } from 'next/server';
import { getCurrentUser, isAdmin } from '@/lib/auth';
import { hasAccess } from '@/lib/access';
import { store } from '@/lib/store';
import { resolveProductFile } from '@/lib/storage';
import { serveFile } from '@/lib/serve-file';
import { personalCopy, registerDownload, isPdf } from '@/lib/protection';
import { clientIp, rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Accès protégé aux fichiers achetés. Contrôle systématique des droits ; jamais de lien public permanent.
    Les PDF sont servis dans la copie personnelle filigranée de l'acheteur ; ?telecharger=1 fournit un
    téléchargement hors ligne, compté et limité. */
export async function GET(req: Request, { params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  if (!rateLimit(`content:${user.id}:${clientIp(req.headers)}`, 240, 60_000)) return NextResponse.json({ error: 'Trop de requêtes. Patientez une minute.' }, { status: 429 });
  if (!(await hasAccess(user, productId))) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  const product = await store().get('products', productId);
  if (!product?.file_path) return NextResponse.json({ error: 'Aucun fichier associé à ce produit.' }, { status: 404 });
  let file = await resolveProductFile(product.file_path);
  if (!file) return NextResponse.json({ error: 'Fichier indisponible.' }, { status: 404 });

  const ent = isAdmin(user) ? null : await store().findOne('entitlements', { user_id: user.id, product_id: productId });
  const copy = ent ? await personalCopy(user, product, file, ent).catch(() => null) : null;
  if (copy) file = copy;

  const download = new URL(req.url).searchParams.get('telecharger') === '1';
  const headers: Record<string, string> = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Content-Disposition': 'inline' };
  if (download) {
    if (!isPdf(file, product)) return NextResponse.json({ error: 'Le téléchargement hors ligne est réservé aux ebooks et documents PDF.' }, { status: 400 });
    if (ent) {
      const range = req.headers.get('range');
      const first = !range || /^bytes=0-/.test(range.trim());
      if (first) {
        const r = await registerDownload(ent);
        if (!r.ok) return NextResponse.json({ error: `Limite atteinte : ${r.limit} téléchargements pour cet achat. Vous pouvez toujours le lire en ligne, ou contacter le support.` }, { status: 429 });
      }
    }
    const safe = product.title.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 80) || 'ebook';
    headers['Content-Disposition'] = `attachment; filename="${safe}.pdf"`;
  }
  return serveFile(req, file, headers);
}
