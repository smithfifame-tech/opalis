import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/security';
import { recordClientReport } from '@/lib/monitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KINDS = new Set(['js_error', 'unhandled_rejection', 'broken_image', 'error_boundary']);

/** Rapports d'erreurs envoyés par les navigateurs des visiteurs (MonitorReporter). */
export async function POST(req: Request) {
  if (!rateLimit(`monitor:${clientIp(req.headers)}`, 30, 10 * 60_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const text = await req.text();
  if (text.length > 16_000) return NextResponse.json({ ok: false }, { status: 413 });
  let body: Record<string, unknown>;
  try { body = JSON.parse(text); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
  const kind = str(body.kind, 30);
  if (!KINDS.has(kind)) return NextResponse.json({ ok: false }, { status: 400 });
  // On n'accepte que les rapports concernant ce site (le chemin doit être relatif)
  const path = str(body.path, 300);
  if (path && !path.startsWith('/')) return NextResponse.json({ ok: false }, { status: 400 });
  await recordClientReport({ kind, message: str(body.message, 1000), stack: str(body.stack, 3000), path, src: str(body.src, 500), ua: req.headers.get('user-agent') ?? '' });
  return NextResponse.json({ ok: true });
}
