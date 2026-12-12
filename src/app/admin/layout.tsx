import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/AdminShell';
import { requireAdmin } from '@/lib/auth';
import { after } from 'next/server';
import { store, isDemoMode } from '@/lib/store';

export const metadata: Metadata = { title: { default: 'Administration', template: '%s · Admin OPALIS' }, robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [pending, tickets, requests, sellers, payouts] = await Promise.all([
    store().list('orders', { eq: { status: 'pending_payment' }, limit: 1 }),
    store().list('tickets', { eq: { status: 'open' }, limit: 1 }),
    store().list('service_requests', { eq: { status: 'new' }, limit: 1 }),
    store().list('sellers', { eq: { status: 'pending' }, limit: 1 }),
    store().list('withdrawals', { eq: { status: 'requested' }, limit: 1 }),
  ]);
  const issues = await store().list('site_issues', { eq: { status: 'open' }, in: { severity: ['critical', 'high'] }, limit: 1 }).catch(() => ({ count: 0 }));
  // L'assistant IA se relance tout seul en arrière-plan si le dernier diagnostic a plus de 6 h (sans ralentir la page)
  after(async () => { try { const { scanIfStale } = await import('@/lib/monitor'); await scanIfStale(6); } catch (e) { console.error('[monitor]', e); } });
  return (
    <AdminShell user={{ name: user.name, email: user.email, role: user.role }} demo={isDemoMode()}
      badges={{ '/admin/commandes': pending.count, '/admin/support': tickets.count, '/admin/services': requests.count, '/admin/vendeurs': sellers.count, '/admin/retraits': payouts.count, '/admin/ia': issues.count }}>
      {children}
    </AdminShell>
  );
}
