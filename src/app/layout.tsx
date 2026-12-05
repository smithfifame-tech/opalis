import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { ToastProvider } from '@/components/ui/Toast';
import { CartProvider } from '@/components/cart/CartProvider';
import { RouteProgress } from '@/components/motion/RouteProgress';
import { StaleVersionGuard } from '@/components/motion/StaleVersionGuard';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: 'OPALIS — Ebooks, formations et services numériques', template: '%s · OPALIS' },
  description: 'Ebooks, formations vidéo, documents et prestations pour apprendre, créer et développer votre activité. Paiement Mobile Money sécurisé, accès immédiat.',
  openGraph: { type: 'website', locale: 'fr_FR', siteName: 'OPALIS' },
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#351269', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <RouteProgress />
        <StaleVersionGuard />
        <ToastProvider>
          <CartProvider>{children}</CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
