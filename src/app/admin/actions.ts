'use server';
import { revalidatePath } from 'next/cache';
import { hashPassword, requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { RESOURCES, type FieldDef } from '@/lib/admin/resources';
import { slugify } from '@/lib/format';
import { createManualCode, grantEntitlement, issueCodesForOrder, revokeEntitlement } from '@/lib/access';
import { sendGiftEmail, sendOrderPaidEmail, sendSimpleEmail } from '@/lib/emails';
import { saveSettings } from '@/lib/settings';
import { deleteStoredFile, uploadProductFile, verifyBlob } from '@/lib/storage';
import { checkSaspaySetup, saspayConfig, saspayConfigured, saspaySessionStatus, settleTransaction, type SaspayConfig } from '@/lib/payments';
import { getStoredPayment, saveStoredPayment } from '@/lib/secrets';
import { isEmail } from '@/lib/security';
import type { StoreSettings } from '@/lib/types';

export type AdminResult = { ok?: boolean; error?: string; message?: string; id?: string } | null;
const ok = (message: string, id?: string): AdminResult => ({ ok: true, message, id });
const err = (error: string): AdminResult => ({ error });

function parseField(f: FieldDef, fd: FormData): { value?: unknown; error?: string } {
  const raw = fd.get(f.name);
  const s = typeof raw === 'string' ? raw.trim() : '';
  switch (f.type) {
    case 'checkbox': return { value: raw === 'on' || raw === 'true' };
    case 'number': {
      if (!s) return f.required ? { error: `${f.label} est requis.` } : { value: null };
      const n = Number(s.replace(/\s/g, '').replace(',', '.'));
      if (!Number.isFinite(n)) return { error: `${f.label} doit être un nombre.` };
      if (f.min !== undefined && n < f.min) return { error: `${f.label} : minimum ${f.min}.` };
      if (f.max !== undefined && n > f.max) return { error: `${f.label} : maximum ${f.max}.` };
      return { value: Math.round(n) };
    }
    case 'list': return { value: s.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 50) };
    case 'multiselect': return { value: fd.getAll(f.name).map(String).filter(Boolean) };
    case 'json': {
      if (!s) return { value: [] };
      try { const v = JSON.parse(s); if (!Array.isArray(v)) throw 0; return { value: v }; } catch { return { error: `${f.label} : JSON invalide (tableau attendu).` }; }
    }
    case 'datetime': return { value: s ? new Date(s).toISOString() : null };
    case 'email': if (s && !isEmail(s)) return { error: `${f.label} invalide.` }; return { value: s.toLowerCase() };
    default: {
      if (f.required && !s) return { error: `${f.label} est requis.` };
      const v = f.uppercase ? s.toUpperCase().replace(/[^A-Z0-9_-]/g, '') : s;
      return { value: f.type === 'select' && !v ? null : v };
    }
  }
}

export async function saveRecord(resourceKey: string, _: AdminResult, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const def = RESOURCES[resourceKey];
  if (!def) return err('Ressource inconnue.');
  const id = String(fd.get('id') ?? '');
  const data: Record<string, unknown> = {};
  for (const f of def.fields) {
    const r = parseField(f, fd);
    if (r.error) return err(r.error);
    data[f.name] = r.value;
  }
  Object.assign(data, def.fixed ?? {});
  if (def.slugFrom) {
    const base = slugify(String(data[def.slugFrom] ?? '')) || `element-${Date.now()}`;
    let slug = base;
    for (let i = 2; i < 50; i++) {
      const clash = await store().findOne(def.table, { slug } as never) as { id: string } | null;
      if (!clash || clash.id === id) break;
      slug = `${base}-${i}`;
    }
    data.slug = slug;
  }
  try {
    if (id) {
      const [row] = await store().update(def.table, { eq: { id } as never }, data as never);
      if (!row) return err('Élément introuvable.');
    } else {
      const row = await store().insert(def.table, { ...(def.defaults ?? {}), ...data } as never) as { id: string };
      revalidatePath('/', 'layout');
      return ok(`${def.singular[0].toUpperCase()}${def.singular.slice(1)} créé(e).`, row.id);
    }
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return err('Cette valeur existe déjà (doublon).');
    console.error(e); return err('Enregistrement impossible.');
  }
  revalidatePath('/', 'layout');
  return ok('Modifications enregistrées.', id);
}

