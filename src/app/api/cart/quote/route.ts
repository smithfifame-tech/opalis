import { handle, readJson, str } from '@/lib/api';
import { coverSrc } from '@/lib/media';
import { quoteCart } from '@/lib/orders';

export const dynamic = 'force-dynamic';

export const POST = handle(async (req: Request) => {
  const body = await readJson<{ items?: { productId: string; quantity: number }[]; coupon?: string }>(req);
  const items = (Array.isArray(body.items) ? body.items : []).slice(0, 30).map((i) => ({ productId: str(i?.productId, 64), quantity: Number(i?.quantity) || 1 }));
  const q = await quoteCart(items, str(body.coupon, 40) || null);
  return {
    lines: q.lines.map((l) => ({ productId: l.product.id, title: l.product.title, slug: l.product.slug, type: l.product.type, coverVariant: l.product.cover_variant, coverImage: coverSrc(l.product), quantity: l.quantity, unitPrice: l.unitPrice, compareAt: l.compareAt, lineTotal: l.lineTotal })),
    subtotal: q.subtotal, discount: q.discount, total: q.total, coupon: q.coupon,
  };
});
