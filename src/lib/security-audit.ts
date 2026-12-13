import 'server-only';
import { store } from './store';
import { siteUrl } from './settings';
import { blockIp, logSecurity } from './guard';
import type { IssueSeverity, SiteIssue } from './types';

/* ==========================================================================
   Audit de sécurité de l'assistant IA (lancé chaque nuit à minuit et à la demande)
   Il contrôle : configuration et secrets, protection de la base, comptes administrateurs,
   attaques par force brute, intégrité des paiements et des portefeuilles, retraits suspects,
   fichiers dangereux, arnaques (paiement hors plateforme), en-têtes de sécurité du site.
   Corrections automatiques UNIQUEMENT protectrices et réversibles :
   bloquer une adresse IP 24 h, retenir un retrait suspect (jamais le payer), retirer de la vente un fichier dangereux.
   Aucun argent n'est jamais déplacé par l'audit.
   ========================================================================== */

type Note = (i: { kind: SiteIssue['kind']; severity: IssueSeverity; source: SiteIssue['source']; title: string; message?: string; path?: string | null; key: string; detail?: unknown; status?: SiteIssue['status']; resolution?: string | null }) => Promise<void>;

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
/** Date à partir de laquelle le mode test est interdit en production. */
const TEST_MODE_OFF_SINCE = '2026-12-14T00:00:00Z';
const DANGEROUS_FILE = /\.(exe|msi|bat|cmd|com|scr|ps1|vbs|js|jar|apk|dmg|sh|hta|lnk|dll|iso)$/i;
const OFF_PLATFORM = /(wa\.me\/|whatsapp\s*:?\s*\+?\d|pa(y|i)e[rz]?\s+(moi\s+)?directement|envoy(ez|er)\s+(l['’]argent|le\s+paiement|par\s+momo)|hors\s+(de\s+la\s+)?plateforme|transf[ée]rez?\s+sur\s+mon\s+num[ée]ro)/i;
const PHISHING = /(bit\.ly|tinyurl|cutt\.ly|t\.co\/|is\.gd|shorturl|grabify|iplogger)|(code\s+(de\s+)?(v[ée]rification|otp|confirmation)\s+re[çc]u)|(votre\s+mot\s+de\s+passe)/i;

async function holdWithdrawal(id: string, reason: string) {
  const done = await store().update('withdrawals', { eq: { id, status: 'requested' } }, { held_reason: reason.slice(0, 280) });
  if (done.length) await logSecurity('withdrawal_held', { detail: { id, reason } });
  return done.length > 0;
}

export async function securityAudit(note: Note) {
  const s = store();

  /* 1. Secrets et configuration */
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length < 12)
    await note({ kind: 'security', severity: 'medium', source: 'scan', key: 'sec|admin-password-env', title: 'Mot de passe initial administrateur trop court', message: 'La variable ADMIN_PASSWORD fait moins de 12 caractères. Remplacez-la dans Vercel par un mot de passe long, ou supprimez-la une fois votre compte créé.' });
  if (!process.env.CRON_SECRET)
    await note({ kind: 'security', severity: 'medium', source: 'scan', key: 'sec|cron-secret', title: 'Contrôle de minuit non protégé', message: 'CRON_SECRET est absente : le contrôle automatique de minuit ne peut pas s’exécuter.' });
  if (process.env.VERCEL_ENV === 'production') {
    const { getPaymentMode } = await import('./payments');
    if ((await getPaymentMode()) === 'test') await note({ kind: 'security', severity: 'critical', source: 'scan', key: 'sec|testmode', title: 'Mode test actif en production', message: 'Des commandes pourraient être livrées sans paiement réel. Le mode test doit rester désactivé.' });
  }

  /* 2. Protection de la base de données (RLS) */
  if (process.env.DATABASE_URL) {
    try {
      const { sql } = await import('./store/postgres');
      const rows = await sql()`select c.relname from pg_class c where c.relnamespace = (select oid from pg_namespace where nspname = ${process.env.DATABASE_SCHEMA || 'opalis'}) and c.relkind = 'r' and not c.relrowsecurity`;
      for (const r of rows as unknown as { relname: string }[])
        await note({ kind: 'security', severity: 'critical', source: 'scan', key: `sec|rls|${r.relname}`, title: `Table non protégée : ${r.relname}`, message: 'La sécurité par ligne (RLS) est désactivée sur cette table. Activez-la depuis Supabase (ALTER TABLE … ENABLE ROW LEVEL SECURITY).' });
    } catch (e) { console.error('[audit] rls', e); }
  }

  /* 3. Comptes administrateurs */
  const { rows: admins } = await s.list('users', { in: { role: ['admin', 'superadmin'] }, limit: 50 });
  for (const a of admins) {
    if (a.status === 'active' && !a.totp_enabled)
      await note({ kind: 'security', severity: 'high', source: 'scan', key: `sec|2fa|${a.id}`, path: '/compte/parametres', title: `Administrateur sans double authentification : ${a.name}`, message: `${a.email} peut se connecter avec son seul mot de passe. Activez la double authentification dans Mon compte → Paramètres.` });
    if (new Date(a.created_at).getTime() > Date.now() - 7 * 86_400_000)
      await note({ kind: 'security', severity: 'medium', source: 'scan', key: `sec|new-admin|${a.id}`, path: '/admin/administrateurs', title: `Nouvel administrateur : ${a.email}`, message: 'Compte administrateur créé ces 7 derniers jours. Vérifiez qu’il est légitime.', detail: { repair: { action: 'revoke_sessions', target: a.id, label: 'Déconnecter ce compte partout' } } });
  }
  const { rows: newIp } = await s.list('security_events', { eq: { kind: 'admin_login_new_ip' }, gte: { created_at: hoursAgo(24) }, limit: 20 });
  for (const e of newIp)
    await note({ kind: 'security', severity: 'high', source: 'scan', key: `sec|admin-ip|${e.id}`, path: '/admin/securite', title: `Connexion administrateur depuis une nouvelle adresse : ${e.email}`, message: `Adresse ${e.ip}. Si ce n’était pas vous, déconnectez ce compte et bloquez l’adresse.`, detail: { repair: { action: 'block_ip', target: e.ip ?? '', label: 'Bloquer cette adresse IP' } } });

  /* 4. Force brute et inscriptions en masse */
  const [{ rows: fails }, { rows: regs }] = await Promise.all([
    s.list('security_events', { eq: { kind: 'login_fail' }, gte: { created_at: hoursAgo(24) }, limit: 2000 }),
    s.list('security_events', { eq: { kind: 'register' }, gte: { created_at: hoursAgo(24) }, limit: 2000 }),
  ]);
  const count = <T extends { ip: string | null }>(rows: T[]) => rows.reduce((m, r) => (r.ip ? m.set(r.ip, (m.get(r.ip) ?? 0) + 1) : m), new Map<string, number>());
  const { ipBlock } = await import('./guard');
  for (const [ip, n] of count(fails)) {
    if (n < 20 || (await ipBlock(ip))) continue;
    await blockIp(ip, `${n} échecs de connexion en 24 h`, 24, 'audit');
    await note({ kind: 'security', severity: 'high', source: 'scan', key: `sec|bf|${ip}`, title: `Attaque par force brute bloquée (${ip})`, message: `${n} mots de passe erronés en 24 h depuis cette adresse.`, status: 'auto_fixed', resolution: 'Adresse IP bloquée 24 h.' });
  }
  if (fails.length >= 30) await note({ kind: 'security', severity: 'medium', source: 'scan', key: `sec|fails|${new Date().toISOString().slice(0, 10)}`, path: '/admin/securite', title: `${fails.length} échecs de connexion en 24 h`, message: `Comptes les plus visés : ${[...fails.reduce((m, f) => m.set(f.email ?? '?', (m.get(f.email ?? '?') ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([e, n]) => `${e} (${n})`).join(', ')}.` });
  for (const [ip, n] of count(regs)) {
    if (n < 10 || (await ipBlock(ip))) continue;
    await blockIp(ip, `${n} comptes créés en 24 h (faux comptes probables)`, 24, 'audit');
    await note({ kind: 'security', severity: 'medium', source: 'scan', key: `sec|regs|${ip}`, title: `Création de comptes en masse bloquée (${ip})`, message: `${n} inscriptions en 24 h depuis la même adresse.`, status: 'auto_fixed', resolution: 'Adresse IP bloquée 24 h.' });
  }

  /* 5. Intégrité des paiements */
  const { rows: recentPaid } = await s.list('orders', { eq: { payment_status: 'paid' }, gte: { created_at: hoursAgo(24 * 30) }, limit: 1000 });
  if (process.env.VERCEL_ENV === 'production')
    for (const o of recentPaid.filter((x) => x.is_test && x.created_at >= TEST_MODE_OFF_SINCE))
      await note({ kind: 'security', severity: 'critical', source: 'scan', key: `sec|testorder|${o.id}`, path: '/admin/commandes', title: `Commande « test » payée en production : ${o.number}`, message: 'Une commande a été validée sans paiement réel alors que le mode test est interdit. Vérifiez-la et retirez les accès si besoin.' });
  const real = recentPaid.filter((o) => !o.is_test && o.total > 0 && o.kind === 'products');
  if (real.length) {
    const { rows: txs } = await s.list('payment_transactions', { in: { order_id: real.map((o) => o.id) }, limit: 3000 });
    const ok = new Map(txs.filter((t) => t.status === 'succeeded').map((t) => [t.order_id, t]));
    for (const o of real) {
      const t = ok.get(o.id);
      if (!t) await note({ kind: 'security', severity: 'critical', source: 'scan', key: `sec|nopay|${o.id}`, path: '/admin/commandes', title: `Commande payée sans paiement confirmé : ${o.number}`, message: `Aucune transaction réussie n’est enregistrée pour ${o.total} ${o.currency}. Vérifiez auprès de SaaSPay avant tout retrait du vendeur.` });
      else if (Number(t.amount) + 1 < Number(o.total)) await note({ kind: 'security', severity: 'critical', source: 'scan', key: `sec|underpaid|${o.id}`, path: '/admin/commandes', title: `Montant payé inférieur au total : ${o.number}`, message: `Payé ${t.amount}, attendu ${o.total} ${o.currency}.` });
    }
    const byProvider = new Map<string, Set<string>>();
    for (const t of txs.filter((x) => x.provider_tx_id)) byProvider.set(t.provider_tx_id!, (byProvider.get(t.provider_tx_id!) ?? new Set()).add(t.order_id));
    for (const [ref, orders] of byProvider) if (orders.size > 1)
      await note({ kind: 'security', severity: 'critical', source: 'scan', key: `sec|dupref|${ref}`, title: 'Même paiement utilisé pour plusieurs commandes', message: `La référence SaaSPay ${ref} valide ${orders.size} commandes. Tentative de fraude possible.` });
  }

  /* 6. Portefeuilles et retraits */
  const { rows: openWd } = await s.list('withdrawals', { eq: { status: 'requested' }, limit: 300 });
  const { rows: ledger } = await s.list('seller_ledger', { gte: { created_at: hoursAgo(24 * 120) }, limit: 10000 });
  const saleOrders = [...new Set(ledger.filter((l) => l.kind === 'sale' && l.order_id).map((l) => l.order_id!))];
  if (saleOrders.length) {
    const { rows: so } = await s.list('orders', { in: { id: saleOrders }, limit: 5000 });
    const status = new Map(so.map((o) => [o.id, o]));
    const bad = ledger.filter((l) => l.kind === 'sale' && l.order_id && !['paid', 'refunded'].includes(status.get(l.order_id)?.payment_status ?? 'missing'));
    for (const l of bad) {
      const seller = await s.get('sellers', l.seller_id);
      const held = [];
      for (const w of openWd.filter((x) => x.seller_id === l.seller_id && !x.held_reason)) if (await holdWithdrawal(w.id, 'Vente créditée sans paiement confirmé : vérification en cours.')) held.push(w.id);
      await note({ kind: 'security', severity: 'critical', source: 'scan', key: `sec|credit|${l.id}`, path: '/admin/retraits', title: `Crédit sans paiement : ${seller?.shop_name ?? l.seller_id}`, message: `${l.amount} FCFA crédités pour une commande non payée.`, ...(held.length ? { status: 'auto_fixed', resolution: `${held.length} retrait(s) de ce vendeur retenu(s) en attendant votre vérification.` } : {}) });
    }
  }
  for (const w of openWd.filter((x) => !x.held_reason)) {
    const ownerId = w.user_id ?? (w.seller_id ? (await s.get('sellers', w.seller_id))?.user_id : null);
    if (!ownerId) continue;
    const { rows: risky } = await s.list('security_events', { eq: { user_id: ownerId }, in: { kind: ['password_changed', 'twofa_disabled', 'account_locked', 'admin_login_new_ip'] }, gte: { created_at: new Date(new Date(w.created_at).getTime() - 24 * 3_600_000).toISOString() }, limit: 5 });
    if (!risky.length) continue;
    const why = `Demandé peu après « ${risky.map((r) => ({ password_changed: 'changement de mot de passe', twofa_disabled: 'désactivation de la double authentification', account_locked: 'tentatives de connexion suspectes', admin_login_new_ip: 'connexion depuis une nouvelle adresse' } as Record<string, string>)[r.kind] ?? r.kind).join(', ')} » : piratage du compte possible.`;
    if (await holdWithdrawal(w.id, why))
      await note({ kind: 'security', severity: 'high', source: 'scan', key: `sec|wdhold|${w.id}`, path: '/admin/securite', title: `Retrait suspect retenu : ${Math.round(w.amount)} FCFA vers ${w.phone}`, message: why, status: 'auto_fixed', resolution: 'Retrait retenu. Contactez le titulaire, puis libérez-le depuis la page Sécurité si tout est normal.', detail: { repair: { action: 'release_withdrawal', target: w.id, label: 'Libérer le retrait' } } });
  }
  const phones = openWd.reduce((m, w) => m.set(w.phone, new Set([...(m.get(w.phone) ?? []), w.seller_id ?? w.user_id ?? ''])), new Map<string, Set<string>>());
  for (const [phone, owners] of phones) if (owners.size > 1)
    await note({ kind: 'security', severity: 'medium', source: 'scan', key: `sec|sharedphone|${phone}`, path: '/admin/retraits', title: `Même numéro de retrait pour ${owners.size} comptes`, message: `Le numéro ${phone} reçoit les retraits de plusieurs comptes différents. Vérifiez qu’il ne s’agit pas de faux comptes.` });

  /* 7. Fichiers dangereux et arnaques */
  const { rows: products } = await s.list('products', { eq: { status: 'published' }, limit: 1000 });
  for (const p of products) {
    if (p.file_name && DANGEROUS_FILE.test(p.file_name)) {
      await s.update('products', { eq: { id: p.id } }, { status: 'draft' });
      await note({ kind: 'security', severity: 'high', source: 'scan', key: `sec|file|${p.id}`, path: `/admin/produits`, title: `Fichier potentiellement dangereux : ${p.title}`, message: `Le fichier « ${p.file_name} » est un programme exécutable, pas un contenu numérique.`, status: 'auto_fixed', resolution: 'Produit retiré de la vente (brouillon). Vérifiez le fichier avant de le republier.' });
    }
    if (OFF_PLATFORM.test(`${p.description} ${p.subtitle}`))
      await note({ kind: 'security', severity: 'medium', source: 'scan', key: `sec|offplatform|${p.id}`, path: `/produit/${p.slug}`, title: `Paiement hors plateforme demandé : ${p.title}`, message: 'La description invite à payer en dehors d’OPALIS (WhatsApp, numéro Mobile Money…). Les acheteurs ne seraient pas protégés.', detail: { repair: { action: 'unpublish_product', target: p.id, label: 'Mettre le produit en brouillon' } } });
  }
  const { rows: msgs } = await s.list('conversation_messages', { gte: { created_at: hoursAgo(24) }, limit: 2000 });
  const phishing = msgs.filter((m) => PHISHING.test(m.body));
  if (phishing.length) await note({ kind: 'security', severity: 'medium', source: 'scan', key: `sec|phishing|${new Date().toISOString().slice(0, 10)}`, path: '/admin/securite', title: `${phishing.length} message(s) suspect(s) dans la messagerie`, message: 'Liens raccourcis ou demandes de code/mot de passe : tentatives d’arnaque possibles.', detail: { ids: phishing.slice(0, 20).map((m) => m.id) } });

  /* 8. En-têtes de sécurité du site en ligne */
  try {
    const res = await fetch(`${siteUrl()}/`, { cache: 'no-store', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'OPALIS-Monitor/1.0' } });
    await res.body?.cancel().catch(() => {});
    const missing = ['strict-transport-security', 'x-content-type-options', 'x-frame-options', 'content-security-policy'].filter((h) => !res.headers.get(h));
    if (missing.length && /^https:/.test(siteUrl())) await note({ kind: 'security', severity: 'medium', source: 'scan', key: 'sec|headers', title: 'En-têtes de sécurité manquants', message: `Absents : ${missing.join(', ')}.` });
  } catch { /* site injoignable : déjà signalé par le diagnostic des pages */ }

  /* 9. Ménage : blocages expirés, journal de plus de 90 jours */
  if (process.env.DATABASE_URL) {
    try {
      const { sql } = await import('./store/postgres');
      await sql()`delete from ip_blocks where until is not null and until < now()`;
      await sql()`delete from security_events where created_at < now() - interval '90 days'`;
    } catch (e) { console.error('[audit] purge', e); }
  }
}

/** Score de sécurité (100 = rien à signaler) à partir des points de sécurité encore ouverts. */
export async function securityScore() {
  const W: Record<IssueSeverity, number> = { critical: 30, high: 12, medium: 5, low: 1, info: 0 };
  const { rows } = await store().list('site_issues', { eq: { status: 'open', kind: 'security' }, limit: 300 });
  return { score: Math.max(0, 100 - rows.reduce((t, i) => t + W[i.severity], 0)), open: rows };
}