export async function deleteRecord(resourceKey: string, id: string): Promise<AdminResult> {
  await requireAdmin();
  const def = RESOURCES[resourceKey];
  if (!def) return err('Ressource inconnue.');
  try {
    if (def.table === 'products') {
      const { count } = await store().list('order_items', { eq: { product_id: id }, limit: 1 });
      if (count) { await store().update('products', { eq: { id } }, { status: 'draft' }); revalidatePath('/', 'layout'); return ok('Produit déjà vendu : il a été dépublié (brouillon) plutôt que supprimé.'); }
      const p = await store().get('products', id); await deleteStoredFile(p?.file_path ?? null);
    }
    await store().remove(def.table, { id } as never);
  } catch (e) { console.error(e); return err('Suppression impossible : élément utilisé ailleurs.'); }
  revalidatePath('/', 'layout');
  return ok('Élément supprimé.');
}

/* ── Commandes & paiements ── */
export async function orderAction(orderId: string, action: 'refund' | 'cancel' | 'mark_paid' | 'resend'): Promise<AdminResult> {
  const admin = await requireAdmin();
  const order = await store().get('orders', orderId);
  if (!order) return err('Commande introuvable.');
  if (action === 'resend') {
    if (order.status !== 'paid') return err('Seules les commandes payées ont un e-mail de livraison.');
    const codes = await issueCodesForOrder(order);
    if (order.gift_email) await sendGiftEmail(order, codes);
    await sendOrderPaidEmail(order, codes);
    return ok(order.gift_email ? `E-mails renvoyés à l’acheteur et à ${order.gift_email}.` : 'E-mail de livraison renvoyé.');
  }
  if (action === 'refund') {
    if (order.status !== 'paid') return err('Seule une commande payée peut être remboursée.');
    await store().update('orders', { eq: { id: orderId } }, { status: 'refunded', payment_status: 'refunded' });
    const { rows: items } = await store().list('order_items', { eq: { order_id: orderId } });
    if (order.user_id && !order.gift_email) for (const it of items) await revokeEntitlement(order.user_id, it.product_id);
    const { rows: giftCodes } = await store().list('access_codes', { eq: { order_id: orderId, status: 'redeemed' } });
    for (const c of giftCodes) if (c.user_id && c.user_id !== order.user_id) await revokeEntitlement(c.user_id, c.product_id);
    await store().update('access_codes', { eq: { order_id: orderId } }, { status: 'revoked' });
    await sendSimpleEmail(order.email, `Remboursement — commande ${order.number}`, 'Remboursement enregistré', `Bonjour ${order.name},\n\nLe remboursement de la commande ${order.number} a été enregistré. Les accès associés ont été désactivés.`, 'refund');
    revalidatePath('/admin', 'layout'); return ok('Commande remboursée, accès révoqués. Effectuez le reversement depuis votre tableau de bord SaaSPay.');
  }
  if (action === 'cancel') {
    if (order.status === 'paid') return err('Une commande payée doit être remboursée, pas annulée.');
    await store().update('orders', { eq: { id: orderId } }, { status: 'cancelled' });
    revalidatePath('/admin', 'layout'); return ok('Commande annulée.');
  }
  // Validation manuelle (paiement reçu hors ligne) — tracée
  if (order.status === 'paid') return err('Déjà payée.');
  const tx = await store().insert('payment_transactions', { public_id: `TXMANUAL${Date.now().toString(36).toUpperCase()}`, order_id: order.id, provider: 'test', provider_tx_id: `manual:${admin.email}`, checkout_url: null, status: 'pending', amount: order.total, currency: order.currency, failure_reason: null, raw: { manual: true, by: admin.email, at: new Date().toISOString() } });
  const r = await settleTransaction(tx.public_id, { status: 'succeeded', amount: order.total, currency: order.currency, raw: { manual: true, by: admin.email } });
  revalidatePath('/admin', 'layout');
  return r.outcome === 'paid' ? ok('Commande validée manuellement et livrée.') : err(`Résultat : ${r.outcome}`);
}

