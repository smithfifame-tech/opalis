import 'server-only';
import { shopLogoSrc } from './media';
import { store } from './store';
import { effectivePrice } from './pricing';
import type { Category, Faq, Product, ProductType, Promotion, Review, Seller } from './types';

export interface ProductView extends Product { finalPrice: number; compareAt: number | null; categoryName: string | null; promoPercent: number | null; /** fin de la promotion en cours (compte à rebours) */ promoEndsAt: string | null; /** vente flash lancée par le vendeur */ flash: boolean; sellerName: string | null; sellerSlug: string | null; sellerLogo: string | null; sponsored: boolean }

export async function activePromotions(): Promise<Promotion[]> {
  return (await store().list('promotions', { eq: { active: true } })).rows;
}

export async function decorate(products: Product[]): Promise<ProductView[]> {
  const sellerIds = [...new Set(products.map((p) => p.seller_id).filter(Boolean))] as string[];
  const [promos, { rows: cats }, { rows: sellers }] = await Promise.all([activePromotions(), store().list('categories'),
    sellerIds.length ? store().list('sellers', { in: { id: sellerIds } }) : Promise.resolve({ rows: [] as Seller[] })]);
  return products.map((p) => {
    const e = effectivePrice(p, promos);
    const s = p.seller_id ? sellers.find((x) => x.id === p.seller_id) : null;
    return { ...p, finalPrice: e.price, compareAt: e.compareAt, promoPercent: e.promo?.percent ?? null, promoEndsAt: e.promo?.ends_at ?? null, flash: Boolean(e.promo?.seller_id), categoryName: cats.find((c) => c.id === p.category_id)?.name ?? null,
      sellerName: s?.status === 'approved' ? s.shop_name : null, sellerSlug: s?.status === 'approved' ? s.slug : null, sellerLogo: s?.status === 'approved' ? shopLogoSrc(s) : null,
      sponsored: Boolean(p.boosted_until && new Date(p.boosted_until).getTime() > Date.now()), views: p.views ?? 0 };
  });
}

export type SortKey = 'populaires' | 'nouveautes' | 'prix-asc' | 'prix-desc' | 'notes';
export interface CatalogFilters { q?: string; type?: ProductType | ''; category?: string; sort?: SortKey; page?: number; perPage?: number; maxPrice?: number; level?: string }

export async function listProducts(f: CatalogFilters = {}) {
  const { rows: cats } = await store().list('categories');
  const category = f.category ? cats.find((c) => c.slug === f.category) : undefined;
  const order: Record<SortKey, { column: keyof Product & string; ascending: boolean }> = {
    populaires: { column: 'sales_count', ascending: false }, nouveautes: { column: 'created_at', ascending: false },
    'prix-asc': { column: 'price', ascending: true }, 'prix-desc': { column: 'price', ascending: false }, notes: { column: 'rating', ascending: false },
  };
  const perPage = f.perPage ?? 9;
  const page = Math.max(1, f.page ?? 1);
  const { rows, count } = await store().list('products', {
    eq: { status: 'published', ...(f.type ? { type: f.type } : {}), ...(category ? { category_id: category.id } : {}), ...(f.level ? { level: f.level } : {}) },
    lte: f.maxPrice ? { price: f.maxPrice } : undefined,
    search: f.q ? { columns: ['title', 'subtitle', 'description'], term: f.q } : undefined,
    order: order[f.sort ?? 'populaires'], limit: perPage, offset: (page - 1) * perPage,
  });
  return { products: await decorate(rows), total: count, page, pages: Math.max(1, Math.ceil(count / perPage)), category };
}

export async function productsWhere(eq: Partial<Record<keyof Product & string, unknown>>, limit = 8, orderCol: keyof Product & string = 'sales_count') {
  const { rows } = await store().list('products', { eq: { status: 'published', ...eq }, order: { column: orderCol, ascending: false }, limit });
  return decorate(rows);
}

export async function getProductBySlug(slug: string) {
  const p = await store().findOne('products', { slug });
  if (!p || p.status !== 'published') return null;
  return (await decorate([p]))[0];
}

export async function getProductById(id: string) {
  const p = await store().get('products', id);
  return p ? (await decorate([p]))[0] : null;
}

export async function getCategories(kind?: ProductType): Promise<(Category & { count: number })[]> {
  const [{ rows: cats }, { rows: prods }] = await Promise.all([
    store().list('categories', { eq: kind ? { kind } : {}, order: { column: 'sort' } }),
    store().list('products', { eq: { status: 'published' } }),
  ]);
  return cats.map((c) => ({ ...c, count: prods.filter((p) => p.category_id === c.id).length }));
}

export async function getReviews(productId: string): Promise<Review[]> {
  return (await store().list('reviews', { eq: { product_id: productId, status: 'published' }, order: { column: 'created_at', ascending: false } })).rows;
}

export async function getSimilar(p: Product, limit = 4) {
  const { rows } = await store().list('products', { eq: { status: 'published', type: p.type }, neq: { id: p.id }, order: { column: 'sales_count', ascending: false }, limit });
  return decorate(rows);
}

export async function getFaqs(scope?: Faq['scope'] | Faq['scope'][]) {
  const { rows } = await store().list('faqs', { in: scope ? { scope: Array.isArray(scope) ? scope : [scope] } : undefined, order: { column: 'sort' } });
  return rows;
}

export async function getTestimonials() {
  return (await store().list('testimonials', { eq: { featured: true }, order: { column: 'created_at', ascending: false } })).rows;
}

export async function typeCounts() {
  const { rows } = await store().list('products', { eq: { status: 'published' } });
  const out: Record<ProductType, number> = { ebook: 0, course: 0, document: 0, service: 0 };
  for (const p of rows) out[p.type]++;
  return out;
}
