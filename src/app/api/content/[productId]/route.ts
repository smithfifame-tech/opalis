import fs from 'node:fs';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { hasAccess } from '@/lib/access';
import { store } from '@/lib/store';
import { resolveProductFile } from '@/lib/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Accès protégé aux fichiers. Contrôle systématique des droits ; jamais de lien public permanent.
 * - Supabase : redirection vers une URL signée valable 2 minutes.
 * - Démo : flux servi par le serveur, avec prise en charge des requêtes Range (vidéo).
 */
export async function GET(req: Request, { params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  if (!(await hasAccess(user, productId))) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  const product = await store().get('products', productId);
  if (!product?.file_path) return NextResponse.json({ error: 'Aucun fichier associé à ce produit.' }, { status: 404 });
  const file = await resolveProductFile(product.file_path);
  if (!file) return NextResponse.json({ error: 'Fichier indisponible.' }, { status: 404 });

  const headers: Record<string, string> = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Content-Disposition': 'inline' };
  if (file.kind === 'remote') return NextResponse.redirect(file.url, { status: 302, headers });
  if (file.kind === 'buffer') {
    const size = file.data.length;
    const rg = req.headers.get('range'); const mm = rg ? /bytes=(\d*)-(\d*)/.exec(rg) : null;
    if (mm) {
      const start = mm[1] ? Number(mm[1]) : 0, end = Math.min(mm[2] ? Number(mm[2]) : size - 1, size - 1);
      if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      return new Response(new Uint8Array(file.data.subarray(start, end + 1)), { status: 206, headers: { ...headers, 'Content-Type': file.mime, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) } });
    }
    return new Response(new Uint8Array(file.data), { headers: { ...headers, 'Content-Type': file.mime, 'Accept-Ranges': 'bytes', 'Content-Length': String(size) } });
  }

  let stat: fs.Stats;
  try { stat = fs.statSync(file.filePath); } catch { return NextResponse.json({ error: 'Fichier introuvable.' }, { status: 404 }); }
  const range = req.headers.get('range');
  const m = range ? /bytes=(\d*)-(\d*)/.exec(range) : null;
  if (m) {
    const start = m[1] ? Number(m[1]) : 0;
    const end = Math.min(m[2] ? Number(m[2]) : stat.size - 1, stat.size - 1);
    if (start > end || start >= stat.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${stat.size}` } });
    const stream = fs.createReadStream(file.filePath, { start, end });
    return new Response(stream as unknown as ReadableStream, { status: 206, headers: { ...headers, 'Content-Type': file.mime, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': String(end - start + 1) } });
  }
  const stream = fs.createReadStream(file.filePath);
  return new Response(stream as unknown as ReadableStream, { headers: { ...headers, 'Content-Type': file.mime, 'Accept-Ranges': 'bytes', 'Content-Length': String(stat.size) } });
}
