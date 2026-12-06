import { AdminTitle } from '@/components/admin/AdminShell';
import { requireSeller, marketplaceConfig } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { SellerProductForm } from '../SellerProductForm';

export const metadata = { title: 'Nouveau produit' };

export default async function NewSellerProduct() {
  const { seller } = await requireSeller();
  const [{ rows: cats }, cfg] = await Promise.all([store().list('categories', { order: { column: 'sort' } }), marketplaceConfig()]);
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Nouveau produit" intro="Étape 1 : les informations. Vous ajouterez ensuite la photo de couverture, le fichier et l’extrait gratuit." />
      <div className="card max-w-4xl p-6 md:p-8"><SellerProductForm product={null} categories={cats.map((c) => ({ id: c.id, name: c.name }))} commission={seller.commission_percent ?? cfg.commission} /></div>
    </div>
  );
}
