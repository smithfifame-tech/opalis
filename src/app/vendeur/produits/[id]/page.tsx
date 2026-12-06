import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, Eye, Sparkles } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { CoverUploader } from '@/components/admin/CoverUploader';
import { FileUploader } from '@/components/admin/FileUploader';
import { StepTitle, WizardBar, wizardSteps } from '@/components/seller/Wizard';
import { PublishPanel } from '@/components/seller/PublishPanel';
import { requireSeller, marketplaceConfig } from '@/lib/marketplace';
import { boostConfig, isBoosted } from '@/lib/boosts';
import { store } from '@/lib/store';
import { isBlobConfigured } from '@/lib/storage';
import { coverSrc } from '@/lib/media';
import { formatDateTime, formatPrice } from '@/lib/format';
import { SellerProductForm } from '../SellerProductForm';

export const metadata = { title: 'Publier un produit' };

export default async function EditSellerProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { seller } = await requireSeller();
  const p = await store().get('products', id);
  if (!p || p.seller_id !== seller.id) notFound();
  const [{ rows: cats }, cfg, boost] = await Promise.all([store().list('categories', { order: { column: 'sort' } }), marketplaceConfig(), boostConfig()]);
  const direct = isBlobConfigured();
  const steps = wizardSteps(p);
  const isCourse = p.type === 'course';
  const missing = [
    ...(!p.cover_image ? ['ajoutez la photo de couverture (étape 2)'] : []),
    ...(p.type !== 'service' && !p.file_path ? [isCourse ? 'ajoutez la vidéo de la formation (étape 3)' : 'ajoutez le fichier du produit (étape 3)'] : []),
  ];
  const nPub = p.type === 'service' ? 3 : 5;
  return (
    <div className="p-4 md:p-8">
      <Link href="/vendeur/produits" className="btn-ghost btn-sm -ml-3 mb-4"><ArrowLeft size={15} />Mes produits</Link>
      {sp.cree && <p className="mb-4 rounded-md bg-violet-50 px-4 py-3 text-sm text-violet-deep">Informations enregistrées. Ajoutez maintenant votre propre photo de couverture : c’est elle que les clients verront en premier.</p>}
      <AdminTitle title={p.title} intro={p.status === 'published' ? 'En ligne dans la boutique.' : 'Brouillon : suivez les étapes pour le mettre en ligne.'}
        action={p.status === 'published' ? <Link href={`/produit/${p.slug}`} target="_blank" className="btn-outline btn-sm"><ExternalLink size={14} />Voir la fiche</Link> : undefined} />
      <WizardBar steps={steps} />

      {p.status === 'published' && (
        <div className="mb-6 flex flex-wrap gap-3 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5"><Eye size={14} /><strong className="tabular">{(p.views ?? 0).toLocaleString('fr-FR')}</strong> vues</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5"><strong className="tabular">{p.sales_count}</strong> ventes · conversion <strong className="tabular">{p.views ? ((p.sales_count / p.views) * 100).toFixed(1) : '0'} %</strong></span>
          {isBoosted(p) && <span className="inline-flex items-center gap-1.5 rounded-full bg-violet px-3 py-1.5 text-white"><Sparkles size={14} />À la une jusqu’au {formatDateTime(p.boosted_until!)}</span>}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px] [&>*]:min-w-0">
        <section id="infos" className="card scroll-mt-24 p-6 md:p-8">
          <StepTitle n={1} title="Informations" done>Titre, prix, description et détails du produit.</StepTitle>
          <SellerProductForm product={p} categories={cats.map((c) => ({ id: c.id, name: c.name }))} commission={seller.commission_percent ?? cfg.commission} />
        </section>
        <aside className="space-y-6">
          <section id="couverture" className={`card scroll-mt-24 p-5 ${!p.cover_image ? 'ring-2 ring-violet ring-offset-2' : ''}`}>
            <StepTitle n={2} title={isCourse ? 'Image de la vidéo' : 'Photo de couverture'} done={Boolean(p.cover_image)}>Obligatoire. Votre propre image, au premier plan partout.</StepTitle>
            <CoverUploader product={{ id: p.id, title: p.title, type: p.type, cover_variant: p.cover_variant }} image={coverSrc(p)} direct={direct} />
          </section>
          {p.type !== 'service' && (
            <section id="fichier" className={`scroll-mt-24 ${p.cover_image && !p.file_path ? 'rounded-lg ring-2 ring-violet ring-offset-2' : ''}`}>
              <StepTitle n={3} title={isCourse ? 'La vidéo de la formation' : 'Le fichier vendu'} done={Boolean(p.file_path)}>Livré uniquement aux acheteurs.</StepTitle>
              <FileUploader productId={p.id} current={p.file_name ?? p.file_path} accept={isCourse ? 'video/mp4,video/webm,video/quicktime' : '.pdf,application/pdf,.zip,.docx,.xlsx,.epub'} direct={direct} />
            </section>
          )}
          {p.type !== 'service' && (
            <section id="extrait" className="scroll-mt-24">
              <StepTitle n={4} title={isCourse ? 'Bande-annonce' : 'Extrait gratuit'} done={Boolean(p.preview_path)} optional>Donne envie d’acheter : +conversion.</StepTitle>
              <FileUploader kind="preview" productType={p.type} productId={p.id} current={p.preview_path ? 'Aperçu en ligne sur la fiche' : null} accept={isCourse ? 'video/mp4,video/webm,video/quicktime' : '.pdf,application/pdf'} direct={direct} />
            </section>
          )}
        </aside>
      </div>

      <section id="publication" className="card mt-6 scroll-mt-24 p-6 md:p-8">
        <StepTitle n={nPub} title="Mise en ligne" done={p.status === 'published'}>Publiez gratuitement, ou boostez pour apparaître « À la une ».</StepTitle>
        <PublishPanel productId={p.id} missing={missing} published={p.status === 'published'} boostFrom={boost.enabled && boost.packages.length ? formatPrice(boost.packages[0].price) : null} />
      </section>
    </div>
  );
}
