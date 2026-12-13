import 'server-only';
import { store } from './store';
import { siteUrl } from './settings';
import { sha256 } from './security';
import { coverSrc, shopLogoSrc } from './media';
import type { IssueKind, IssueSeverity, MonitorRun, SiteIssue } from './types';
import { aiEnabled, askClaude, chatClaude } from './ai';

export { aiEnabled };

/* ==========================================================================
   Assistant IA de surveillance d'OPALIS
   1. Capture  : erreurs JavaScript des visiteurs, images cassées, erreurs serveur (instrumentation.ts).
   2. Diagnostic périodique : pages clés testées (statut, lenteur, écran d'erreur), cohérence des données.
   3. Correction automatique SANS RISQUE : images cassées remplacées par la couverture générée,
      boosts expirés clôturés, liens Facebook invalides retirés… Tout est journalisé et réversible.
   4. Analyse IA (si ANTHROPIC_API_KEY est défini) : cause probable, correctif proposé, améliorations.
   5. Notification de l'administrateur (tableau de bord + e-mail) quand il y a du nouveau.
   Le code du site n'est jamais réécrit automatiquement en production : l'IA propose le correctif,
   l'administrateur (ou son développeur) le valide. C'est ce qui évite qu'une « réparation » casse le site.
   ========================================================================== */

const SEV_WEIGHT: Record<IssueSeverity, number> = { critical: 25, high: 10, medium: 4, low: 1, info: 0 };
const now = () => new Date().toISOString();

/** Empreinte stable : même problème → même ligne (les identifiants et nombres sont neutralisés). */
function fingerprint(kind: string, title: string, path: string | null) {
  const norm = (s: string) => s.toLowerCase().replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/g, ':id').replace(/\d+/g, '#').replace(/\s+/g, ' ').slice(0, 300);
  return sha256(`${kind}|${norm(title)}|${norm((path ?? '').split('?')[0])}`).slice(0, 40);
}

export interface IssueInput {
  kind: IssueKind; severity: IssueSeverity; source: SiteIssue['source']; title: string; message?: string; path?: string | null; detail?: unknown;
  /** Clé d'empreinte explicite (sinon calculée depuis le titre et le chemin) */
  key?: string; status?: SiteIssue['status']; resolution?: string | null;
}

/** Enregistre (ou incrémente) un problème. Ne lève jamais d'erreur : la surveillance ne doit pas casser le site. */
export async function recordIssue(i: IssueInput): Promise<SiteIssue | null> {
  try {
    const fp = i.key ? sha256(i.key).slice(0, 40) : fingerprint(i.kind, i.title, i.path ?? null);
    const s = store();
    const existing = await s.findOne('site_issues', { fingerprint: fp });
    const t = now();
    if (existing) {
      if (existing.status === 'ignored') return existing;
      // Un problème corrigé qui revient est rouvert (régression) — sauf s'il vient d'être corrigé automatiquement
      const reopen = (existing.status === 'fixed' || existing.status === 'auto_fixed') && i.status !== 'auto_fixed';
      const [u] = await s.update('site_issues', { eq: { id: existing.id } }, {
        occurrences: existing.occurrences + 1, last_seen: t, message: (i.message ?? existing.message).slice(0, 4000),
        detail: i.detail ?? existing.detail, severity: i.severity,
        ...(reopen ? { status: 'open', resolution: 'Réapparu après correction (régression).', notified: false } : {}),
        ...(i.status ? { status: i.status, resolution: i.resolution ?? existing.resolution, notified: false } : {}),
      });
      return u ?? existing;
    }
    return await s.insert('site_issues', {
      fingerprint: fp, kind: i.kind, severity: i.severity, source: i.source, title: i.title.slice(0, 200), message: (i.message ?? '').slice(0, 4000),
      path: i.path?.slice(0, 300) ?? null, detail: i.detail ?? null, occurrences: 1, status: i.status ?? 'open', resolution: i.resolution ?? null,
      ai_diagnosis: null, ai_fix: null, notified: false, first_seen: t, last_seen: t,
    });
  } catch (e) {
    console.error('[monitor] recordIssue', e);
    return null;
  }
}

/* ── Rapports envoyés par les navigateurs ── */
const NOISE = /ResizeObserver loop|Script error\.?$|chrome-extension:|moz-extension:|safari-extension:|Non-Error promise rejection|AbortError|Load failed|NetworkError when attempting|Failed to fetch|ChunkLoadError|Loading chunk/i;
export async function recordClientReport(r: { kind: string; message: string; stack?: string; path?: string; src?: string; ua?: string }) {
  const msg = (r.message || '').slice(0, 1000);
  if (!msg || NOISE.test(msg) || NOISE.test(r.stack ?? '')) return null;
  if (r.kind === 'broken_image') {
    return recordIssue({ kind: 'broken_image', severity: 'medium', source: 'client', title: 'Image qui ne s’affiche pas', message: msg, path: r.path, detail: { src: r.src?.slice(0, 500), ua: r.ua?.slice(0, 200) }, key: `img|${(r.src ?? '').split('?')[0]}` });
  }
  const boundary = r.kind === 'error_boundary';
  return recordIssue({
    kind: 'js_error', severity: boundary ? 'high' : 'medium', source: 'client',
    title: boundary ? `Page en erreur : ${msg.slice(0, 120)}` : `Erreur JavaScript : ${msg.slice(0, 120)}`,
    message: msg, path: r.path, detail: { stack: r.stack?.slice(0, 3000), ua: r.ua?.slice(0, 200) },
  });
}

