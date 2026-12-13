'use server';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { slugify } from '@/lib/format';
import { getSellerByUser, marketplaceConfig, requestWithdrawal, requireSeller, uniqueShopSlug } from '@/lib/marketplace';
import { normalizePhone, saspayNetworks } from '@/lib/payments';
import { deleteStoredFile, uploadProductFile } from '@/lib/storage';
import type { Product, ProductType } from '@/lib/types';
import { boostWithWallet, createBoostOrder } from '@/lib/boosts';
import { initPayment } from '@/lib/payments';

export type SellerResult = { ok?: boolean; error?: string; message?: string; id?: string } | null;
const ok = (message: string, id?: string): SellerResult => ({ ok: true, message, id });
const err = (error: string): SellerResult => ({ error });
const s = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? '').trim().slice(0, max);

/* ── Demande de certification ── */
export async function applyAsSellerAction(_: SellerResult, fd: FormData): Promise<SellerResult> {
  const user = await getCurrentUser();
  if (!user) return err('Connectez-vous pour envoyer votre demande.');
  if (!(await marketplaceConfig()).enabled) return err('Les nouvelles boutiques sont temporairement fermées.');
  const existing = await getSellerByUser(user.id);
  if (existing && existing.status !== 'rejected') return err('Une demande existe déjà pour ce compte.');
  const shop = s(fd, 'shop_name', 60), legal = s(fd, 'legal_name', 120), bio = s(fd, 'bio', 1200), specialty = s(fd, 'specialty', 80);
  const phone = normalizePhone(s(fd, 'phone', 30)), network = s(fd, 'network', 30);
  if (shop.length < 3) return err('Le nom de la boutique doit contenir au moins 3 caractères.');
  if (legal.length < 3) return err('Indiquez votre nom complet (ou celui de votre entreprise).');
  if (bio.length < 40) return err('Présentez votre activité en quelques phrases (40 caractères minimum).');
  if (!/^\+\d{10,15}$/.test(phone)) return err('Numéro Mobile Money invalide. Exemple : +229 01 97 00 00 00.');
  if (!(await saspayNetworks()).some((n) => n.code === network)) return err('Choisissez votre opérateur Mobile Money.');
  if (fd.get('terms') !== 'on') return err('Vous devez accepter les conditions des vendeurs.');
  const doc = fd.get('id_document');
  if (!(doc instanceof File) || !doc.size) return err('Ajoutez une photo de votre pièce d’identité.');
  if (doc.size > 4 * 1024 * 1024) return err('Pièce d’identité trop lourde (4 Mo maximum).');
  if (!/^image\/|application\/pdf/.test(doc.type)) return err('La pièce d’identité doit être une image ou un PDF.');
  const up = await uploadProductFile(user.id, doc, 'kyc');
  const photo = fd.get('logo');
  let logoPath: string | null = null;
  if (photo instanceof File && photo.size) {
    if (!/^image\/(jpeg|png|webp)$/.test(photo.type) || photo.size > 3 * 1024 * 1024) return err('Photo de profil : image JPG, PNG ou WebP de 3 Mo maximum.');
    logoPath = (await uploadProductFile(user.id, photo, 'covers')).path;
  }
  const data = { shop_name: shop, legal_name: legal, bio, specialty, phone, network, country: 'BJ', id_document: up.path, status: 'pending' as const, review_note: null };
  if (existing) {
    if (existing.id_document) await deleteStoredFile(existing.id_document);
    if (logoPath && existing.logo) await deleteStoredFile(existing.logo).catch(() => {});
    await store().update('sellers', { eq: { id: existing.id } }, { ...data, ...(logoPath ? { logo: logoPath } : {}), slug: await uniqueShopSlug(shop, existing.id) });
  } else {
    await store().insert('sellers', { ...data, user_id: user.id, slug: await uniqueShopSlug(shop), logo: logoPath, banner: null, commission_percent: null, approved_at: null });
  }
  const { sendAdminSellerApplication } = await import('@/lib/emails');
  await sendAdminSellerApplication(shop, user.email).catch(() => {});
  revalidatePath('/devenir-vendeur'); revalidatePath('/admin/vendeurs');
  return ok('Demande envoyée. Nous vous répondons par e-mail après vérification.');
}

