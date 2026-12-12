/* Next.js : signale à l'assistant IA chaque erreur serveur (pages, API, actions). */
export async function register() {}

export async function onRequestError(err: unknown, request: { path: string; method: string }, context: { routerKind: string; routePath: string; routeType: string }) {
  // Forme recommandée par Next.js : le code Node n'est pas embarqué dans le runtime Edge
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      const e = err as Error & { digest?: string };
      // Redirections et 404 volontaires de Next.js : pas des erreurs
      if (/NEXT_REDIRECT|NEXT_NOT_FOUND|NEXT_HTTP_ERROR_FALLBACK/.test(`${e?.message ?? ''} ${e?.digest ?? ''}`)) return;
      const { recordIssue } = await import('./lib/monitor');
      await recordIssue({
        kind: 'server_error', severity: 'high', source: 'server',
        title: `Erreur serveur : ${(e?.message ?? String(err)).slice(0, 120)}`, message: e?.message ?? String(err),
        path: context.routePath || request.path.split('?')[0],
        detail: { method: request.method, route: context.routePath, type: context.routeType, digest: e?.digest, stack: e?.stack?.slice(0, 3000) },
      });
    } catch { /* jamais bloquant */ }
  }
}
