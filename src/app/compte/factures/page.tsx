import Link from 'next/link';
import { Download, FileText } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { PageTitle } from '@/components/account/Shell';
import { formatDate, formatPrice } from '@/lib/format';

export const metadata = { title: 'Factures' };

export default async function InvoicesPage() {
  const user = await requireUser();
  const { rows } = await store().list('orders', { eq: { user_id: user.id, status: 'paid' }, order: { column: 'paid_at', ascending: false } });
  return (
    <>
      <PageTitle title="Factures" intro="Téléchargez ou imprimez les factures de vos commandes payées." />
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="hidden bg-neutral-50 text-left text-xs uppercase tracking-wider text-neutral-500 sm:table-header-group">
            <tr><th className="px-5 py-3">Facture</th><th className="px-5 py-3">Date</th><th className="px-5 py-3 text-right">Montant</th><th className="px-5 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map((o) => (
              <tr key={o.id} className="grid grid-cols-2 gap-1 p-4 sm:table-row sm:p-0">
                <td className="sm:px-5 sm:py-4"><span className="flex items-center gap-2 font-medium"><FileText size={16} className="text-violet" />FAC-{o.number.replace('OPL-', '')}</span></td>
                <td className="text-right text-neutral-500 sm:px-5 sm:py-4 sm:text-left">{formatDate(o.paid_at)}</td>
                <td className="font-semibold tabular sm:px-5 sm:py-4 sm:text-right">{formatPrice(o.total)}</td>
                <td className="text-right sm:px-5 sm:py-4"><Link href={`/compte/factures/${o.id}`} className="btn-outline btn-sm"><Download size={14} />Ouvrir</Link></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-5 py-12 text-center text-neutral-500">Aucune facture disponible.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