/* ── Produits du vendeur ── */
const TYPES: ProductType[] = ['ebook', 'course', 'document', 'service'];
export async function saveSellerProductAction(productId: string | null, _: SellerResult, fd: FormData): Promise<SellerResult> {
  const { seller } = await requireSeller();
  const title = s(fd, 'title', 120), subtitle = s(fd, 'subtitle', 180), description = s(fd, 'description', 6000);
  const type = s(fd, 'type', 20) as ProductType;
  const price = Math.round(Number(s(fd, 'price', 12)));
  const compare = Math.round(Number(s(fd, 'compare_at_price', 12))) || null;
  if (title.length < 4) return err('Le titre doit contenir au moins 4 caractères.');
  if (!TYPES.includes(type)) return err('Type de produit invalide.');
  if (!Number.isFinite(price) || price < 500) return err('Prix minimum : 500 FCFA.');
  if (compare !== null && compare <= price) return err('Le prix barré doit être supérieur au prix de vente.');
  if (description.length < 60) return err('Décrivez votre produit (60 caractères minimum).');
  const category = s(fd, 'category_id', 64) || null;
  if (category && !(await store().get('categories', category))) return err('Catégorie inconnue.');
  const list = (k: string) => s(fd, k, 3000).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12);
  const level = s(fd, 'level', 20);
  const status = fd.get('status') === 'published' ? 'published' : 'draft';
  const patch = {
    title, subtitle, description, type, price, compare_at_price: compare, category_id: category,
    level: (['Débutant', 'Intermédiaire', 'Avancé'].includes(level) ? level : null) as never,
    format: s(fd, 'format', 60) || null, pages: Number(s(fd, 'pages', 6)) || null, duration: s(fd, 'duration', 30) || null,
    delivery_days: type === 'service' ? Number(s(fd, 'delivery_days', 4)) || 7 : null,
    features: list('features'), includes: list('includes'), status: status as 'published' | 'draft',
  };
  if (productId) {
    const p = await store().get('products', productId);
    if (!p || p.seller_id !== seller.id) return err('Produit introuvable.');
    const missing = status === 'published' ? publishBlockers({ ...p, type }) : [];
    if (missing.length) return err(`Avant de publier : ${missing.join(', ')}.`);
    await store().update('products', { eq: { id: productId } }, patch);
    revalidatePath('/vendeur', 'layout'); revalidatePath(`/produit/${p.slug}`);
    return ok(status === 'published' ? 'Produit enregistré et publié.' : 'Brouillon enregistré.', productId);
  }
  let slug = slugify(title).slice(0, 70) || 'produit';
  for (let i = 2; await store().findOne('products', { slug }); i++) slug = `${slugify(title).slice(0, 64)}-${i}`;
  const created = await store().insert('products', {
    ...patch, status: 'draft', slug, views: 0, boosted_until: null, seller_id: seller.id, currency: 'XOF', language: 'Français', cover_variant: Math.floor(Math.random() * 16),
    cover_image: null, preview_path: null, badge: null, featured: false, bestseller: false, curriculum: [], faq: [], file_path: null, file_name: null,
    video_chapters: [], rating: 5, reviews_count: 0, sales_count: 0,
  });
  revalidatePath('/vendeur', 'layout');
  return ok('Étape 1 terminée : ajoutez maintenant votre photo de couverture.', created.id);
}

/** Ce qu'il manque pour qu'un produit vendeur puisse être mis en ligne. */
function publishBlockers(p: Pick<Product, 'type' | 'cover_image' | 'file_path'>) {
  const out: string[] = [];
  if (!p.cover_image) out.push('ajoutez la photo de couverture');
  if (p.type !== 'service' && !p.file_path) out.push(p.type === 'course' ? 'ajoutez la vidéo de la formation' : 'ajoutez le fichier du produit');
  return out;
}

