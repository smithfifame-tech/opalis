import { AdminTitle } from '@/components/admin/AdminShell';
import { StepTitle, WizardBar, wizardSteps } from '@/components/seller/Wizard';
import { requireSeller, marketplaceConfig } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { SellerProductForm } from '../SellerProductForm';

export const metadata = { title: 'Nouveau produit' };

export default async function NewSellerProduct() {
  const { seller } = await requireSeller();
  const [{ rows: cats }, cfg] = await Promise.all([store().list('categories', { order: { column: 'sort' } }), marketplaceConfig()]);
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Mettre un produit en ligne" intro="Ebook, formation vidéo, document ou service : quelques étapes guidées, et vous recevez le lien de votre produit à partager." />
      <WizardBar steps={wizardSteps(null)} />
      <section id="infos" className="card max-w-4xl p-6 md:p-8">
        <StepTitle n={1} title="Informations">Titre, prix, description. Vous ajouterez ensuite votre photo de couverture et votre fichier.</StepTitle>
        <SellerProductForm product={null} categories={cats.map((c) => ({ id: c.id, name: c.name }))} commission={seller.commission_percent ?? cfg.commission} />
      </section>
    </div>
  );
}
