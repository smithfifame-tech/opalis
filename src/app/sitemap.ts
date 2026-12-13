import type { MetadataRoute } from 'next';
import { store } from '@/lib/store';
import { siteUrl } from '@/lib/settings';

export const dynamic = 'force-dynamic';

/** Plan du site pour Google : pages publiques, fiches produits et boutiques certifiées. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();
  const pages = ['', '/boutique', '/formations', '/services', '/vendeurs', '/reseaux', '/ambassadeurs', '/devenir-vendeur', '/a-propos', '/contact'].map((p, i) => ({
    url: `${base}${p}`, lastModified: now, changeFrequency: (i < 5 ? 'daily' : 'monthly') as 'daily' | 'monthly', priority: i === 0 ? 1 : i < 5 ? 0.8 : 0.5,
  }));
  try {
    const [{ rows: products }, { rows: sellers }] = await Promise.all([
      store().list('products', { eq: { status: 'published' }, limit: 5000 }),
      store().list('sellers', { eq: { status: 'approved' }, limit: 1000 }),
    ]);
    return [
      ...pages,
      ...products.map((p) => ({ url: `${base}/produit/${p.slug}`, lastModified: new Date(p.updated_at), changeFrequency: 'weekly' as const, priority: 0.7 })),
      ...sellers.map((s) => ({ url: `${base}/vendeurs/${s.slug}`, lastModified: new Date(s.updated_at), changeFrequency: 'weekly' as const, priority: 0.6 })),
      ...sellers.map((s) => ({ url: `${base}/s/${s.slug}`, lastModified: new Date(s.updated_at), changeFrequency: 'weekly' as const, priority: 0.6 })),
    ];
  } catch { return pages; }
}
