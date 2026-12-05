import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth';
import { UnlockClient } from './UnlockClient';

export const metadata: Metadata = { title: 'Débloquer un produit' };
export const dynamic = 'force-dynamic';

export default async function UnlockPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const [user, sp] = await Promise.all([getCurrentUser(), searchParams]);
  return <UnlockClient loggedIn={!!user} initialCode={sp.code ?? ''} />;
}
