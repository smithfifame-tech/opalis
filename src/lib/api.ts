import { NextResponse } from 'next/server';
import { HttpError } from './security';

/** Enveloppe uniforme des routes API : erreurs métier → message clair, erreurs inattendues → 500 générique. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<unknown>) {
  return async (...args: A) => {
    try {
      const out = await fn(...args);
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error('[api]', e);
      return NextResponse.json({ error: 'Une erreur inattendue est survenue. Réessayez.' }, { status: 500 });
    }
  };
}

export async function readJson<T>(req: Request, maxBytes = 64 * 1024): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Requête trop volumineuse.');
  try { return JSON.parse(text) as T; } catch { throw new HttpError(400, 'Requête invalide.'); }
}

export const str = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
