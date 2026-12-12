import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/settings';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/compte', '/vendeur$', '/vendeur/', '/lecteur', '/api', '/checkout', '/panier', '/paiement', '/confirmation', '/deblocage'] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
