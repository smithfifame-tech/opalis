import 'server-only';
import fs from 'node:fs';
import { NextResponse } from 'next/server';
import { blobFetch, type ResolvedFile } from './storage';

/* Envoi d'un fichier au navigateur, avec prise en charge des plages d'octets (lecture vidéo, PDF par morceaux).
   Les plages ouvertes sont limitées à 4 Mo : le lecteur demande la suite au fil de la lecture. */
const CHUNK = 4 * 1024 * 1024;

function parseRange(header: string | null, size: number) {
  const m = header ? /bytes=(\d*)-(\d*)/.exec(header) : null;
  if (!m || (!m[1] && !m[2])) return null;
  let start: number, end: number;
  if (!m[1]) { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), size - 1) : Math.min(start + CHUNK - 1, size - 1); }
  return { start, end };
}

export async function serveFile(req: Request, file: ResolvedFile, baseHeaders: Record<string, string>): Promise<Response> {
  const headers: Record<string, string> = { ...baseHeaders, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' };
  const range = req.headers.get('range');

  if (file.kind === 'remote') return NextResponse.redirect(file.url, { status: 302, headers: baseHeaders });

  if (file.kind === 'blob') {
    // Plage ouverte « bytes=N- » : on la borne pour garder des réponses courtes.
    let upstreamRange = range;
    const open = range ? /^bytes=(\d+)-$/.exec(range.trim()) : null;
    if (open) upstreamRange = `bytes=${open[1]}-${Number(open[1]) + CHUNK - 1}`;
    const up = await blobFetch(file.url, upstreamRange);
    if (up.status === 416) return new Response(null, { status: 416, headers: { 'Content-Range': up.headers.get('content-range') ?? '' } });
    if (!up.ok || !up.body) return NextResponse.json({ error: 'Fichier indisponible.' }, { status: 404 });
    const h: Record<string, string> = { ...headers, 'Content-Type': up.headers.get('content-type') || file.mime };
    for (const k of ['content-length', 'content-range', 'etag', 'last-modified']) { const v = up.headers.get(k); if (v) h[k] = v; }
    return new Response(up.body, { status: up.status, headers: h });
  }

  if (file.kind === 'buffer') {
    const size = file.data.length; const r = parseRange(range, size);
    if (r) {
      if (r.start > r.end || r.start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      return new Response(new Uint8Array(file.data.subarray(r.start, r.end + 1)), { status: 206, headers: { ...headers, 'Content-Type': file.mime, 'Content-Range': `bytes ${r.start}-${r.end}/${size}`, 'Content-Length': String(r.end - r.start + 1) } });
    }
    return new Response(new Uint8Array(file.data), { headers: { ...headers, 'Content-Type': file.mime, 'Content-Length': String(size) } });
  }

  let stat: fs.Stats;
  try { stat = fs.statSync(file.filePath); } catch { return NextResponse.json({ error: 'Fichier introuvable.' }, { status: 404 }); }
  const r = parseRange(range, stat.size);
  if (r) {
    if (r.start > r.end || r.start >= stat.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${stat.size}` } });
    const stream = fs.createReadStream(file.filePath, { start: r.start, end: r.end });
    return new Response(stream as unknown as ReadableStream, { status: 206, headers: { ...headers, 'Content-Type': file.mime, 'Content-Range': `bytes ${r.start}-${r.end}/${stat.size}`, 'Content-Length': String(r.end - r.start + 1) } });
  }
  return new Response(fs.createReadStream(file.filePath) as unknown as ReadableStream, { headers: { ...headers, 'Content-Type': file.mime, 'Content-Length': String(stat.size) } });
}