/* ── Diagnostic complet ── */
async function check(path: string, timeoutMs = 15000) {
  const started = Date.now();
  try {
    const res = await fetch(`${siteUrl()}${path}`, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(timeoutMs), headers: { 'user-agent': 'OPALIS-Monitor/1.0', 'x-opalis-monitor': '1' } });
    const isHtml = (res.headers.get('content-type') ?? '').includes('text/html');
    const body = isHtml && res.status < 400 ? await res.text() : '';
    return { status: res.status, ms: Date.now() - started, errorScreen: /Un imprévu est survenu|Application error: a (?:client|server)-side exception/i.test(body), contentType: res.headers.get('content-type') ?? '' };
  } catch (e) {
    return { status: 0, ms: Date.now() - started, errorScreen: false, contentType: '', error: (e as Error).name === 'TimeoutError' ? 'Délai dépassé' : (e as Error).message };
  }
}

async function imageOk(src: string) {
  const url = src.startsWith('http') ? src : `${siteUrl()}${src}`;
  try {
    const res = await fetch(url, { method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'OPALIS-Monitor/1.0', range: 'bytes=0-1023' } });
    const type = res.headers.get('content-type') ?? '';
    await res.body?.cancel().catch(() => {});
    // On ne corrige QUE si l'image a clairement disparu (404/410) ou si l'adresse renvoie autre chose qu'une image.
    // 401/403/5xx (protection Vercel, panne passagère…) : incertain, on ne touche à rien.
    if (res.status === 404 || res.status === 410) return false;
    if (res.ok || res.status === 206) return /^image\//.test(type) || type === '' ? true : !/text\/html/.test(type);
    return null;
  } catch { return null; }
}

