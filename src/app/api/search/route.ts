import { handle } from '@/lib/api';
import { listProducts, productsWhere } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req: Request) => {
  const q = new URL(req.url).searchParams.get('q')?.slice(0, 80) ?? '';
  const products = q.trim() ? (await listProducts({ q, perPage: 6 })).products : await productsWhere({ bestseller: true }, 5);
  return { results: products.map(({ id, slug, title, type, finalPrice, cover_variant, cover_image, subtitle }) => ({ id, slug, title, type, finalPrice, cover_variant, cover_image, subtitle })) };
});
