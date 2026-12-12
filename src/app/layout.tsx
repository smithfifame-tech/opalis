import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Bricolage_Grotesque } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/components/ui/Toast';
import { CartProvider } from '@/components/cart/CartProvider';
import { RouteProgress } from '@/components/motion/RouteProgress';
import { StaleVersionGuard } from '@/components/motion/StaleVersionGuard';
import { MonitorReporter } from '@/components/monitor/MonitorReporter';

/** Police des grands titres de l'accueil (caractère « créateurs », bien lisible en grand). */
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: 'OPALIS — La place de marché des produits digitaux', template: '%s · OPALIS' },
  description: 'Achetez et vendez ebooks, formations vidéo, modèles et services numériques. Boutiques de créateurs certifiés, paiement Mobile Money sécurisé, accès immédiat.',
  openGraph: { type: 'website', locale: 'fr_FR', siteName: 'OPALIS' },
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#351269', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable} ${display.variable}`}>
      <body>
        <RouteProgress />
        <StaleVersionGuard />
        <MonitorReporter />
        <ToastProvider>
          <CartProvider>{children}</CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
