import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth';
import { getPaymentMode } from '@/lib/payments';
import { CheckoutClient } from './CheckoutClient';

export const metadata: Metadata = { title: 'Paiement' };
export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const [user, mode] = await Promise.all([getCurrentUser(), getPaymentMode()]);
  return <CheckoutClient user={user ? { name: user.name, email: user.email, phone: user.phone } : null} mode={mode} />;
}
