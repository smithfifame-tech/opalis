import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { resolveProductFile } from '@/lib/storage';
import { serveFile } from '@/lib/serve-file';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Extrait gratuit (PDF) ou bande-annonce (vidéo) : public, uniquement pour un produit publié. */
export async function GET(req: Request, { params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const p = await store().get('products', productId).catch(() => null);
  if (!p || p.status !== 'published' || !p.preview_path) return NextResponse.json({ error: 'Aucun aperçu.' }, { status: 404 });
  const file = await resolveProductFile(p.preview_path);
  if (!file) return NextResponse.json({ error: 'Aperçu indisponible.' }, { status: 404 });
  return serveFile(req, file, { 'Cache-Control': 'public, max-age=300', 'Content-Disposition': 'inline', 'X-Robots-Tag': 'noindex' });
}
