import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { resolveProductFile } from '@/lib/storage';
import { serveFile } from '@/lib/serve-file';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(sellerId)) return NextResponse.json({ error: 'Introuvable.' }, { status: 404 });
  const banner = new URL(req.url).searchParams.get('kind') === 'banner';
  const s = await store().get('sellers', sellerId).catch(() => null);
  const path = banner ? s?.banner : s?.logo;
  if (!path || !s || s.status !== 'approved') return NextResponse.json({ error: 'Aucune image.' }, { status: 404 });
  const file = await resolveProductFile(path);
  if (!file || !file.mime.startsWith('image/')) return NextResponse.json({ error: 'Logo indisponible.' }, { status: 404 });
  return serveFile(req, file, { 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' });
}