export async function reverifyTransaction(publicId: string): Promise<AdminResult> {
  await requireAdmin();
  const tx = await store().findOne('payment_transactions', { public_id: publicId });
  if (!tx) return err('Transaction introuvable.');
  if (tx.provider !== 'saspay' || !tx.provider_tx_id) return err('Vérification disponible uniquement pour les transactions SaaSPay.');
  if (!(await saspayConfigured())) return err('SaaSPay n’est pas configuré.');
  try {
    const s = await saspaySessionStatus(tx.provider_tx_id);
    const r = await settleTransaction(tx.public_id, { status: s.status, raw: s.raw, reason: s.status === 'failed' ? 'Session expirée ou annulée' : undefined });
    revalidatePath('/admin/paiements'); return ok(`Statut passerelle : ${s.status} → ${r.outcome}.`);
  } catch (e) { return err(`Passerelle injoignable : ${(e as Error).message.slice(0, 120)}`); }
}

/* ── Clients ── */
export async function customerAction(userId: string, action: 'block' | 'unblock'): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (userId === admin.id) return err('Vous ne pouvez pas modifier votre propre compte ici.');
  await store().update('users', { eq: { id: userId } }, { status: action === 'block' ? 'blocked' : 'active' });
  revalidatePath('/admin/clients'); return ok(action === 'block' ? 'Compte suspendu.' : 'Compte réactivé.');
}
export async function grantAccess(userId: string, productId: string): Promise<AdminResult> {
  await requireAdmin();
  await grantEntitlement(userId, productId, null, 'admin');
  await store().insert('notifications', { user_id: userId, title: 'Nouveau contenu disponible', body: 'Un produit a été ajouté à votre bibliothèque par notre équipe.', link: '/compte/bibliotheque', read: false });
  revalidatePath('/admin/clients'); return ok('Accès accordé.');
}
export async function revokeAccess(userId: string, productId: string): Promise<AdminResult> {
  await requireAdmin(); await revokeEntitlement(userId, productId); revalidatePath('/admin/clients'); return ok('Accès retiré.');
}

/* ── Codes d'accès ── */
export async function generateCode(_: AdminResult, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const productId = String(fd.get('product_id') ?? ''), email = String(fd.get('email') ?? '').trim().toLowerCase();
  const qty = Math.max(1, Math.min(50, Number(fd.get('quantity')) || 1));
  if (!(await store().get('products', productId))) return err('Choisissez un produit.');
  if (!isEmail(email)) return err('E-mail destinataire invalide.');
  const created = [];
  for (let i = 0; i < qty; i++) created.push(await createManualCode(productId, email, String(fd.get('note') ?? '') || null));
  if (fd.get('send') === 'on') await sendSimpleEmail(email, 'Vos codes d’accès', 'Codes d’accès', `Voici vos codes :\n${created.map((c) => c.code).join('\n')}\n\nÀ saisir sur la page Déblocage après connexion.`, 'manual_codes');
  revalidatePath('/admin/codes'); return ok(`${qty} code(s) généré(s) : ${created.map((c) => c.code).join(', ')}`);
}
export async function setCodeStatus(id: string, status: 'active' | 'revoked'): Promise<AdminResult> {
  await requireAdmin();
  const [row] = await store().update('access_codes', { eq: { id }, neq: { status: 'redeemed' } }, { status });
  revalidatePath('/admin/codes');
  return row ? ok(status === 'revoked' ? 'Code révoqué.' : 'Code réactivé.') : err('Un code déjà utilisé ne peut pas changer de statut.');
}

