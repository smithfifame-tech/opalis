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
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