export async function runHealthScan(trigger: MonitorRun['trigger'] = 'admin') {
  const started = Date.now();
  const s = store();
  const seen = new Set<string>();
  let pages = 0, found = 0, fixed = 0;
  const note = async (i: IssueInput) => { const r = await recordIssue(i); if (r) { seen.add(r.id); found++; if (i.status === 'auto_fixed') fixed++; } };

  // 1. Pages clés + un échantillon de fiches produits et de boutiques
  const [{ rows: products }, { rows: sellers }] = await Promise.all([
    s.list('products', { eq: { status: 'published' }, order: { column: 'updated_at', ascending: false }, limit: 60 }),
    s.list('sellers', { eq: { status: 'approved' }, order: { column: 'updated_at', ascending: false }, limit: 40 }),
  ]);
  const paths = ['/', '/boutique', '/formations', '/services', '/vendeurs', '/reseaux', '/devenir-vendeur', '/a-propos', '/contact', '/connexion',
    ...products.slice(0, 6).map((p) => `/produit/${p.slug}`), ...sellers.slice(0, 3).map((x) => `/vendeurs/${x.slug}`), ...sellers.slice(0, 2).map((x) => `/s/${x.slug}`)];
  const results = await Promise.all(paths.map(async (p) => ({ p, r: await check(p) })));
  for (const { p, r } of results) {
    pages++;
    const recheck = { repair: { action: 'recheck_page', target: p, label: 'Retester la page' } };
    if (r.status === 0) await note({ kind: 'page_error', severity: p === '/' ? 'critical' : 'high', source: 'scan', title: `Page injoignable : ${p}`, message: r.error ?? 'Aucune réponse', path: p, key: `page|${p}`, detail: recheck });
    else if (r.status >= 500) await note({ kind: 'page_error', severity: p === '/' || p === '/boutique' ? 'critical' : 'high', source: 'scan', title: `Erreur serveur ${r.status} sur ${p}`, message: `La page répond ${r.status}.`, path: p, key: `page|${p}`, detail: recheck });
    else if (r.status === 404) await note({ kind: 'page_error', severity: 'high', source: 'scan', title: `Page introuvable : ${p}`, message: 'La page renvoie 404 alors qu’elle devrait exister.', path: p, key: `page|${p}`, detail: recheck });
    else if (r.errorScreen) await note({ kind: 'page_error', severity: 'high', source: 'scan', title: `Écran d’erreur affiché sur ${p}`, message: 'La page charge mais affiche l’écran « Un imprévu est survenu ».', path: p, key: `page|${p}`, detail: recheck });
    else if (r.ms > 5000) await note({ kind: 'slow_page', severity: r.ms > 10000 ? 'high' : 'medium', source: 'scan', title: `Page lente : ${p}`, message: `Temps de réponse : ${(r.ms / 1000).toFixed(1)} s (objectif < 2 s).`, path: p, key: `slow|${p}`, detail: { ms: r.ms } });
  }

  // 2. Images cassées → correction automatique : on revient à la couverture générée (toujours affichable).
  //    Sécurité : il faut DEUX diagnostics consécutifs en échec avant de retirer une image (évite les fausses alertes passagères).
  const confirmedBroken = async (key: string) => {
    const prev = await s.findOne('site_issues', { fingerprint: sha256(key).slice(0, 40) });
    return prev?.status === 'open';
  };
  for (const p of products.filter((x) => x.cover_image).slice(0, 30)) {
    if ((await imageOk(coverSrc(p)!)) !== false) continue;
    const key = `cover|${p.id}|${p.cover_image}`;
    if (await confirmedBroken(key)) {
      await s.update('products', { eq: { id: p.id } }, { cover_image: null });
      await note({ kind: 'broken_image', severity: 'medium', source: 'scan', title: `Couverture cassée : ${p.title}`, path: `/produit/${p.slug}`, key,
        message: 'L’image de couverture ne se chargeait plus. Remplacée automatiquement par la couverture générée OPALIS.', status: 'auto_fixed', resolution: `Ancienne image retirée (${String(p.cover_image).slice(0, 120)}). Le vendeur peut en remettre une.`, detail: { old: p.cover_image } });
    } else await note({ kind: 'broken_image', severity: 'medium', source: 'scan', title: `Couverture cassée : ${p.title}`, path: `/produit/${p.slug}`, key,
      message: 'L’image de couverture ne se charge pas. Si c’est toujours le cas au prochain diagnostic, elle sera remplacée automatiquement par la couverture générée.' });
  }
  for (const x of sellers.filter((v) => v.logo).slice(0, 20)) {
    if ((await imageOk(shopLogoSrc(x)!)) !== false) continue;
    const key = `logo|${x.id}|${x.logo}`;
    if (await confirmedBroken(key)) {
      await s.update('sellers', { eq: { id: x.id } }, { logo: null });
      await note({ kind: 'broken_image', severity: 'low', source: 'scan', title: `Photo de boutique cassée : ${x.shop_name}`, path: `/vendeurs/${x.slug}`, key,
        message: 'La photo de profil ne se chargeait plus : remplacée par l’initiale de la boutique.', status: 'auto_fixed', resolution: 'Photo retirée, le vendeur peut en ajouter une nouvelle.' });
    } else await note({ kind: 'broken_image', severity: 'low', source: 'scan', title: `Photo de boutique cassée : ${x.shop_name}`, path: `/vendeurs/${x.slug}`, key,
      message: 'La photo de profil ne se charge pas. Elle sera remplacée automatiquement si le problème persiste au prochain diagnostic.' });
  }

  // 3. Cohérence des données (corrections sans risque)
  const t = now();
  const { rows: staleBoosts } = await s.list('boosts', { eq: { status: 'active' }, lte: { ends_at: t }, limit: 200 });
  if (staleBoosts.length) {
    for (const b of staleBoosts) await s.update('boosts', { eq: { id: b.id, status: 'active' } }, { status: 'expired' });
    await note({ kind: 'data', severity: 'low', source: 'scan', title: 'Boosts terminés non clôturés', key: `stale-boosts|${t.slice(0, 10)}`, message: `${staleBoosts.length} boost(s) arrivés à échéance ont été clôturés.`, status: 'auto_fixed', resolution: 'Statut passé à « Terminé ».' });
  }
  const { normalizeFacebookUrl } = await import('./facebook');
  for (const x of sellers.filter((v) => v.facebook_page_url)) {
    const n = normalizeFacebookUrl(x.facebook_page_url!);
    if (!n) {
      await s.update('sellers', { eq: { id: x.id } }, { facebook_page_url: null });
      await note({ kind: 'data', severity: 'low', source: 'scan', title: `Lien Facebook invalide : ${x.shop_name}`, key: `fb|${x.id}`, message: 'Le lien ne pointait pas vers une page Facebook : retiré pour éviter un cadre vide sur la boutique.', status: 'auto_fixed', resolution: `Ancien lien : ${x.facebook_page_url}` });
    } else if (n !== x.facebook_page_url) await s.update('sellers', { eq: { id: x.id } }, { facebook_page_url: n });
  }
  for (const p of products) {
    if (p.type !== 'service' && !p.file_path) {
      // Deuxième détection consécutive : retiré de la vente avant qu'un client ne paie pour rien.
      if (await confirmedBroken(`nofile|${p.id}`)) {
        const msg = await (await import('./monitor-repairs')).runRepair({ action: 'unpublish_product', target: p.id, label: '' }).catch((e) => (e as Error).message);
        await note({ kind: 'data', severity: 'high', source: 'scan', title: `Produit en vente sans fichier : ${p.title}`, path: `/produit/${p.slug}`, key: `nofile|${p.id}`, message: 'Un acheteur aurait payé sans pouvoir ouvrir son contenu.', status: 'auto_fixed', resolution: msg });
      } else await note({ kind: 'data', severity: 'high', source: 'scan', title: `Produit en vente sans fichier : ${p.title}`, path: `/produit/${p.slug}`, key: `nofile|${p.id}`, message: 'Un acheteur paierait sans pouvoir ouvrir son contenu. S’il manque toujours au prochain contrôle, le produit sera mis en brouillon automatiquement.', detail: { repair: { action: 'unpublish_product', target: p.id, label: 'Mettre le produit en brouillon' } } });
    }
    if (!p.description || p.description.length < 60)
      await note({ kind: 'improvement', severity: 'low', source: 'scan', title: `Description trop courte : ${p.title}`, path: `/produit/${p.slug}`, key: `desc|${p.id}`, message: 'Une description détaillée (bénéfices, contenu, public visé) augmente nettement les ventes.' });
    if ((p.views ?? 0) >= 150 && p.sales_count === 0)
      await note({ kind: 'improvement', severity: 'info', source: 'scan', title: `Beaucoup de vues, aucune vente : ${p.title}`, path: `/produit/${p.slug}`, key: `conv|${p.id}`, message: `${p.views} vues sans achat : revoir le prix, la couverture, l’aperçu gratuit ou les avis.` });
  }
  // Clients sans réponse depuis plus de 48 h
  const { rows: waiting } = await s.list('conversations', { gte: { seller_unread: 1 }, lte: { last_message_at: new Date(Date.now() - 48 * 3_600_000).toISOString() }, limit: 100 });
  if (waiting.length) await note({ kind: 'improvement', severity: 'medium', source: 'scan', title: 'Clients sans réponse depuis plus de 48 h', key: 'unanswered', message: `${waiting.length} conversation(s) attendent une réponse d’un vendeur. Pensez à relancer les boutiques concernées.`, detail: { sellers: [...new Set(waiting.map((c) => c.seller_id))] } });

  // 3 bis. Contrôles approfondis : configuration, paiements, accès clients, notes, abonnements, retraits, réseaux sociaux
  await (await import('./monitor-repairs')).deepChecks(note).catch((e) => recordIssue({ kind: 'server_error', severity: 'medium', source: 'server', title: 'Contrôles approfondis interrompus', message: String((e as Error).message ?? e), key: 'deepchecks-error' }));

  // 3 ter. Audit de sécurité (comptes, attaques, paiements, retraits, fichiers, arnaques)
  await (await import('./security-audit')).securityAudit(note).catch((e) => recordIssue({ kind: 'server_error', severity: 'medium', source: 'server', title: 'Audit de sécurité interrompu', message: String((e as Error).message ?? e), key: 'security-audit-error' }));

  // 4. Ce que ce diagnostic ne revoit plus est marqué « corrigé »
  const { rows: openScan } = await s.list('site_issues', { eq: { status: 'open', source: 'scan' }, limit: 500 });
  for (const i of openScan) if (!seen.has(i.id)) await s.update('site_issues', { eq: { id: i.id, status: 'open' } }, { status: 'fixed', resolution: `Plus détecté lors du diagnostic du ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Lagos' })}.` });
  // Erreurs navigateur/serveur silencieuses depuis 7 jours → considérées comme résolues
  const { rows: openRuntime } = await s.list('site_issues', { eq: { status: 'open' }, in: { source: ['client', 'server'] }, lte: { last_seen: new Date(Date.now() - 7 * 86_400_000).toISOString() }, limit: 200 });
  for (const i of openRuntime) await s.update('site_issues', { eq: { id: i.id } }, { status: 'fixed', resolution: 'Aucune nouvelle occurrence depuis 7 jours.' });

  // 5. Analyse IA puis score et notification
  const ai = await analyzeWithAI().catch((e) => { console.error('[monitor] IA', e); return false; });
  const score = await healthScore();
  const summary = `${pages} pages testées · ${found} point(s) relevé(s) · ${fixed} correction(s) automatique(s) · santé ${score}/100`;
  const run = await s.insert('monitor_runs', { trigger, pages_checked: pages, issues_found: found, auto_fixed: fixed, health_score: score, summary, ai_used: ai, duration_ms: Date.now() - started });
  await notifyAdmins().catch((e) => console.error('[monitor] notification', e));
  return run;
}

