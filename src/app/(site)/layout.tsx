import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { getCurrentUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { isDemoMode } from '@/lib/store';
import { AffiliateTracker } from '@/components/layout/AffiliateTracker';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  return (
    <>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] btn-primary">Aller au contenu</a>
      <AnnouncementBar a={settings.announcement} demo={isDemoMode()} />
      <Header user={user ? { name: user.name, email: user.email, role: user.role } : null} />
      <main id="contenu" className="min-h-[60vh]">{children}</main>
      <Footer settings={settings} />
      <AffiliateTracker />
    </>
  );
}
