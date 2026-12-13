import { NextResponse } from 'next/server';
import { safeEqual } from '@/lib/security';
import { nightlyReport, runHealthScan } from '@/lib/monitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Contrôle complet de minuit (heure du Bénin, 23 h UTC — voir vercel.json) :
 *  pages, données, paiements, sécurité, corrections automatiques sûres, analyse IA, puis rapport à l'administrateur.
 *  Protégé par CRON_SECRET, que Vercel envoie automatiquement. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization') ?? '';
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  const run = await runHealthScan('cron');
  await nightlyReport(run).catch((e) => console.error('[cron] rapport', e));
  return NextResponse.json({ ok: true, summary: run.summary, health: run.health_score });
}