export async function healthScore() {
  const { rows } = await store().list('site_issues', { eq: { status: 'open' }, limit: 500 });
  return Math.max(0, 100 - rows.reduce((t, i) => t + SEV_WEIGHT[i.severity], 0));
}

/* ── Analyse par l'IA (Claude) ── */
const CONTEXT = `Site : OPALIS, place de marché de produits numériques (ebooks, formations vidéo, documents, services) au Bénin.
Stack : Next.js 15 (App Router) + React 19 + TypeScript + Tailwind, hébergé sur Vercel, base PostgreSQL Supabase, paiement Mobile Money SaaSPay.
Dossiers : src/app/(site) pages publiques, src/app/vendeur espace vendeur, src/app/compte espace client, src/app/admin back-office, src/lib logique métier (payments.ts paiement SaaSPay, boosts.ts, social-pages.ts, marketplace.ts portefeuille vendeurs, emails.ts), src/components composants.
Données : PostgreSQL (schéma opalis) accédé par src/lib/store (list/get/insert/update/remove).
Réparations que l'administrateur peut déclencher en un clic depuis l'assistant : vérifier un paiement auprès de SaaSPay, rendre l'accès aux produits d'une commande payée, mettre un produit sans fichier en brouillon, recalculer une note, clôturer un abonnement Pro expiré, retirer un lien de réseau social invalide, retester une page, bloquer/débloquer une adresse IP, retenir/libérer un retrait, déconnecter un compte de tous ses appareils.
Sécurité en place : double authentification (code à 6 chiffres) disponible pour tous les comptes, verrouillage 15 min après 6 mauvais mots de passe, blocage IP 24 h après 20 échecs/heure, alerte e-mail quand un administrateur se connecte depuis une nouvelle adresse, retraits suspects retenus automatiquement, en-têtes HTTPS stricts, base protégée par RLS. Page d'administration : /admin/securite. Contrôle complet automatique chaque nuit à minuit (heure du Bénin).
Règles absolues : ne jamais créditer un portefeuille ni confirmer un paiement sans confirmation de SaaSPay ; ne jamais déclencher ni libérer un retrait de toi-même ; ne jamais demander ni afficher un mot de passe ou une clé secrète.`;

