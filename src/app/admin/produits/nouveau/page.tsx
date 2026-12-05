import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { RESOURCES } from '@/lib/admin/resources';
import { adminOptions } from '@/lib/admin/data';
import { ProductEditor } from '../ProductEditor';
import { ProductCover } from '@/components/illustrations/ProductCover';

export const metadata = { title: 'Ajouter un produit' };

export default async function NewProduct() {
  const options = await adminOptions();
  return (
    <>
      <Link href="/admin/produits" className="btn-ghost btn-sm -ml-3 mb-4"><ArrowLeft size={15} />Produits</Link>
      <AdminTitle title="Ajouter un produit" intro="Le fichier protégé (PDF, vidéo) s’ajoute juste après la création." />
      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <div className="card p-6 md:p-8"><ProductEditor fields={RESOURCES.products.fields} values={{ status: 'draft', type: 'ebook', cover_variant: Math.floor(Math.random() * 16) }} options={options} isNew /></div>
        <aside className="card self-start p-5">
          <p className="text-sm font-semibold">Couvertures disponibles</p>
          <p className="mt-1 text-xs text-neutral-500">16 compositions originales (variante 0 à 15).</p>
          <div className="mt-4 grid grid-cols-4 gap-2">{Array.from({ length: 16 }).map((_, i) => <div key={i} className="relative overflow-hidden rounded-[3px]"><ProductCover variant={i} title="Aperçu" type="ebook" className="w-full" /><span className="absolute bottom-0.5 right-1 text-[10px] font-mono text-white mix-blend-difference">{i}</span></div>)}</div>
        </aside>
      </div>
    </>
  );
}