/* ── Fichiers (Storage privé) ── */
export async function uploadFileAction(productId: string, _: AdminResult, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const file = fd.get('file');
  if (!(file instanceof File) || !file.size) return err('Sélectionnez un fichier.');
  if (file.size > 4 * 1024 * 1024) return err('Fichier > 4 Mo : le stockage des gros fichiers n’est pas activé.');
  const p = await store().get('products', productId); if (!p) return err('Produit introuvable.');
  const up = await uploadProductFile(productId, file);
  if (p.file_path && p.file_path !== up.path) await deleteStoredFile(p.file_path);
  await store().update('products', { eq: { id: productId } }, { file_path: up.path, file_name: up.name });
  revalidatePath('/admin', 'layout'); return ok(`Fichier « ${up.name} » enregistré dans le stockage privé.`);
}
/** Rattache au produit un fichier envoyé directement par le navigateur dans le magasin privé. */
export async function attachUploadedFile(productId: string, url: string, name: string): Promise<AdminResult> {
  await requireAdmin();
  const meta = await verifyBlob(url, `products/${productId}/`);
  if (!meta) return err('Fichier introuvable dans le stockage.');
  const p = await store().get('products', productId); if (!p) return err('Produit introuvable.');
  const path = `blob:${url}`;
  if (p.file_path && p.file_path !== path) await deleteStoredFile(p.file_path);
  await store().update('products', { eq: { id: productId } }, { file_path: path, file_name: name.slice(0, 160) });
  revalidatePath('/admin', 'layout'); return ok(`Fichier « ${name} » enregistré (${(meta.size / 1048576).toFixed(1)} Mo).`);
}

/* ── Extrait gratuit / bande-annonce (public) ── */
async function setPreview(productId: string, ref: string | null, name?: string) {
  const p = await store().get('products', productId); if (!p) return err('Produit introuvable.');
  if (p.preview_path && p.preview_path !== ref) await deleteStoredFile(p.preview_path);
  await store().update('products', { eq: { id: productId } }, { preview_path: ref });
  revalidatePath('/', 'layout');
  return ok(ref ? `Aperçu « ${name ?? 'fichier'} » publié sur la fiche produit.` : 'Aperçu retiré de la fiche produit.');
}
export async function attachPreviewAction(productId: string, url: string, name: string): Promise<AdminResult> {
  await requireAdmin();
  const meta = await verifyBlob(url, `previews/${productId}/`);
  if (!meta) return err('Fichier introuvable dans le stockage.');
  return setPreview(productId, `blob:${url}`, name);
}
export async function uploadPreviewAction(productId: string, _: AdminResult, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const file = fd.get('file');
  if (!(file instanceof File) || !file.size) return err('Sélectionnez un fichier.');
  if (file.size > 4 * 1024 * 1024) return err('Fichier > 4 Mo : le stockage des gros fichiers n’est pas activé.');
  const up = await uploadProductFile(productId, file, 'previews');
  return setPreview(productId, up.path, up.name);
}
export async function removePreviewAction(productId: string): Promise<AdminResult> {
  await requireAdmin();
  return setPreview(productId, null);
}

/* ── Photo de couverture ── */
async function setCover(productId: string, ref: string | null) {
  const p = await store().get('products', productId); if (!p) return err('Produit introuvable.');
  if (p.cover_image && p.cover_image !== ref) await deleteStoredFile(p.cover_image);
  await store().update('products', { eq: { id: productId } }, { cover_image: ref });
  revalidatePath('/', 'layout');
  return ok(ref ? 'Photo de couverture enregistrée.' : 'Photo retirée : l’illustration par défaut est de nouveau affichée.');
}
export async function attachCoverAction(productId: string, url: string): Promise<AdminResult> {
  await requireAdmin();
  const meta = await verifyBlob(url, `covers/${productId}/`);
  if (!meta || !meta.contentType.startsWith('image/')) return err('Image introuvable dans le stockage.');
  return setCover(productId, `blob:${url}`);
}
export async function uploadCoverAction(productId: string, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const file = fd.get('file');
  if (!(file instanceof File) || !file.size) return err('Sélectionnez une image.');
  if (!file.type.startsWith('image/')) return err('Le fichier doit être une image (JPG, PNG ou WebP).');
  if (file.size > 4 * 1024 * 1024) return err('Image trop lourde (4 Mo maximum).');
  const up = await uploadProductFile(productId, file, 'covers');
  return setCover(productId, up.path);
}
export async function removeCoverAction(productId: string): Promise<AdminResult> {
  await requireAdmin();
  return setCover(productId, null);
}
export async function saveChapters(productId: string, _: AdminResult, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const titles = fd.getAll('title').map(String), starts = fd.getAll('start').map(String);
  const chapters = titles.map((t, i) => {
    const [m, s] = (starts[i] || '0:00').split(':').map(Number);
    return { title: t.trim(), start: (m || 0) * 60 + (s || 0) };
  }).filter((c) => c.title).sort((a, b) => a.start - b.start);
  await store().update('products', { eq: { id: productId } }, { video_chapters: chapters });
  revalidatePath('/admin/videos'); return ok(`${chapters.length} chapitre(s) enregistré(s).`);
}

