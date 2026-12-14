import 'server-only';
import { store } from './store';
import { siteUrl } from './settings';
import type { IssueSeverity, SiteIssue } from './types';

/* ==========================================================================
   Réparations de l'assistant IA
   - Contrôles approfondis : configuration, paiements bloqués, accès non livrés, notes incohérentes,
     abonnements expirés, retraits en attente, liens de réseaux sociaux, rapidité de la base.
   - Réparations : une liste FERMÉE d'actions sûres, chacune vérifiée avant d'agir.
     L'IA peut les recommander, mais ne peut rien exécuter en dehors de cette liste.
   - Règles d'argent : aucun portefeuille n'est crédité et aucun retrait n'est déclenché par l'assistant.
     Un paiement n'est confirmé que si SaaSPay le confirme lui-même (vérification côté serveur).
   ========================================================================== */

export type RepairId = 'verify_payment' | 'restore_access' | 'unpublish_product' | 'recompute_rating' | 'end_expired_pro' | 'remove_social_page' | 'recheck_page'
  | 'block_ip' | 'unblock_ip' | 'hold_withdrawal' | 'release_withdrawal' | 'revoke_sessions';

export interface Repair { action: RepairId; target: string; label: string }

export const REPAIRS: Record<RepairId, { label: string; describe: string; confirm?: string }> = {
  verify_payment: { label: 'Vérifier le paiement auprès de SaaSPay', describe: 'Interroge SaaSPay ; si le paiement est confirmé par SaaSPay, la commande est livrée.' },
  restore_access: { label: 'Rendre l’accès au client', describe: 'Ajoute dans la bibliothèque du client les produits d’une commande payée qui manquent.' },
  unpublish_product: { label: 'Mettre le produit en brouillon', describe: 'Retire le produit de la vente le temps que le vendeur le complète.', confirm: 'Retirer ce produit de la vente ? Le vendeur pourra le republier après correction.' },
  recompute_rating: { label: 'Recalculer la note', describe: 'Recalcule la note et le nombre d’avis à partir des avis publiés.' },
  end_expired_pro: { label: 'Clôturer l’abonnement expiré', describe: 'Repasse la boutique en offre Gratuite quand la période Pro est terminée.' },
  remove_social_page: { label: 'Retirer le lien invalide', describe: 'Retire un lien de réseau social qui ne correspond plus à une page.', confirm: 'Retirer ce lien de réseau social ?' },
  recheck_page: { label: 'Retester la page', describe: 'Teste à nouveau la page et clôt le problème si elle répond correctement.' },
  block_ip: { label: 'Bloquer cette adresse IP', describe: 'Bloque l’adresse 7 jours sur la connexion, l’inscription, le paiement et les formulaires.', confirm: 'Bloquer cette adresse IP pendant 7 jours ?' },
  unblock_ip: { label: 'Débloquer l’adresse IP', describe: 'Lève le blocage d’une adresse IP.' },
  hold_withdrawal: { label: 'Retenir le retrait', describe: 'Empêche le paiement du retrait tant qu’il n’est pas vérifié. L’argent reste dans le portefeuille.', confirm: 'Retenir ce retrait jusqu’à vérification ?' },
  release_withdrawal: { label: 'Libérer le retrait', describe: 'Lève la retenue de sécurité : le retrait peut de nouveau être payé.', confirm: 'Vous avez vérifié ce retrait avec son titulaire ? Il pourra être payé.' },
  revoke_sessions: { label: 'Déconnecter ce compte partout', describe: 'Ferme toutes les sessions ouvertes du compte sur tous les appareils.', confirm: 'Déconnecter ce compte sur tous ses appareils ?' },
};

type Note = (i: { kind: SiteIssue['kind']; severity: IssueSeverity; source: SiteIssue['source']; title: string; message?: string; path?: string | null; key: string; detail?: unknown; status?: SiteIssue['status']; resolution?: string | null }) => Promise<void>;