/** Dernière étape de l'assistant : mise en ligne (le choix « booster » se fait juste après). */
export async function publishSellerProductAction(productId: string): Promise<SellerResult> {
  const { seller } = await requireSeller();
  const p = await store().get('products', productId);
  if (!p || p.seller_id !== seller.id) return err('Produit introuvable.');
  const missing = publishBlockers(p);
  if (missing.length) return err(`Avant de publier : ${missing.join(', ')}.`);
  if (p.status !== 'published') await store().update('products', { eq: { id: p.id } }, { status: 'published' });
  revalidatePath('/vendeur', 'layout'); revalidatePath('/boutique'); revalidatePath('/'); revalidatePath(`/produit/${p.slug}`); revalidatePath(`/vendeurs/${seller.slug}`);
  return ok('Votre produit est en ligne.', p.id);
}

/* ── Boost ── */
export type BoostResult = { ok?: boolean; error?: string; message?: string; redirectUrl?: string } | null;
export async function boostProductAction(productId: string, days: number, method: 'wallet' | 'mobile_money'): Promise<BoostResult> {
  const { user, seller } = await requireSeller();
  try {
    if (method === 'wallet') {
      const b = await boostWithWallet(seller, productId, Math.round(Number(days)));
      revalidatePath('/vendeur', 'layout'); revalidatePath('/'); revalidatePath('/boutique');
      return { ok: true, message: `Boost activé jusqu’au ${new Date(b!.ends_at!).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.` };
    }
    const order = await createBoostOrder(seller, user, productId, Math.round(Number(days)));
    const { redirectUrl } = await initPayment(order);
    return { ok: true, redirectUrl };
  } catch (e) { return { error: (e as Error).message || 'Boost impossible pour le moment.' }; }
}

export async function toggleSellerProductAction(productId: string): Promise<SellerResult> {
  const { seller } = await requireSeller();
  const p = await store().get('products', productId);
  if (!p || p.seller_id !== seller.id) return err('Produit introuvable.');
  const next = p.status === 'published' ? 'draft' : 'published';
  const missing = next === 'published' ? publishBlockers(p) : [];
  if (missing.length) return err(`Avant de publier : ${missing.join(', ')}.`);
  await store().update('products', { eq: { id: productId } }, { status: next });
  revalidatePath('/vendeur', 'layout'); revalidatePath('/boutique');
  return ok(next === 'published' ? 'Produit publié.' : 'Produit masqué de la boutique.');
}

/* ── Boutique ── */
export async function saveShopAction(_: SellerResult, fd: FormData): Promise<SellerResult> {
  const { seller } = await requireSeller();
  const shop = s(fd, 'shop_name', 60), bio = s(fd, 'bio', 1200), specialty = s(fd, 'specialty', 80);
  const phone = normalizePhone(s(fd, 'phone', 30)), network = s(fd, 'network', 30);
  if (shop.length < 3) return err('Nom de boutique trop court.');
  if (bio.length < 40) return err('Présentation trop courte (40 caractères minimum).');
  if (!/^\+\d{10,15}$/.test(phone)) return err('Numéro Mobile Money invalide.');
  if (!(await saspayNetworks()).some((n) => n.code === network)) return err('Opérateur Mobile Money invalide.');
  const patch: Record<string, unknown> = { shop_name: shop, bio, specialty, phone, network };
  // WhatsApp public (facultatif) et part reversée aux ambassadeurs
  const wa = s(fd, 'whatsapp', 30);
  if (wa) { const n = normalizePhone(wa); if (!/^\+\d{10,15}$/.test(n)) return err('Numéro WhatsApp invalide. Exemple : +229 01 97 00 00 00.'); patch.whatsapp = n; } else patch.whatsapp = null;
  if (fd.has('ambassador_percent')) {
    const raw = s(fd, 'ambassador_percent', 5);
    const v = Math.round(Number(raw));
    if (raw === '' || !Number.isFinite(v) || v < 0 || v > 50) return err('Commission ambassadeurs : entre 0 et 50 %.');
    patch.ambassador_percent = v;
  }
  if (shop !== seller.shop_name) patch.slug = await uniqueShopSlug(shop, seller.id);
  const logo = fd.get('logo');
  if (logo instanceof File && logo.size) {
    if (!logo.type.startsWith('image/') || logo.size > 2 * 1024 * 1024) return err('Logo : image de 2 Mo maximum.');
    const up = await uploadProductFile(seller.id, logo, 'covers');
    if (seller.logo) await deleteStoredFile(seller.logo);
    patch.logo = up.path;
  }
  await store().update('sellers', { eq: { id: seller.id } }, patch as never);
  revalidatePath('/vendeur', 'layout'); revalidatePath(`/vendeurs/${seller.slug}`);
  return ok('Boutique mise à jour.');
}