/* ── Services, support, contact ── */
export async function setRequestStatus(id: string, status: 'new' | 'in_progress' | 'done' | 'archived'): Promise<AdminResult> {
  await requireAdmin(); await store().update('service_requests', { eq: { id } }, { status }); revalidatePath('/admin/services'); return ok('Statut mis à jour.');
}
export async function replyTicket(ticketId: string, _: AdminResult, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const body = String(fd.get('body') ?? '').trim();
  if (body.length < 2) return err('Réponse vide.');
  const t = await store().get('tickets', ticketId); if (!t) return err('Ticket introuvable.');
  await store().insert('ticket_messages', { ticket_id: t.id, author: 'admin', body });
  await store().update('tickets', { eq: { id: t.id } }, { status: 'answered' });
  if (t.user_id) await store().insert('notifications', { user_id: t.user_id, title: 'Réponse du support', body: `Nous avons répondu à « ${t.subject} ».`, link: `/compte/support?ticket=${t.id}`, read: false });
  await sendSimpleEmail(t.email, `Re : ${t.subject}`, 'Réponse du support', body, 'ticket_reply');
  revalidatePath('/admin/support'); return ok('Réponse envoyée au client.');
}
export async function setTicketStatus(id: string, status: 'open' | 'answered' | 'closed'): Promise<AdminResult> {
  await requireAdmin(); await store().update('tickets', { eq: { id } }, { status }); revalidatePath('/admin/support'); return ok('Ticket mis à jour.');
}
export async function markContactRead(id: string): Promise<AdminResult> {
  await requireAdmin(); await store().update('contact_messages', { eq: { id } }, { read: true }); revalidatePath('/admin/support'); return ok('Message marqué comme lu.');
}

/* ── E-mails ── */
export async function sendTestEmail(_: AdminResult, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const to = String(fd.get('to') ?? '').trim();
  if (!isEmail(to)) return err('Adresse invalide.');
  const status = await sendSimpleEmail(to, 'Test d’envoi OPALIS', 'Test d’envoi', 'Si vous lisez ce message, la configuration des e-mails fonctionne.', 'test');
  revalidatePath('/admin/emails');
  return status === 'failed' ? err('Échec de l’envoi : consultez le journal.') : ok(status === 'sent' ? 'E-mail envoyé.' : 'E-mail simulé (RESEND_API_KEY non configurée) et journalisé.');
}

