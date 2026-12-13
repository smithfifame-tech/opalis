import 'server-only';
import { askClaude, parseJsonObject } from './ai';
import { store } from './store';
import { isPro } from './pro';
import { SITE_COLORS, isHex } from './sites';
import { SITE_TEMPLATES, findTemplate } from './site-templates';
import type { Seller } from './types';

/* Assistant IA des vendeurs Pro : il écrit à la place du vendeur, le vendeur relit et applique. */

const SYSTEM = `Tu es l'assistant des vendeurs d'OPALIS, une place de marché de produits numériques (ebooks, formations vidéo, modèles, services) au Bénin et en Afrique de l'Ouest francophone.
Les acheteurs paient en Mobile Money (MTN MoMo, Moov Money, Celtiis Cash) et reçoivent leur produit immédiatement.
Écris en français clair, chaleureux et professionnel, sans exagération ni fausse promesse (pas de revenus garantis, pas de faux témoignages). Prix en FCFA.`;

export function assertPro(seller: Seller) {
  if (!isPro(seller)) throw new Error('Fonction réservée à l’offre Pro. Activez-la dans « Offre Pro ».');
}

export interface SiteDraft { hero_title: string; tagline: string; about: string; announcement: string; cta_label: string; color: string; theme: 'light' | 'dark'; template?: string }

/** Crée le contenu et le style du mini-site à partir d'une courte description. */
export async function aiDesignSite(seller: Seller, brief: string): Promise<SiteDraft> {
  assertPro(seller);
  const { rows } = await store().list('products', { eq: { seller_id: seller.id, status: 'published' }, limit: 12 });
  const text = await askClaude(`Boutique : « ${seller.shop_name} » — domaine : ${seller.specialty || 'non précisé'}.
Présentation actuelle : ${seller.bio.slice(0, 800)}
Produits : ${rows.map((p) => `${p.title} (${p.type}, ${p.price} FCFA)`).join(' ; ') || 'aucun encore'}.
Ce que le vendeur veut : ${brief.slice(0, 800) || 'un site professionnel qui inspire confiance et donne envie d’acheter'}.

Conçois son mini-site de vente. Réponds UNIQUEMENT par un objet JSON :
{"hero_title":"titre d'accroche (max 60 caractères)","tagline":"sous-titre (max 110)","about":"texte « À propos » de 3 courts paragraphes séparés par \\n\\n","announcement":"bandeau d'annonce court (max 100) ou chaîne vide","cta_label":"texte du bouton principal (max 25)","template":"l'identifiant du modèle le plus adapté parmi : ${SITE_TEMPLATES.map((t) => `${t.id} (${t.pitch})`).join(' ; ')}","color":"une couleur parmi ${SITE_COLORS.map((c) => c.hex).join(', ')}","theme":"light ou dark"}`, 1500, SYSTEM);
  const d = parseJsonObject<Partial<SiteDraft>>(text);
  if (!d) throw new Error('L’IA n’a pas pu proposer de site. Réessayez.');
  return {
    hero_title: String(d.hero_title ?? '').slice(0, 80), tagline: String(d.tagline ?? '').slice(0, 120), about: String(d.about ?? '').slice(0, 3000),
    announcement: String(d.announcement ?? '').slice(0, 140), cta_label: String(d.cta_label ?? 'Voir les produits').slice(0, 30),
    color: isHex(d.color) ? d.color : '#6428C8', theme: d.theme === 'dark' ? 'dark' : 'light',
    template: findTemplate(d.template)?.id ?? 'atelier',
  };
}

export interface ProductDraft { subtitle: string; description: string; features: string[]; includes: string[]; faq: { q: string; a: string }[] }

/** Rédige (ou réécrit) la fiche d'un produit du vendeur. */
export async function aiWriteProduct(seller: Seller, productId: string, notes: string): Promise<ProductDraft> {
  assertPro(seller);
  const p = await store().get('products', productId);
  if (!p || p.seller_id !== seller.id) throw new Error('Produit introuvable.');
  const text = await askClaude(`Produit à vendre : « ${p.title} » — type : ${p.type} — prix : ${p.price} FCFA${p.level ? ` — niveau : ${p.level}` : ''}${p.pages ? ` — ${p.pages} pages` : ''}${p.duration ? ` — durée ${p.duration}` : ''}.
Description actuelle : ${p.description.slice(0, 1500) || '(vide)'}
Précisions du vendeur : ${notes.slice(0, 800) || '(aucune)'}

Rédige une fiche produit qui convertit. Réponds UNIQUEMENT par un objet JSON :
{"subtitle":"promesse en une phrase (max 150)","description":"description de 3 à 5 paragraphes séparés par \\n\\n : problème, solution, ce que l'acheteur saura faire, pour qui","features":["5 à 7 bénéfices concrets"],"includes":["ce qui est inclus, 3 à 6 éléments"],"faq":[{"q":"question fréquente","a":"réponse"}]}
3 à 4 questions dans la FAQ. N'invente aucun chiffre, aucune garantie ni aucun témoignage.`, 2500, SYSTEM);
  const d = parseJsonObject<Partial<ProductDraft>>(text);
  if (!d?.description) throw new Error('L’IA n’a pas pu rédiger la fiche. Réessayez.');
  const arr = (v: unknown, n: number) => (Array.isArray(v) ? v.map((x) => String(x).slice(0, 200)).filter(Boolean).slice(0, n) : []);
  return {
    subtitle: String(d.subtitle ?? '').slice(0, 180), description: String(d.description).slice(0, 6000),
    features: arr(d.features, 10), includes: arr(d.includes, 10),
    faq: (Array.isArray(d.faq) ? d.faq : []).slice(0, 6).map((x) => ({ q: String((x as { q?: string }).q ?? '').slice(0, 200), a: String((x as { a?: string }).a ?? '').slice(0, 800) })).filter((x) => x.q && x.a),
  };
}

/** Propose une réponse au dernier message d'un client (le vendeur relit avant d'envoyer). */
export async function aiSuggestReply(seller: Seller, conversationId: string): Promise<string> {
  assertPro(seller);
  const conv = await store().get('conversations', conversationId);
  if (!conv || conv.seller_id !== seller.id) throw new Error('Conversation introuvable.');
  const [{ rows: msgs }, product, { rows: catalog }] = await Promise.all([
    store().list('conversation_messages', { eq: { conversation_id: conv.id }, order: { column: 'created_at', ascending: false }, limit: 12 }),
    conv.product_id ? store().get('products', conv.product_id) : Promise.resolve(null),
    store().list('products', { eq: { seller_id: seller.id, status: 'published' }, limit: 15 }),
  ]);
  const history = msgs.reverse().map((m) => `${m.sender === 'customer' ? 'CLIENT' : 'VENDEUR'} : ${m.body.slice(0, 600)}`).join('\n');
  const text = await askClaude(`Tu réponds au nom de la boutique « ${seller.shop_name} ».
${product ? `Produit concerné : « ${product.title} » (${product.price} FCFA). ${product.subtitle}\nDescription : ${product.description.slice(0, 1200)}` : ''}
Autres produits : ${catalog.map((p) => `${p.title} (${p.price} FCFA)`).join(' ; ')}.
Rappels : paiement par Mobile Money sur le site uniquement, accès immédiat après paiement, jamais de paiement en dehors d'OPALIS.

Conversation :
${history}

Écris uniquement la réponse du vendeur au dernier message du client (2 à 6 phrases, ton aimable). Si tu ne connais pas une information, dis que tu vas vérifier plutôt que d'inventer.`, 700, SYSTEM);
  return text.trim().slice(0, 2000);
}
