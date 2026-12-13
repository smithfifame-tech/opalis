'use server';
import { revalidatePath } from 'next/cache';
import { requireSeller } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { cleanSite, sitePath } from '@/lib/sites';
import { isPro } from '@/lib/pro';
import type { ProductDraft, SiteDraft } from '@/lib/seller-ai';

type R = { ok?: boolean; error?: string; message?: string } | null;
const fail = (e: unknown): { error: string } => ({ error: (e as Error).message || 'Action impossible pour le moment.' });

/* ── Mon site : apparence et contenus ── */
export async function saveSiteAction(_: R, fd: FormData): Promise<R> {
  const { seller } = await requireSeller();
  const input: Record<string, unknown> = {};
  for (const k of ['template', 'tagline', 'hero_title', 'cta_label', 'about', 'announcement', 'color', 'theme', 'font', 'whatsapp', 'instagram', 'tiktok', 'email', 'featured_product_id']) {
    const v = fd.get(k); if (typeof v === 'string') input[k] = v;
  }
  input.show_reviews = fd.get('show_reviews') === 'on';
  const custom = String(fd.get('color_custom') ?? '');
  if (fd.get('color') === 'custom' && /^#[0-9a-f]{6}$/i.test(custom)) input.color = custom;
  if (input.featured_product_id) {
    const p = await store().get('products', String(input.featured_product_id));
    if (!p || p.seller_id !== seller.id) input.featured_product_id = '';
  }
  const name = String(fd.get('shop_name') ?? '').trim().slice(0, 60);
  if (name && name.length < 3) return { error: 'Le nom du site doit contenir au moins 3 caractères.' };
  let site;
  try { site = cleanSite(input, seller.site ?? {}, { pro: isPro(seller) }); } catch (e) { return fail(e); }
  await store().update('sellers', { eq: { id: seller.id } }, { site, ...(name && name !== seller.shop_name ? { shop_name: name } : {}) });
  revalidatePath(sitePath(seller.slug), 'layout'); revalidatePath('/vendeur', 'layout'); revalidatePath(`/vendeurs/${seller.slug}`);
  return { ok: true, message: 'Votre site est à jour.' };
}

/* ── Offre Pro ── */
export async function subscribeProAction(months: number, method: 'wallet' | 'mobile_money'): Promise<R & { redirectUrl?: string }> {
  const { user, seller } = await requireSeller();
  try {
    if (method === 'wallet') {
      const { subscribeWithWallet } = await import('@/lib/pro');
      const sub = await subscribeWithWallet(seller, Math.round(Number(months)));
      revalidatePath('/vendeur', 'layout');
      return { ok: true, message: `Offre Pro active jusqu’au ${new Date(sub!.ends_at!).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.` };
    }
    const { createProOrder } = await import('@/lib/pro');
    const { initPayment } = await import('@/lib/payments');
    const order = await createProOrder(seller, user, Math.round(Number(months)));
    const { redirectUrl } = await initPayment(order);
    return { ok: true, redirectUrl };
  } catch (e) { return fail(e); }
}

/* ── Assistant IA (Pro) ── */
export async function aiDesignSiteAction(brief: string): Promise<{ draft?: SiteDraft; error?: string }> {
  const { seller } = await requireSeller();
  try { const { aiDesignSite } = await import('@/lib/seller-ai'); return { draft: await aiDesignSite(seller, String(brief ?? '')) }; }
  catch (e) { return fail(e); }
}

export async function applySiteDraftAction(draft: SiteDraft): Promise<R> {
  const { seller } = await requireSeller();
  const { assertPro } = await import('@/lib/seller-ai');
  try { assertPro(seller); } catch (e) { return fail(e); }
  const d = draft as Partial<SiteDraft>;
  const input: Record<string, unknown> = {};
  for (const k of ['hero_title', 'tagline', 'about', 'announcement', 'cta_label', 'color', 'theme', 'template'] as const) if (typeof d[k] === 'string') input[k] = d[k];
  let site;
  try { site = cleanSite(input, seller.site ?? {}, { pro: true }); } catch (e) { return fail(e); }
  await store().update('sellers', { eq: { id: seller.id } }, { site });
  revalidatePath(sitePath(seller.slug), 'layout'); revalidatePath('/vendeur/site');
  return { ok: true, message: 'Le site proposé par l’IA est en ligne.' };
}

export async function aiWriteProductAction(productId: string, notes: string): Promise<{ draft?: ProductDraft; error?: string }> {
  const { seller } = await requireSeller();
  try { const { aiWriteProduct } = await import('@/lib/seller-ai'); return { draft: await aiWriteProduct(seller, String(productId), String(notes ?? '')) }; }
  catch (e) { return fail(e); }
}

export async function applyProductDraftAction(productId: string, draft: ProductDraft): Promise<R> {
  const { seller } = await requireSeller();
  const { assertPro } = await import('@/lib/seller-ai');
  try { assertPro(seller); } catch (e) { return fail(e); }
  const p = await store().get('products', String(productId));
  if (!p || p.seller_id !== seller.id) return { error: 'Produit introuvable.' };
  const list = (v: unknown, n: number) => (Array.isArray(v) ? v.map((x) => String(x).trim().slice(0, 200)).filter(Boolean).slice(0, n) : []);
  const description = String(draft?.description ?? '').trim().slice(0, 6000);
  if (description.length < 60) return { error: 'Description trop courte.' };
  await store().update('products', { eq: { id: p.id } }, {
    subtitle: String(draft.subtitle ?? p.subtitle).slice(0, 180), description,
    features: list(draft.features, 12), includes: list(draft.includes, 12),
    faq: (Array.isArray(draft.faq) ? draft.faq : []).slice(0, 8).map((x) => ({ q: String(x.q ?? '').slice(0, 200), a: String(x.a ?? '').slice(0, 800) })).filter((x) => x.q && x.a),
  });
  revalidatePath(`/produit/${p.slug}`); revalidatePath(sitePath(seller.slug), 'layout'); revalidatePath('/vendeur/produits');
  return { ok: true, message: `Fiche « ${p.title} » mise à jour.` };
}

export async function aiReplyAction(conversationId: string): Promise<{ text?: string; error?: string }> {
  const { seller } = await requireSeller();
  try { const { aiSuggestReply } = await import('@/lib/seller-ai'); return { text: await aiSuggestReply(seller, String(conversationId)) }; }
  catch (e) { return fail(e); }
}