function parseJsonArray(text: string): unknown[] {
  const m = text.match(/\[[\s\S]*\]/);
  if (!m) return [];
  try { const v = JSON.parse(m[0]); return Array.isArray(v) ? v : []; } catch { return []; }
}

/** Diagnostique les problèmes ouverts encore non analysés, puis propose des améliorations. */
export async function analyzeWithAI(opts: { force?: string } = {}) {
  if (!aiEnabled()) { await ruleBasedDiagnosis(); return false; }
  const s = store();
  const { rows: open } = await s.list('site_issues', { eq: { status: 'open' }, order: { column: 'last_seen', ascending: false }, limit: 60 });
  const todo = open.filter((i) => i.kind !== 'improvement' && (!i.ai_diagnosis || i.id === opts.force)).slice(0, 15);
  if (todo.length) {
    const list = todo.map((i, n) => ({ n, type: i.kind, gravite: i.severity, titre: i.title, page: i.path, message: i.message.slice(0, 800), occurrences: i.occurrences, premiere_fois: i.first_seen, derniere_fois: i.last_seen, details: JSON.stringify(i.detail ?? {}).slice(0, 2500) }));
    const text = await askClaude(`${CONTEXT}

Tu es l'ingénieur de maintenance senior de ce site. Voici des problèmes détectés automatiquement. Pour chacun, donne en français simple :
- "diagnostic" : la cause la plus probable, en t'appuyant sur la pile d'appel et les détails (2-4 phrases, compréhensibles par un non-développeur) ;
- "correctif" : les étapes numérotées pour corriger. Si une réparation en un clic listée ci-dessus s'applique, cite-la en premier. Si c'est du code, indique le fichier probable et la modification exacte (extrait de code avant/après). Si c'est un réglage, indique où le changer (Vercel, administration) ;
- "gravite" : critical | high | medium | low (réévalue si besoin : une panne de paiement ou d'accès aux achats est au moins high).
Réponds UNIQUEMENT par un tableau JSON valide : [{"n":0,"diagnostic":"…","correctif":"…","gravite":"…"}].

Problèmes :
${JSON.stringify(list, null, 1)}`, 6000);
    for (const r of parseJsonArray(text) as { n?: number; diagnostic?: string; correctif?: string; gravite?: string }[]) {
      const issue = typeof r.n === 'number' ? todo[r.n] : undefined;
      if (!issue) continue;
      const sev = (['critical', 'high', 'medium', 'low'] as const).find((x) => x === r.gravite);
      await s.update('site_issues', { eq: { id: issue.id } }, { ai_diagnosis: String(r.diagnostic ?? '').slice(0, 2000) || null, ai_fix: String(r.correctif ?? '').slice(0, 3000) || null, ...(sev ? { severity: sev } : {}) });
    }
  }
  await suggestImprovements();
  return true;
}