/** Exécute une réparation de la liste. Renvoie un compte rendu lisible ; lève une erreur si rien n'a pu être fait. */
export async function runRepair(r: Repair): Promise<string> {
  const s = store();
  switch (r.action) {
    case 'verify_payment': {
      const order = await s.get('orders', r.target);
      if (!order) throw new Error('Commande introuvable.');
      if (order.payment_status === 'paid') return `Commande ${order.number} déjà payée et livrée.`;
      const { refreshOrderPayment, getPaymentMode } = await import('./payments');
      if ((await getPaymentMode()) !== 'saspay') throw new Error('SaaSPay n’est pas configuré : ajoutez la clé API dans Paiements.');
      const res = await refreshOrderPayment(order);
      if (res?.outcome === 'paid' || res?.outcome === 'already_paid') return `SaaSPay confirme le paiement : commande ${order.number} livrée au client.`;
      const fresh = await s.get('orders', order.id);
      if (fresh?.payment_status === 'failed') return `SaaSPay indique que le paiement ${order.number} a échoué ou expiré. Aucun produit livré, aucun montant crédité.`;
      throw new Error(`SaaSPay n’a pas encore confirmé le paiement ${order.number}. Réessayez plus tard.`);
    }
    case 'restore_access': {
      const order = await s.get('orders', r.target);
      if (!order || order.payment_status !== 'paid') throw new Error('Seule une commande payée peut donner accès aux produits.');
      if (!order.user_id) throw new Error('Commande sans compte client : le client utilise son code d’accès reçu par e-mail.');
      const { grantEntitlement } = await import('./access');
      const { rows: items } = await s.list('order_items', { eq: { order_id: order.id } });
      let added = 0;
      for (const it of items) {
        if (it.type === 'service' || order.gift_email) continue;
        if (await s.findOne('entitlements', { user_id: order.user_id, product_id: it.product_id })) continue;
        await grantEntitlement(order.user_id, it.product_id, order.id, 'purchase'); added++;
      }
      if (added) await s.insert('notifications', { user_id: order.user_id, title: 'Vos produits sont disponibles', body: `Les produits de la commande ${order.number} sont dans votre bibliothèque.`, link: '/compte/bibliotheque', read: false });
      return added ? `${added} produit(s) ajouté(s) à la bibliothèque du client (commande ${order.number}).` : `Le client a déjà accès à tous les produits de ${order.number}.`;
    }
    case 'unpublish_product': {
      const p = await s.get('products', r.target);
      if (!p) throw new Error('Produit introuvable.');
      await s.update('products', { eq: { id: p.id } }, { status: 'draft' });
      if (p.seller_id) {
        const seller = await s.get('sellers', p.seller_id);
        if (seller) await s.insert('notifications', { user_id: seller.user_id, title: 'Produit mis en brouillon', body: `« ${p.title} » a été retiré de la vente : son fichier est manquant. Ajoutez-le puis republiez.`, link: `/vendeur/produits/${p.id}`, read: false });
      }
      return `« ${p.title} » est en brouillon. Le vendeur a été prévenu.`;
    }
    case 'recompute_rating': {
      const p = await s.get('products', r.target);
      if (!p) throw new Error('Produit introuvable.');
      const { rows } = await s.list('reviews', { eq: { product_id: p.id, status: 'published' }, limit: 2000 });
      const rating = rows.length ? Math.round((rows.reduce((t, x) => t + x.rating, 0) / rows.length) * 10) / 10 : 0;
      await s.update('products', { eq: { id: p.id } }, { rating, reviews_count: rows.length });
      return `Note de « ${p.title} » : ${rating}/5 sur ${rows.length} avis.`;
    }
    case 'end_expired_pro': {
      const seller = await s.get('sellers', r.target);
      if (!seller) throw new Error('Boutique introuvable.');
      if (seller.pro_until && new Date(seller.pro_until).getTime() > Date.now()) return 'L’abonnement est encore en cours : rien à faire.';
      await s.update('sellers', { eq: { id: seller.id } }, { plan: 'free' });
      return `${seller.shop_name} repasse en offre Gratuite.`;
    }
    case 'remove_social_page': {
      const page = await s.get('social_pages', r.target);
      if (!page) return 'Lien déjà retiré.';
      await s.remove('social_pages', { id: page.id });
      return 'Lien de réseau social retiré.';
    }
    case 'block_ip': {
      if (!r.target) throw new Error('Adresse IP manquante.');
      const { blockIp } = await import('./guard');
      await blockIp(r.target, 'Bloquée depuis l’assistant de sécurité', 24 * 7, 'admin');
      return `Adresse ${r.target} bloquée 7 jours.`;
    }
    case 'unblock_ip': {
      const { unblockIp } = await import('./guard');
      return (await unblockIp(r.target)) ? `Adresse ${r.target} débloquée.` : 'Cette adresse n’était pas bloquée.';
    }
    case 'hold_withdrawal': {
      const done = await s.update('withdrawals', { eq: { id: r.target, status: 'requested' } }, { held_reason: 'Retenu par l’administrateur pour vérification.' });
      if (!done.length) throw new Error('Seul un retrait en attente peut être retenu.');
      return `Retrait de ${Math.round(done[0].amount)} FCFA retenu. L’argent reste dans le portefeuille.`;
    }
    case 'release_withdrawal': {
      const done = await s.update('withdrawals', { eq: { id: r.target, status: 'requested' } }, { held_reason: null });
      if (!done.length) return 'Ce retrait n’est plus en attente.';
      const { logSecurity } = await import('./guard');
      await logSecurity('withdrawal_released', { detail: { id: r.target } });
      return `Retrait de ${Math.round(done[0].amount)} FCFA libéré : il peut être payé depuis Retraits.`;
    }
    case 'revoke_sessions': {
      const { revokeSessions } = await import('./auth');
      await revokeSessions(r.target, 'admin');
      return 'Toutes les sessions de ce compte sont fermées.';
    }
    case 'recheck_page': {
      const res = await fetch(`${siteUrl()}${r.target}`, { cache: 'no-store', redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'OPALIS-Monitor/1.0' } }).catch(() => null);
      if (!res) throw new Error('La page ne répond toujours pas.');
      const html = await res.text().catch(() => '');
      if (res.status >= 400 || /Un imprévu est survenu/.test(html)) throw new Error(`La page répond toujours ${res.status >= 400 ? res.status : 'avec un écran d’erreur'}.`);
      return `La page ${r.target} répond correctement (${res.status}).`;
    }
  }
}

