import 'server-only';
import { store } from './store';
import { formatPrice } from './format';
import { getSettings, siteUrl } from './settings';
import type { Order } from './types';

/* E-mails transactionnels : envoi via Resend si RESEND_API_KEY est défini,
   sinon simulation journalisée (visible dans Administration → E-mails). */

export async function sendEmail(to: string, subject: string, html: string, template: string) {
  const key = process.env.RESEND_API_KEY;
  let status: 'sent' | 'simulated' | 'failed' = 'simulated'; let error: string | null = null;
  if (key) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.EMAIL_FROM || 'OPALIS <onboarding@resend.dev>', to: [to], subject, html }),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) status = 'sent'; else { status = 'failed'; error = (await res.text()).slice(0, 300); }
    } catch (e) { status = 'failed'; error = (e as Error).message.slice(0, 300); }
  }
  await store().insert('email_logs', { to_email: to, subject, template, status, error }).catch(() => {});
  return status;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export type Banner = 'default' | 'order' | 'gift' | 'seller';
const BANNER_FOR: Record<string, Banner> = { order_paid: 'order', gift: 'gift', seller_sale: 'seller', seller_withdrawal: 'seller', seller_decision: 'seller', admin_seller: 'seller', admin_withdrawal: 'seller' };

export async function layout(title: string, body: string, cta?: { label: string; href: string }, banner: Banner = 'default') {
  const s = await getSettings();
  const img = `${siteUrl()}/brand/${banner === 'default' ? 'email-banner' : `email-${banner}`}.jpg`;
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#F4F0FC;font-family:Helvetica,Arial,sans-serif;color:#111111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E6E6E8;border-radius:12px;overflow:hidden">
<tr><td style="padding:0;line-height:0"><img src="${img}" width="560" alt="${esc(s.store_name)}" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:12px 12px 0 0"></td></tr>
<tr><td style="padding:24px 36px;border-bottom:1px solid #E6E6E8"><img src="${siteUrl()}/brand/opalis-symbole-color.png" width="30" height="30" alt="" style="vertical-align:middle;border:0;margin-right:10px"><span style="font-size:18px;font-weight:700;letter-spacing:.12em;color:#111111;vertical-align:middle">${esc(s.store_name)}</span></td></tr>
<tr><td style="padding:36px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;color:#351269">${esc(title)}</h1>
<div style="font-size:15px;line-height:1.65;color:#111111">${body}</div>
${cta ? `<p style="margin:28px 0 0"><a href="${cta.href}" style="display:inline-block;background:#111111;color:#FFFFFF;text-decoration:none;padding:14px 22px;border-radius:8px;font-weight:600">${esc(cta.label)}</a></p>` : ''}
</td></tr>
<tr><td style="padding:20px 36px;border-top:1px solid #E6E6E8;font-size:12px;color:#71717A">${esc(s.store_name)} · ${esc(s.address)} · ${esc(s.contact_email)}</td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendOrderPaidEmail(order: Order, codes: { code: string; title: string }[]) {
  const base = siteUrl();
  const { rows: items } = await store().list('order_items', { eq: { order_id: order.id } });
  const { rows: prods } = items.length ? await store().list('products', { in: { id: items.map((i) => i.product_id) } }) : { rows: [] };
  const { coverSrc } = await import('./media');
  const thumb = (pid: string) => { const p = prods.find((x) => x.id === pid); const c = coverSrc(p); return c ? `<img src="${c.startsWith('http') ? c : base + c}" width="44" height="58" alt="" style="display:block;width:44px;height:58px;object-fit:cover;border-radius:4px;border:0">` : `<div style="width:44px;height:58px;border-radius:4px;background:#6428C8"></div>`; };
  const list = items.map((i) => `<tr><td width="56" style="padding:10px 12px 10px 0;border-bottom:1px solid #E6E6E8">${thumb(i.product_id)}</td><td style="padding:10px 0;border-bottom:1px solid #E6E6E8">${esc(i.title)}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #E6E6E8;white-space:nowrap">${formatPrice(i.unit_price * i.quantity)}</td></tr>`).join('');
  const codeBlock = codes.length ? `<p style="margin:24px 0 8px"><strong>Vos codes d’accès uniques</strong></p>
  ${codes.map((c) => `<div style="margin:0 0 8px;padding:14px 16px;background:#F4F0FC;border-radius:8px"><div style="font-size:13px;color:#351269">${esc(c.title)}</div><div style="font-family:monospace;font-size:20px;letter-spacing:.12em;color:#111111;margin-top:4px">${c.code}</div></div>`).join('')}
  <p style="font-size:14px;color:#52525B">Saisissez ce code sur <a href="${base}/deblocage" style="color:#6428C8">${base.replace(/^https?:\/\//, '')}/deblocage</a> après connexion. Chaque code est utilisable une seule fois.</p>` : '';
  const giftNote = order.gift_email ? `<p style="padding:14px 16px;background:#F4F0FC;border-radius:8px">🎁 C’est un cadeau : <strong>${esc(order.gift_name ?? '')}</strong> (${esc(order.gift_email)}) vient de recevoir un e-mail avec ${codes.length > 1 ? 'les codes' : 'le code'} ci-dessous. Gardez-les au cas où il faudrait les lui renvoyer.</p>` : '';
  const html = await layout(`Commande ${order.number} confirmée`, `
    <p>Bonjour ${esc(order.name)},</p><p>Votre paiement a été vérifié auprès de la passerelle. Merci pour votre confiance.</p>${giftNote}
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px">${list}
    <tr><td></td><td style="padding:12px 0;font-weight:700">Total payé</td><td align="right" style="padding:12px 0;font-weight:700">${formatPrice(order.total)}</td></tr></table>
    ${codeBlock}`, { label: 'Accéder à ma bibliothèque', href: `${base}/compte/bibliotheque` }, 'order');
  return sendEmail(order.email, `Votre commande ${order.number} est confirmée`, html, 'order_paid');
}

/** E-mail au destinataire d'un cadeau : message personnel + codes à débloquer. */
export async function sendGiftEmail(order: Order, codes: { code: string; title: string }[]) {
  if (!order.gift_email || !codes.length) return;
  const base = siteUrl();
  const msg = order.gift_message ? `<blockquote style="margin:20px 0;padding:16px 20px;border-left:3px solid #6428C8;background:#F4F0FC;border-radius:0 8px 8px 0;font-style:italic;color:#351269">« ${esc(order.gift_message).replace(/\n/g, '<br>')} »<br><span style="font-style:normal;font-size:13px;color:#52525B">— ${esc(order.name)}</span></blockquote>` : '';
  const html = await layout(`${esc(order.name)} vous offre un cadeau`, `
    <p>Bonjour ${esc(order.gift_name ?? '')},</p>
    <p><strong>${esc(order.name)}</strong> vous a offert ${codes.length > 1 ? 'des contenus' : 'un contenu'} sur OPALIS.</p>${msg}
    ${codes.map((c) => `<div style="margin:0 0 8px;padding:14px 16px;background:#F4F0FC;border-radius:8px"><div style="font-size:13px;color:#351269">${esc(c.title)}</div><div style="font-family:monospace;font-size:20px;letter-spacing:.12em;color:#111111;margin-top:4px">${c.code}</div></div>`).join('')}
    <p style="font-size:14px;color:#52525B">Pour en profiter : créez votre compte gratuit avec cette adresse e-mail (${esc(order.gift_email)}) — votre cadeau s’ajoutera tout seul à votre bibliothèque. Vous pouvez aussi saisir le code sur ${base.replace(/^https?:\/\//, '')}/deblocage.</p>`,
    { label: 'Ouvrir mon cadeau', href: `${base}/connexion?mode=inscription&email=${encodeURIComponent(order.gift_email)}&next=/compte/bibliotheque` }, 'gift');
  return sendEmail(order.gift_email, `🎁 ${order.name} vous offre un cadeau sur OPALIS`, html, 'gift');
}

export async function sendPaymentFailedEmail(order: Order) {
  const html = await layout('Paiement non abouti', `<p>Bonjour ${esc(order.name)},</p><p>Le paiement de la commande <strong>${order.number}</strong> n’a pas pu être confirmé. Aucun montant n’a été prélevé par notre plateforme. Vous pouvez réessayer à tout moment.</p>`,
    { label: 'Réessayer le paiement', href: order.kind === 'boost' && order.number.startsWith('OPL-R') ? `${siteUrl()}/compte/reseaux` : order.kind === 'boost' ? `${siteUrl()}/vendeur/boosts` : order.kind === 'pro' ? `${siteUrl()}/vendeur/pro` : `${siteUrl()}/confirmation?commande=${order.number}&t=${order.access_token}` });
  return sendEmail(order.email, `Paiement non abouti — commande ${order.number}`, html, 'payment_failed');
}

export async function sendAdminOrderNotification(order: Order) {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL || (await getSettings()).contact_email;
  const html = await layout('Nouvelle commande payée', `<p>Commande <strong>${order.number}</strong> — ${formatPrice(order.total)} — ${esc(order.email)}${order.is_test ? ' (TEST)' : ''}.</p>`,
    { label: 'Voir la commande', href: `${siteUrl()}/admin/commandes?q=${order.number}` });
  return sendEmail(to, `Nouvelle commande ${order.number}`, html, 'admin_order');
}

export async function sendAdminWithdrawalNotification(seller: { shop_name: string; phone: string }, amount: number) {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL || (await getSettings()).contact_email;
  const html = await layout('Demande de retrait vendeur', `<p><strong>${esc(seller.shop_name)}</strong> demande un retrait de <strong>${formatPrice(amount)}</strong> vers ${esc(seller.phone)}.</p>`,
    { label: 'Traiter le retrait', href: `${siteUrl()}/admin/retraits` }, 'seller');
  return sendEmail(to, `Retrait demandé — ${seller.shop_name}`, html, 'admin_withdrawal');
}

export async function sendAdminSellerApplication(shopName: string, email: string) {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL || (await getSettings()).contact_email;
  const html = await layout('Nouvelle demande vendeur', `<p><strong>${esc(shopName)}</strong> (${esc(email)}) demande à vendre sur la plateforme.</p>`,
    { label: 'Examiner la demande', href: `${siteUrl()}/admin/vendeurs` }, 'seller');
  return sendEmail(to, `Demande vendeur — ${shopName}`, html, 'admin_seller');
}

export async function sendWelcomeEmail(name: string, email: string) {
  const html = await layout('Bienvenue', `<p>Bonjour ${esc(name)},</p><p>Votre compte est créé. Retrouvez vos achats, factures et formations dans votre espace client.</p>`,
    { label: 'Ouvrir mon espace', href: `${siteUrl()}/compte` });
  return sendEmail(email, 'Bienvenue sur OPALIS', html, 'welcome');
}

export async function sendSimpleEmail(to: string, subject: string, title: string, message: string, template: string, cta?: { label: string; href: string }) {
  const html = await layout(title, `<p>${esc(message).replace(/\n/g, '<br>')}</p>`, cta, BANNER_FOR[template] ?? 'default');
  return sendEmail(to, subject, html, template);
}