/** L'IA anticipe : à partir des chiffres du site, elle propose les améliorations les plus utiles (au plus une fois par jour). */
async function suggestImprovements() {
  const s = store();
  const { rows: last } = await s.list('site_issues', { eq: { source: 'ai', kind: 'improvement' }, order: { column: 'created_at', ascending: false }, limit: 1 });
  if (last[0] && Date.now() - new Date(last[0].created_at).getTime() < 20 * 3_600_000) return;
  const [{ count: products }, { count: sellers }, { count: orders }, { rows: top }, { rows: recentIssues }, { count: convs }] = await Promise.all([
    s.list('products', { eq: { status: 'published' }, limit: 1 }), s.list('sellers', { eq: { status: 'approved' }, limit: 1 }),
    s.list('orders', { eq: { status: 'paid' }, limit: 1 }), s.list('products', { eq: { status: 'published' }, order: { column: 'views', ascending: false }, limit: 15 }),
    s.list('site_issues', { order: { column: 'last_seen', ascending: false }, limit: 25 }), s.list('conversations', { limit: 1 }),
  ]);
  const stats = { produits_en_ligne: products, vendeurs: sellers, commandes_payees: orders, conversations: convs,
    produits_les_plus_vus: top.map((p) => ({ titre: p.title, type: p.type, prix: p.price, vues: p.views, ventes: p.sales_count, note: p.rating, a_couverture: Boolean(p.cover_image), aperçu: Boolean(p.preview_path) })),
    problemes_recents: recentIssues.map((i) => `${i.status} · ${i.severity} · ${i.title}`) };
  const text = await askClaude(`${CONTEXT}

Voici l'état actuel du site. Anticipe : propose 3 à 5 améliorations concrètes et prioritaires (conversion, affichage mobile, confiance des acheteurs, performance, prévention de pannes).
Réponds UNIQUEMENT par un tableau JSON : [{"titre":"…","pourquoi":"…","comment":"…","impact":"high|medium|low"}].

Données :
${JSON.stringify(stats, null, 1)}`, 2000);
  const day = new Date().toISOString().slice(0, 10);
  for (const r of (parseJsonArray(text) as { titre?: string; pourquoi?: string; comment?: string; impact?: string }[]).slice(0, 5)) {
    if (!r.titre) continue;
    await recordIssue({ kind: 'improvement', severity: r.impact === 'high' ? 'medium' : 'info', source: 'ai', title: `Amélioration : ${String(r.titre).slice(0, 150)}`, message: String(r.pourquoi ?? '').slice(0, 1500), key: `ai-improve|${day}|${r.titre}` })
      .then((i) => i && store().update('site_issues', { eq: { id: i.id } }, { ai_fix: String(r.comment ?? '').slice(0, 3000) || null }));
  }
}

/** Sans clé IA : explications prêtes à l'emploi selon le type de problème. */
async function ruleBasedDiagnosis() {
  const RULES: Partial<Record<IssueKind, [string, string]>> = {
    js_error: ['Un script plante dans le navigateur de certains visiteurs (souvent une donnée manquante ou un navigateur ancien).', 'Ouvrez la page indiquée, console du navigateur (F12) : la pile d’appel « stack » dans le détail montre le fichier à corriger.'],
    server_error: ['Le serveur a rencontré une exception en préparant la page (base de données, donnée inattendue, variable d’environnement manquante).', 'Consultez Vercel → Logs à l’heure indiquée, puis corrigez le fichier mentionné dans la pile d’appel.'],
    page_error: ['La page ne répond pas correctement : erreur serveur, page supprimée ou lien cassé.', 'Ouvrez la page ; si elle est en erreur, vérifiez les logs Vercel et le dernier déploiement (bouton « Instant Rollback » pour revenir en arrière).'],
    slow_page: ['La page met trop de temps à répondre : trop de requêtes à la base, images lourdes ou démarrage à froid du serveur.', 'Réduisez le nombre de produits chargés, compressez les images et vérifiez la région de la base (proche de cdg1).'],
    broken_image: ['L’image a été supprimée ou son adresse a changé.', 'Ré-envoyez l’image depuis l’espace vendeur ou le back-office.'],
    data: ['Incohérence dans les données du catalogue.', 'Utilisez le bouton de réparation s’il est proposé, sinon ouvrez l’élément concerné dans le back-office et complétez-le.'],
    config: ['Un réglage nécessaire au bon fonctionnement du site est absent ou incomplet.', '1. Ouvrez Vercel → projet opalis → Settings → Environment Variables (ou la page indiquée de l’administration).\n2. Ajoutez la valeur manquante.\n3. Redéployez le site pour qu’elle soit prise en compte.'],
    security: ['Point de sécurité détecté par l’audit (compte, attaque, paiement, retrait, fichier ou contenu suspect).', '1. Lisez le détail : s’il y a un bouton de réparation (bloquer l’adresse, retenir le retrait, déconnecter le compte…), utilisez-le.\n2. Ouvrez Administration → Sécurité pour voir le journal des événements.\n3. En cas de doute sur un compte, déconnectez-le partout et demandez au titulaire d’activer la double authentification.'],
    payment: ['Une commande ou un paiement est dans un état inattendu (confirmation SaaSPay non reçue, accès non livré, retrait en attente).', '1. Utilisez le bouton de réparation proposé : il interroge SaaSPay et ne livre que si le paiement est confirmé.\n2. Pour un retrait, traitez-le dans Administration → Retraits.'],
  };
  const { rows } = await store().list('site_issues', { eq: { status: 'open' }, limit: 100 });
  for (const i of rows) {
    const r = RULES[i.kind];
    if (r && !i.ai_diagnosis) await store().update('site_issues', { eq: { id: i.id } }, { ai_diagnosis: r[0], ai_fix: r[1] });
  }
}

