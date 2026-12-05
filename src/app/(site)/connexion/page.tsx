import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser, isAdmin } from '@/lib/auth';
import { isDemoMode } from '@/lib/store';
import { DEMO_ACCOUNTS } from '@/lib/seed';
import { AuthClient } from './AuthClient';
import { PHOTOS } from '@/lib/photos';

export const metadata: Metadata = { title: 'Connexion' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; email?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const next = sp.next?.startsWith('/') && !sp.next.startsWith('//') ? sp.next : null;
  if (user) redirect(next ?? (isAdmin(user) ? '/admin' : '/compte'));
  return (
    <div className="grid min-h-[80vh] lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-14">
        <AuthClient next={next} initialMode={sp.mode === 'inscription' ? 'register' : 'login'} initialEmail={sp.email ?? ''} demo={isDemoMode() ? DEMO_ACCOUNTS : null} />
      </div>
      <div className="duotone relative hidden lg:block">
        <img src={PHOTOS.laptop.src} alt={PHOTOS.laptop.alt} />
        <div className="absolute inset-x-0 bottom-0 z-10 p-12 text-white">
          <p className="max-w-md text-3xl font-semibold leading-tight">Votre bibliothèque, vos formations et vos factures, au même endroit.</p>
          <p className="mt-3 text-white/70">Accès sécurisé sur tous vos appareils.</p>
        </div>
      </div>
    </div>
  );
}