/** Configuration du site : ce qui manque pour que tout fonctionne. */
export async function configStatus() {
  const { saspayConfig, isSaspayReady, getPaymentMode } = await import('./payments');
  const { aiEnabled } = await import('./ai');
  const cfg = await saspayConfig();
  const mode = await getPaymentMode();
  const site = siteUrl();
  return [
    { key: 'saspay', label: 'Paiement SaaSPay', ok: isSaspayReady(cfg), detail: isSaspayReady(cfg) ? `Actif (${cfg.env === 'live' ? 'production' : 'test SaaSPay'})` : cfg.secretKey ? 'Clé présente mais incomplète (secret du webhook ou type de clé)' : 'Clé API non renseignée', href: '/admin/paiements#configuration', severity: 'high' as IssueSeverity },
    { key: 'testmode', label: 'Paiements réels', ok: mode === 'saspay', detail: mode === 'saspay' ? 'Les paiements sont réellement encaissés' : mode === 'test' ? 'Mode test : aucun paiement n’est réellement encaissé' : 'Paiement en ligne désactivé', href: '/admin/paiements#configuration', severity: 'medium' as IssueSeverity },
    { key: 'email', label: 'Envoi des e-mails', ok: Boolean(process.env.RESEND_API_KEY), detail: process.env.RESEND_API_KEY ? 'Actif' : 'RESEND_API_KEY absente : les clients ne reçoivent pas leurs e-mails (commandes, codes)', href: null, severity: 'high' as IssueSeverity },
    { key: 'storage', label: 'Stockage des fichiers', ok: Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.SUPABASE_BUCKET), detail: process.env.BLOB_READ_WRITE_TOKEN || process.env.SUPABASE_BUCKET ? 'Actif' : 'Aucun stockage : les fichiers envoyés par les vendeurs ne sont pas conservés', href: null, severity: 'critical' as IssueSeverity },
    { key: 'secret', label: 'Clé de sécurité', ok: Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32), detail: process.env.AUTH_SECRET ? (process.env.AUTH_SECRET.length >= 32 ? 'Actif' : 'AUTH_SECRET trop courte (32 caractères minimum)') : 'AUTH_SECRET absente', href: null, severity: 'critical' as IssueSeverity },
    { key: 'ai', label: 'Analyse par l’IA', ok: aiEnabled(), detail: aiEnabled() ? 'Active' : 'ANTHROPIC_API_KEY absente : l’assistant utilise ses règles intégrées', href: null, severity: 'low' as IssueSeverity },
    { key: 'google', label: 'Connexion avec Google', ok: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), detail: process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? 'Bouton « Continuer avec Google » actif' : 'Facultatif : ajoutez GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans Vercel', href: null, severity: 'info' as IssueSeverity },
    { key: 'cron', label: 'Contrôle de minuit', ok: Boolean(process.env.CRON_SECRET), detail: process.env.CRON_SECRET ? 'Chaque nuit à minuit (heure du Bénin) : contrôle complet, sécurité et corrections automatiques' : 'CRON_SECRET absente', href: null, severity: 'low' as IssueSeverity },
    { key: 'site', label: 'Adresse du site', ok: /^https:\/\//.test(site), detail: site, href: null, severity: 'medium' as IssueSeverity },
  ];
}