/* ── Conversation avec l'assistant (questions de l'administrateur) ── */
async function siteContext() {
  const s = store();
  const day = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [{ rows: open }, { rows: runs }, { count: paid7 }, { count: pending7 }, { count: failed7 }, { rows: wd }, score, config] = await Promise.all([
    s.list('site_issues', { eq: { status: 'open' }, order: { column: 'last_seen', ascending: false }, limit: 40 }),
    s.list('monitor_runs', { order: { column: 'created_at', ascending: false }, limit: 3 }),
    s.list('orders', { eq: { payment_status: 'paid' }, gte: { created_at: day }, limit: 1 }),
    s.list('orders', { eq: { status: 'pending_payment' }, gte: { created_at: day }, limit: 1 }),
    s.list('orders', { eq: { status: 'failed' }, gte: { created_at: day }, limit: 1 }),
    s.list('withdrawals', { in: { status: ['requested', 'processing'] }, limit: 50 }),
    healthScore(), (await import('./monitor-repairs')).configStatus(),
  ]);
  const sec = await (await import('./security-audit')).securityScore();
  const [{ count: fails24 }, { rows: blocks }] = await Promise.all([
    s.list('security_events', { eq: { kind: 'login_fail' }, gte: { created_at: new Date(Date.now() - 86_400_000).toISOString() }, limit: 1 }),
    s.list('ip_blocks', { limit: 50 }),
  ]);
  return {
    sante: `${score}/100`,
    securite: { score: `${sec.score}/100`, points_ouverts: sec.open.map((i) => `${i.severity} · ${i.title}`), echecs_connexion_24h: fails24, adresses_ip_bloquees: blocks.map((b) => `${b.ip} (${b.reason})`) },
    configuration: config.map((c) => `${c.ok ? 'OK' : 'À FAIRE'} · ${c.label} : ${c.detail}`),
    sept_derniers_jours: { commandes_payees: paid7, commandes_en_attente: pending7, paiements_echoues: failed7 },
    retraits_en_attente: wd.length,
    derniers_diagnostics: runs.map((r) => `${r.created_at} · ${r.summary}`),
    problemes_ouverts: open.map((i) => ({ gravite: i.severity, type: i.kind, titre: i.title, page: i.path, message: i.message.slice(0, 300), occurrences: i.occurrences, diagnostic: i.ai_diagnosis?.slice(0, 400), details: JSON.stringify(i.detail ?? {}).slice(0, 600) })),
  };
}

export async function askAssistant(history: { role: 'user' | 'assistant'; content: string }[]) {
  const msgs = history.filter((m) => m.content.trim()).slice(-12).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') throw new Error('Posez une question.');
  const ctx = await siteContext();
  if (!aiEnabled()) {
    const todo = ctx.configuration.filter((c) => c.startsWith('À FAIRE'));
    return [
      'L’analyse par l’IA n’est pas encore activée (variable ANTHROPIC_API_KEY absente dans Vercel). Voici l’état du site d’après mes contrôles :',
      `• Santé : ${ctx.sante}`,
      `• Problèmes ouverts : ${ctx.problemes_ouverts.length}${ctx.problemes_ouverts.length ? ` (le plus important : ${ctx.problemes_ouverts[0].titre})` : ''}`,
      `• 7 derniers jours : ${ctx.sept_derniers_jours.commandes_payees} commande(s) payée(s), ${ctx.sept_derniers_jours.commandes_en_attente} en attente, ${ctx.sept_derniers_jours.paiements_echoues} échouée(s)`,
      ...(todo.length ? ['• Réglages à faire :', ...todo.map((c) => `   – ${c.replace('À FAIRE · ', '')}`)] : []),
    ].join('\n');
  }
  const system = `${CONTEXT}

Tu es l'assistant de maintenance d'OPALIS et tu réponds à l'administrateur du site (non développeur) en français simple et direct.
Appuie-toi sur l'état réel du site ci-dessous. Quand un problème a une réparation en un clic, dis-le et nomme le bouton. Quand c'est du code, donne le fichier et la modification exacte.
Si l'information ne figure pas dans l'état du site, dis-le franchement au lieu d'inventer. Ne promets jamais une action que tu n'as pas faite.

État du site au ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Lagos' })} :
${JSON.stringify(ctx, null, 1).slice(0, 24000)}`;
  return chatClaude(msgs, system, 2500);
}

