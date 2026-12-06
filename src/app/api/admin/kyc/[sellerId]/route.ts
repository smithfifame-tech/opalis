import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { resolveProductFile } from '@/lib/storage';
import { serveFile } from '@/lib/serve-file';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Pièce d'identité d'un demandeur : visible uniquement par les administrateurs. */
export async function GET(req: Request, { params }: { params: Promise<{ sellerId: string }> }) {
  const u = await getCurrentUser();
  if (!u || (u.role !== 'admin' && u.role !== 'superadmin')) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  const s = await store().get('sellers', (await params).sellerId);
  if (!s?.id_document) return NextResponse.json({ error: 'Aucune pièce.' }, { status: 404 });
  const file = await resolveProductFile(s.id_document);
  if (!file) return NextResponse.json({ error: 'Pièce indisponible.' }, { status: 404 });
  return serveFile(req, file, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Content-Disposition': 'inline' });
}
