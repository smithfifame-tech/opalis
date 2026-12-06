import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { resolveProductFile } from '@/lib/storage';
import { serveFile } from '@/lib/serve-file';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Photo de couverture publique d'un produit publié (mise en cache longue : l'adresse change à chaque nouvelle photo). */
export async function GET(req: Request, { params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const p = await store().get('products', productId).catch(() => null);
  if (!p?.cover_image) return NextResponse.json({ error: 'Aucune couverture.' }, { status: 404 });
  const file = await resolveProductFile(p.cover_image);
  if (!file || !file.mime.startsWith('image/')) return NextResponse.json({ error: 'Couverture indisponible.' }, { status: 404 });
  return serveFile(req, file, { 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable', 'Content-Disposition': 'inline' });
}