/* ── Photo de profil et couverture de la boutique (enregistrées dès la sélection) ── */
export async function uploadShopImageAction(kind: 'logo' | 'banner', fd: FormData): Promise<SellerResult> {
  const { seller } = await requireSeller();
  if (kind !== 'logo' && kind !== 'banner') return err('Type d’image inconnu.');
  const file = fd.get('image');
  if (!(file instanceof File) || !file.size) return err('Choisissez une image.');
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return err('Format accepté : JPG, PNG ou WebP.');
  if (file.size > 3 * 1024 * 1024) return err('Image trop lourde (3 Mo maximum).');
  const up = await uploadProductFile(seller.id, file, 'covers');
  const old = seller[kind];
  await store().update('sellers', { eq: { id: seller.id } }, { [kind]: up.path } as never);
  if (old) await deleteStoredFile(old).catch(() => {});
  revalidatePath('/vendeur', 'layout'); revalidatePath(`/vendeurs/${seller.slug}`); revalidatePath('/', 'layout');
  return ok(kind === 'logo' ? 'Photo de profil mise à jour.' : 'Couverture de la boutique mise à jour.');
}

export async function removeShopImageAction(kind: 'logo' | 'banner'): Promise<SellerResult> {
  const { seller } = await requireSeller();
  if (kind !== 'logo' && kind !== 'banner') return err('Type d’image inconnu.');
  const old = seller[kind];
  if (!old) return ok('Rien à retirer.');
  await store().update('sellers', { eq: { id: seller.id } }, { [kind]: null } as never);
  await deleteStoredFile(old).catch(() => {});
  revalidatePath('/vendeur', 'layout'); revalidatePath(`/vendeurs/${seller.slug}`);
  return ok(kind === 'logo' ? 'Photo de profil retirée.' : 'Couverture retirée : la couverture automatique est utilisée.');
}

/* ── Retraits ── */
export async function requestWithdrawalAction(_: SellerResult, fd: FormData): Promise<SellerResult> {
  const { seller } = await requireSeller();
  try {
    const amount = Number(String(fd.get('amount') ?? '').replace(/[^\d]/g, ''));
    await requestWithdrawal(seller, amount);
    revalidatePath('/vendeur', 'layout');
    return ok('Demande de retrait envoyée. Vous serez notifié dès l’envoi sur votre Mobile Money.');
  } catch (e) { return err((e as Error).message); }
}


/* ── Page Facebook : on enregistre uniquement l'adresse publique de la page ── */
export async function saveFacebookPageAction(_: SellerResult, fd: FormData): Promise<SellerResult> {
  const { seller } = await requireSeller();
  const { normalizeFacebookUrl } = await import('@/lib/facebook');
  const url = normalizeFacebookUrl(s(fd, 'facebook_page_url', 300));
  if (!url) return err('Adresse de page Facebook invalide. Exemple : https://www.facebook.com/MaBoutique');
  const name = s(fd, 'facebook_page_name', 80) || null;
  await store().update('sellers', { eq: { id: seller.id } }, { facebook_page_url: url, facebook_page_name: name });
  revalidatePath('/vendeur', 'layout'); revalidatePath(`/vendeurs/${seller.slug}`); revalidatePath('/');
  return ok('Page Facebook liée à votre boutique.');
}

export async function unlinkFacebookPageAction(): Promise<SellerResult> {
  const { seller } = await requireSeller();
  await store().update('sellers', { eq: { id: seller.id } }, { facebook_page_url: null, facebook_page_name: null });
  revalidatePath('/vendeur', 'layout'); revalidatePath(`/vendeurs/${seller.slug}`); revalidatePath('/');
  return ok('Page Facebook retirée de votre boutique.');
}
