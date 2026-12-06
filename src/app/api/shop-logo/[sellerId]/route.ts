import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { resolveProductFile } from '@/lib/storage';
import { serveFile } from '@/lib/serve-file';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = await params;
  const s = await store().get('sellers', sellerId).catch(() => null);
  if (!s?.logo || s.status !== 'approved') return NextResponse.json({ error: 'Aucun logo.' }, { status: 404 });
  const file = await resolveProductFile(s.logo);
  if (!file || !file.mime.startsWith('image/')) return NextResponse.json({ error: 'Logo indisponible.' }, { status: 404 });
  return serveFile(req, file, { 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' });
}