/* ── Paramètres ── */
export async function saveSettingsAction(_: AdminResult, fd: FormData): Promise<AdminResult> {
  await requireAdmin();
  const g = (k: string) => String(fd.get(k) ?? '').trim();
  if (!isEmail(g('contact_email'))) return err('E-mail de contact invalide.');
  const socials = g('socials').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter(([l, h]) => l && /^https?:\/\//.test(h ?? '')).map(([label, href]) => ({ label, href }));
  const patch: Partial<StoreSettings> = {
    store_name: g('store_name') || 'OPALIS', tagline: g('tagline'), contact_email: g('contact_email'), contact_phone: g('contact_phone'), address: g('address'),
    announcement: { enabled: fd.get('ann_enabled') === 'on', text: g('ann_text'), link_label: g('ann_label'), link_href: g('ann_href') },
    socials, payments_test_mode: fd.get('payments_test_mode') === 'on',
  };
  await saveSettings(patch);
  revalidatePath('/', 'layout'); return ok('Paramètres enregistrés.');
}

/* ── Administrateurs ── */
export async function createAdmin(_: AdminResult, fd: FormData): Promise<AdminResult> {
  const me = await requireAdmin();
  if (me.role !== 'superadmin') return err('Seul un super-administrateur peut ajouter des administrateurs.');
  const email = String(fd.get('email') ?? '').trim().toLowerCase(), name = String(fd.get('name') ?? '').trim(), password = String(fd.get('password') ?? '');
  const role = fd.get('role') === 'superadmin' ? 'superadmin' : 'admin';
  if (!isEmail(email) || name.length < 2) return err('Nom et e-mail requis.');
  const existing = await store().findOne('users', { email });
  if (existing) { await store().update('users', { eq: { id: existing.id } }, { role }); revalidatePath('/admin/administrateurs'); return ok('Compte existant promu administrateur.'); }
  if (password.length < 10) return err('Mot de passe initial : 10 caractères minimum.');
  await store().insert('users', { email, name, phone: null, password_hash: await hashPassword(password), role, status: 'active', newsletter: false, avatar_seed: 0, last_login_at: null });
  revalidatePath('/admin/administrateurs'); return ok('Administrateur créé.');
}
export async function setAdminRole(userId: string, role: 'customer' | 'admin' | 'superadmin'): Promise<AdminResult> {
  const me = await requireAdmin();
  if (me.role !== 'superadmin') return err('Action réservée aux super-administrateurs.');
  if (userId === me.id) return err('Vous ne pouvez pas modifier votre propre rôle.');
  const { rows } = await store().list('users', { eq: { role: 'superadmin' } });
  if (role !== 'superadmin' && rows.length <= 1 && rows[0]?.id === userId) return err('Il doit rester au moins un super-administrateur.');
  await store().update('users', { eq: { id: userId } }, { role });
  revalidatePath('/admin/administrateurs'); return ok(role === 'customer' ? 'Droits d’administration retirés.' : 'Rôle mis à jour.');
}

/* ── Configuration SaaSPay (clés saisies par l’administrateur, conservées chiffrées) ── */
export async function saveSaspayAction(_: AdminResult, fd: FormData): Promise<AdminResult> {
  const u = await requireAdmin();
  if (u.role !== 'superadmin' && u.role !== 'admin') return err('Accès refusé.');
  if (process.env.SASPAY_SECRET_KEY) return err('Les clés sont définies dans les variables d’environnement Vercel : modifiez-les là-bas.');
  const environment = fd.get('environment') === 'live' ? 'live' : 'sandbox';
  const secretKey = String(fd.get('secret_key') ?? '').trim();
  const webhookSecret = String(fd.get('webhook_secret') ?? '').trim();
  if (secretKey && !/^sk_(live|test)_[A-Za-z0-9_-]{8,}$/.test(secretKey)) return err('Clé API invalide : elle commence par sk_live_ ou sk_test_.');
  if (secretKey && !secretKey.startsWith(environment === 'live' ? 'sk_live_' : 'sk_test_')) return err(environment === 'live' ? 'En production, utilisez une clé sk_live_.' : 'En test, utilisez une clé sk_test_.');
  if (webhookSecret && (webhookSecret.length < 16 || /\s/.test(webhookSecret))) return err('Secret de notification invalide : copiez-le tel quel depuis SaaSPay.');
  const prev = await getStoredPayment();
  if (!secretKey && prev.secretKey && prev.environment !== environment) return err('Vous changez d’environnement : collez la clé API correspondante.');
  const cfg: SaspayConfig = { ...(await saspayConfig()), env: environment, secretKey: secretKey || prev.secretKey, webhookSecret: webhookSecret || prev.webhookSecret };
  cfg.baseUrl = (process.env.SASPAY_API_BASE_URL || (environment === 'live' ? 'https://api.saspay.me/api/v1' : 'https://sandbox-api.saspay.me/api/v1')).replace(/\/$/, '');
  if (cfg.secretKey) {
    const check = await checkSaspaySetup(cfg);
    if (!check.keyOk) return err(check.keyError ?? 'Clé refusée par SaaSPay.');
  }
  await saveStoredPayment({ environment, secretKey: secretKey || undefined, webhookSecret: webhookSecret || undefined });
  revalidatePath('/admin', 'layout'); revalidatePath('/checkout');
  return ok(cfg.secretKey && cfg.webhookSecret ? 'Configuration SaaSPay enregistrée et vérifiée.' : 'Enregistré. Il manque encore un élément pour activer les paiements réels.');
}
export async function clearSaspayAction(): Promise<AdminResult> {
  await requireAdmin();
  const prev = await getStoredPayment();
  await saveStoredPayment({ environment: prev.environment, secretKey: null, webhookSecret: null });
  revalidatePath('/admin', 'layout'); revalidatePath('/checkout');
  return ok('Clés SaaSPay effacées.');
}