/* ── Notifications de l'administrateur ── */
export async function notifyAdmins() {
  const s = store();
  const { rows: fresh } = await s.list('site_issues', { eq: { notified: false }, in: { status: ['open', 'auto_fixed'] }, limit: 100 });
  const important = fresh.filter((i) => i.status === 'auto_fixed' || ['critical', 'high', 'medium'].includes(i.severity) || i.source === 'ai');
  if (!important.length) return;
  const problems = important.filter((i) => i.status === 'open' && i.kind !== 'improvement');
  const fixes = important.filter((i) => i.status === 'auto_fixed');
  const ideas = important.filter((i) => i.kind === 'improvement');
  const title = problems.some((i) => i.severity === 'critical') ? 'Problème critique détecté sur le site' : problems.length ? `${problems.length} problème(s) détecté(s) sur le site` : fixes.length ? `${fixes.length} correction(s) automatique(s)` : 'Nouvelles idées d’amélioration';
  const body = [problems.length && `${problems.length} problème(s) à traiter`, fixes.length && `${fixes.length} corrigé(s) automatiquement`, ideas.length && `${ideas.length} amélioration(s) proposée(s)`].filter(Boolean).join(' · ');
  const { rows: admins } = await s.list('users', { in: { role: ['admin', 'superadmin'] }, limit: 20 });
  for (const a of admins) await s.insert('notifications', { user_id: a.id, title: `Assistant IA : ${title}`, body, link: '/admin/ia', read: false }).catch(() => {});
  // E-mail : seulement s'il y a un vrai problème ou une correction (pas pour de simples idées)
  if (problems.length || fixes.length) {
    const { sendSimpleEmail } = await import('./emails');
    const { getSettings } = await import('./settings');
    const to = process.env.ADMIN_NOTIFICATION_EMAIL || (await getSettings()).contact_email;
    const lines = [...problems.slice(0, 8).map((i) => `• [${i.severity}] ${i.title}`), ...fixes.slice(0, 5).map((i) => `• [corrigé] ${i.title}`)].join('\n');
    if (to) await sendSimpleEmail(to, `OPALIS — ${title}`, title, `${body}\n\n${lines}`, 'admin_monitor', { label: 'Ouvrir l’assistant IA', href: `${siteUrl()}/admin/ia` }).catch(() => {});
  }
  for (const i of important) await s.update('site_issues', { eq: { id: i.id } }, { notified: true });
}

/** Lance un diagnostic si le dernier date de plus de `hours` heures (appelé discrètement quand l'admin navigue). */
export async function scanIfStale(hours = 6) {
  const { rows } = await store().list('monitor_runs', { order: { column: 'created_at', ascending: false }, limit: 1 });
  if (rows[0] && Date.now() - new Date(rows[0].created_at).getTime() < hours * 3_600_000) return null;
  return runHealthScan('auto');
}

/** Rapport de minuit : envoyé à chaque administrateur après le contrôle complet de la nuit. */
export async function nightlyReport(run: MonitorRun) {
  const s = store();
  const since = new Date(Date.now() - 24 * 3_600_000).toISOString();
  const { securityScore } = await import('./security-audit');
  const [sec, { rows: fixed }, { rows: open }, { count: blocked }] = await Promise.all([
    securityScore(),
    s.list('site_issues', { eq: { status: 'auto_fixed' }, gte: { last_seen: since }, limit: 200 }),
    s.list('site_issues', { eq: { status: 'open' }, in: { severity: ['critical', 'high'] }, limit: 100 }),
    s.list('ip_blocks', { limit: 1 }),
  ]);
  const title = `Rapport de minuit : santé ${run.health_score}/100, sécurité ${sec.score}/100`;
  const body = [
    fixed.length ? `${fixed.length} problème(s) corrigé(s) automatiquement cette nuit` : 'Aucune correction nécessaire',
    open.length ? `${open.length} point(s) important(s) à traiter` : 'rien d’urgent à traiter',
    blocked ? `${blocked} adresse(s) IP bloquée(s)` : null,
  ].filter(Boolean).join(', ') + '.';
  const { rows: admins } = await s.list('users', { in: { role: ['admin', 'superadmin'] }, limit: 20 });
  for (const a of admins) await s.insert('notifications', { user_id: a.id, title, body, link: open.length ? '/admin/ia' : '/admin/securite', read: false }).catch(() => {});
  const { sendSimpleEmail } = await import('./emails');
  const { getSettings } = await import('./settings');
  const to = process.env.ADMIN_NOTIFICATION_EMAIL || (await getSettings()).contact_email;
  const lines = [
    ...fixed.slice(0, 10).map((i) => `• [corrigé] ${i.title}${i.resolution ? ` : ${i.resolution}` : ''}`),
    ...open.slice(0, 10).map((i) => `• [à traiter, ${i.severity}] ${i.title}`),
  ].join('\n');
  if (to) await sendSimpleEmail(to, `OPALIS — ${title}`, title, `${body}\n\n${lines || 'Le site fonctionne normalement.'}\n\n${run.summary}`, 'admin_nightly', { label: 'Ouvrir l’assistant', href: `${siteUrl()}/admin/ia` }).catch(() => {});
}
