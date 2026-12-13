import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID || undefined,
  webpack(config) {
    config.resolve.alias = { ...(config.resolve.alias || {}), '@': path.join(root, 'src') };
    return config;
  },
  experimental: {
    serverActions: { bodySizeLimit: '4mb' },
  },
  // Les fichiers de démonstration (PDF, vidéo) ne sont JAMAIS publics : ils sont servis par l'API après contrôle d'accès.
  outputFileTracingIncludes: {
    '/api/content/[productId]': ['./content/**/*'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
          // Navigation HTTPS imposée (2 ans), isolation des fenêtres, restrictions de base du contenu
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self' https:; upgrade-insecure-requests" },
        ],
      },
      {
        // Espaces privés : jamais indexés par les moteurs de recherche
        source: '/(admin|compte|vendeur|lecteur)/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
};

export default nextConfig;
