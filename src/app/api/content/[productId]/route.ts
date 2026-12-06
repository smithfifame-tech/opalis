import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { hasAccess } from '@/lib/access';
import { store } from '@/lib/store';
import { resolveProductFile } from '@/lib/storage';
import { serveFile } from '@/lib/serve-file';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Accès protégé aux fichiers achetés. Contrôle systématique des droits ; jamais de lien public permanent. */
export async function GET(req: Request, { params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  if (!(await hasAccess(user, productId))) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  const product = await store().get('products', productId);
  if (!product?.file_path) return NextResponse.json({ error: 'Aucun fichier associé à ce produit.' }, { status: 404 });
  const file = await resolveProductFile(product.file_path);
  if (!file) return NextResponse.json({ error: 'Fichier indisponible.' }, { status: 404 });
  return serveFile(req, file, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Content-Disposition': 'inline' });
}