/** Contrôles approfondis, appelés par le diagnostic. Corrige seul ce qui est sans risque. */
export async function deepChecks(note: Note) {
  const s = store();
  const nowIso = new Date().toISOString();

  // 1. Configuration
  for (const c of await configStatus()) {
    if (c.ok || c.key === 'ai' || c.key === 'google') continue;
    await note({ kind: 'config', severity: c.severity, source: 'scan', title: `Configuration : ${c.label}`, message: c.detail, path: c.href, key: `config|${c.key}` });
  }

  // 2. Rapidité de la base de données
  const t0 = Date.now();
  await s.list('products', { limit: 1 });
  const dbMs = Date.now() - t0;
  if (dbMs > 1500) await note({ kind: 'slow_page', severity: dbMs > 4000 ? 'high' : 'medium', source: 'scan', title: 'Base de données lente', message: `Une requête simple a pris ${(dbMs / 1000).toFixed(1)} s (normal : < 0,3 s).`, key: 'db-latency', detail: { ms: dbMs } });

  // 3. Paiements en attente : vérification auprès de SaaSPay (seule une confirmation de SaaSPay livre la commande)
  const { getPaymentMode } = await import('./payments');
  const mode = await getPaymentMode();
  const { rows: pending } = await s.list('orders', { eq: { status: 'pending_payment' }, gte: { created_at: new Date(Date.now() - 3 * 86_400_000).toISOString() }, lte: { created_at: new Date(Date.now() - 15 * 60_000).toISOString() }, order: { column: 'created_at', ascending: false }, limit: 30 });
  for (const o of pending) {
    const { rows: txs } = await s.list('payment_transactions', { eq: { order_id: o.id }, in: { status: ['created', 'pending'] }, limit: 1 });
    if (!txs.length) continue;
    const key = `pay|${o.id}`;
    const repair: Repair = { action: 'verify_payment', target: o.id, label: REPAIRS.verify_payment.label };
    if (mode === 'saspay' && txs[0].provider === 'saspay') {
      try {
        const msg = await runRepair(repair);
        if (/livrée/.test(msg)) { await note({ kind: 'payment', severity: 'high', source: 'scan', title: `Paiement confirmé en retard : ${o.number}`, key, message: 'Le client avait payé mais la confirmation n’était pas arrivée.', status: 'auto_fixed', resolution: msg }); continue; }
        if (/échoué/.test(msg)) continue;
      } catch { /* pas encore confirmé : signalé ci-dessous */ }
    }
    await note({ kind: 'payment', severity: 'medium', source: 'scan', title: `Paiement non confirmé : commande ${o.number}`, key, message: `Commande de ${o.total} ${o.currency} en attente depuis ${Math.round((Date.now() - new Date(o.created_at).getTime()) / 3_600_000)} h. Si le client dit avoir payé, vérifiez auprès de SaaSPay.`, detail: { repair } });
  }

  // 4. Commandes payées dont le client n'a pas accès à ses produits
  const { rows: paid } = await s.list('orders', { eq: { payment_status: 'paid', kind: 'products' }, gte: { created_at: new Date(Date.now() - 60 * 86_400_000).toISOString() }, order: { column: 'created_at', ascending: false }, limit: 150 });
  const withUser = paid.filter((o) => o.user_id && !o.gift_email);
  if (withUser.length) {
    const [{ rows: allItems }, { rows: ents }] = await Promise.all([
      s.list('order_items', { in: { order_id: withUser.map((o) => o.id) }, limit: 2000 }),
      s.list('entitlements', { in: { user_id: [...new Set(withUser.map((o) => o.user_id!))] }, limit: 5000 }),
    ]);
    const has = new Set(ents.map((e) => `${e.user_id}|${e.product_id}`));
    for (const o of withUser) {
      const missing = allItems.filter((it) => it.order_id === o.id && it.type !== 'service' && !has.has(`${o.user_id}|${it.product_id}`)).length;
      if (!missing) continue;
      const msg = await runRepair({ action: 'restore_access', target: o.id, label: '' }).catch((e) => (e as Error).message);
      await note({ kind: 'payment', severity: 'high', source: 'scan', title: `Produits payés absents de la bibliothèque : ${o.number}`, key: `access|${o.id}`, message: `${missing} produit(s) payé(s) n’étaient pas accessibles au client.`, status: 'auto_fixed', resolution: msg });
    }
  }

  // 5. Notes des produits incohérentes avec les avis publiés
  const { rows: products } = await s.list('products', { eq: { status: 'published' }, limit: 300 });
  const { rows: reviews } = await s.list('reviews', { eq: { status: 'published' }, limit: 5000 });
  for (const p of products) {
    const mine = reviews.filter((r) => r.product_id === p.id);
    if (!mine.length) continue; // les notes de démonstration sans avis ne sont pas touchées
    const avg = Math.round((mine.reduce((t, r) => t + r.rating, 0) / mine.length) * 10) / 10;
    if (mine.length !== p.reviews_count || Math.abs(avg - Number(p.rating)) > 0.05) {
      const msg = await runRepair({ action: 'recompute_rating', target: p.id, label: '' });
      await note({ kind: 'data', severity: 'low', source: 'scan', title: `Note incohérente : ${p.title}`, path: `/produit/${p.slug}`, key: `rating|${p.id}|${nowIso.slice(0, 10)}`, message: `Affichait ${p.rating}/5 (${p.reviews_count} avis) au lieu de ${avg}/5 (${mine.length} avis).`, status: 'auto_fixed', resolution: msg });
    }
  }

  // 6. Abonnements Pro expirés
  const { rows: pros } = await s.list('sellers', { eq: { plan: 'pro' }, lte: { pro_until: nowIso }, limit: 100 });
  for (const x of pros) {
    const msg = await runRepair({ action: 'end_expired_pro', target: x.id, label: '' });
    await note({ kind: 'data', severity: 'info', source: 'scan', title: `Abonnement Pro terminé : ${x.shop_name}`, key: `pro|${x.id}|${x.pro_until}`, status: 'auto_fixed', resolution: msg });
  }

  // 7. Retraits en attente (argent : jamais traité automatiquement, toujours signalé)
  const { rows: wd } = await s.list('withdrawals', { in: { status: ['requested', 'processing'] }, lte: { created_at: new Date(Date.now() - 48 * 3_600_000).toISOString() }, limit: 100 });
  if (wd.length) await note({ kind: 'payment', severity: 'high', source: 'scan', title: `${wd.length} retrait(s) en attente depuis plus de 48 h`, path: '/admin/retraits', key: 'withdrawals-late', message: `Montant total : ${wd.reduce((t, w) => t + w.amount, 0)} FCFA. Les vendeurs attendent leur argent : traitez-les depuis l’administration.`, detail: { ids: wd.map((w) => w.id) } });

  // 8. Liens de réseaux sociaux
  const { normalizeSocialUrl, isNetworkKey } = await import('./social');
  const { rows: pages } = await s.list('social_pages', { limit: 500 });
  for (const p of pages) {
    const n = isNetworkKey(p.network) ? normalizeSocialUrl(p.network, p.url) : null;
    if (!n) await note({ kind: 'data', severity: p.boosted_until && p.boosted_until > nowIso ? 'medium' : 'low', source: 'scan', title: `Lien de réseau social invalide`, key: `social|${p.id}`, message: `${p.url} ne correspond plus à une page ${p.network}.`, detail: { repair: { action: 'remove_social_page', target: p.id, label: REPAIRS.remove_social_page.label } } });
    else if (n.url !== p.url) await s.update('social_pages', { eq: { id: p.id } }, { url: n.url, handle: n.handle });
  }
}
