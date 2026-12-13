import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { CertifiedBadge } from '@/components/engage/ShopAvatar';
import { ShopImagesEditor } from '@/components/seller/ShopImagesEditor';
import { autoBannerSrc, shopBannerSrc, shopLogoSrc } from '@/lib/media';
import { requireSeller } from '@/lib/marketplace';
import { saspayNetworks } from '@/lib/payments';
import { siteUrl } from '@/lib/settings';
import { saveShopAction } from '../actions';
import { ambassadorConfig } from '@/lib/ambassadors';

export const metadata = { title: 'Ma boutique' };

export default async function ShopSettings() {
  const { seller } = await requireSeller();
  const [networks, amb] = await Promise.all([saspayNetworks(), ambassadorConfig()]);
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Ma boutique" intro="Votre photo de profil, la couverture de votre boutique, votre présentation et le numéro qui reçoit vos retraits."
        action={<Link href={`/vendeurs/${seller.slug}`} target="_blank" className="btn-outline btn-sm"><ExternalLink size={14} />Voir ma page</Link>} />
      <div className="mb-6 max-w-4xl">
        <ShopImagesEditor shopName={seller.shop_name} logoSrc={shopLogoSrc(seller)} bannerSrc={shopBannerSrc(seller)} autoBanner={autoBannerSrc(seller)} />
      </div>
      <div className="card max-w-4xl p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-center gap-3"><CertifiedBadge /><p className="text-xs text-neutral-500">{siteUrl().replace(/^https?:\/\//, '')}/vendeurs/{seller.slug}</p></div>
        <ActionForm action={saveShopAction} className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="shop_name" className="field-label">Nom de la boutique</label><input id="shop_name" name="shop_name" defaultValue={seller.shop_name} required className="input" /></div>
          <div><label htmlFor="specialty" className="field-label">Domaine</label><input id="specialty" name="specialty" defaultValue={seller.specialty} className="input" /></div>
          <div className="sm:col-span-2"><label htmlFor="bio" className="field-label">Présentation</label><textarea id="bio" name="bio" rows={5} defaultValue={seller.bio} required className="input h-auto py-3" /></div>
          <div><label htmlFor="phone" className="field-label">Numéro Mobile Money (retraits)</label><input id="phone" name="phone" type="tel" defaultValue={seller.phone} required className="input" /></div>
          <div><label htmlFor="network" className="field-label">Opérateur</label><select id="network" name="network" defaultValue={seller.network} className="input">{networks.map((n) => <option key={n.code} value={n.code}>{n.name}</option>)}</select></div>
          <div><label htmlFor="whatsapp" className="field-label">WhatsApp public <span className="font-normal text-neutral-400">(facultatif)</span></label><input id="whatsapp" name="whatsapp" type="tel" defaultValue={seller.whatsapp ?? ''} placeholder="+229 01 97 00 00 00" className="input" /><p className="mt-1 text-xs text-neutral-500">Affiche un bouton « Le vendeur sur WhatsApp » sur vos produits et votre boutique.</p></div>
          <div><label htmlFor="ambassador_percent" className="field-label">Commission ambassadeurs (%)</label><input id="ambassador_percent" name="ambassador_percent" type="number" min={0} max={50} defaultValue={seller.ambassador_percent ?? amb.defaultPercent} className="input tabular" /><p className="mt-1 text-xs text-neutral-500">Part d’une vente reversée à l’ambassadeur qui vous l’apporte, prise sur votre gain. 0 = vous ne participez pas.</p></div>
          <div className="sm:col-span-2"><Submit className="btn-violet" pendingLabel="Enregistrement…">Enregistrer</Submit></div>
        </ActionForm>
      </div>
    </div>
  );
}
