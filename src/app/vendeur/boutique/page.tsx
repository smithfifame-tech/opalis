import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { CertifiedBadge, ShopAvatar } from '@/components/engage/ShopAvatar';
import { requireSeller } from '@/lib/marketplace';
import { saspayNetworks } from '@/lib/payments';
import { siteUrl } from '@/lib/settings';
import { saveShopAction } from '../actions';

export const metadata = { title: 'Ma boutique' };

export default async function ShopSettings() {
  const { seller } = await requireSeller();
  const networks = await saspayNetworks();
  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Ma boutique" intro="Ce que vos clients voient sur votre page publique, et le numéro qui reçoit vos retraits."
        action={<Link href={`/vendeurs/${seller.slug}`} target="_blank" className="btn-outline btn-sm"><ExternalLink size={14} />Voir ma page</Link>} />
      <div className="card max-w-3xl p-6 md:p-8">
        <div className="mb-8 flex items-center gap-4"><ShopAvatar seller={seller} size={64} /><div><p className="text-lg font-semibold">{seller.shop_name}</p><CertifiedBadge className="mt-1" /><p className="mt-1 text-xs text-neutral-500">{siteUrl().replace(/^https?:\/\//, '')}/vendeurs/{seller.slug}</p></div></div>
        <ActionForm action={saveShopAction} className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="shop_name" className="field-label">Nom de la boutique</label><input id="shop_name" name="shop_name" defaultValue={seller.shop_name} required className="input" /></div>
          <div><label htmlFor="specialty" className="field-label">Domaine</label><input id="specialty" name="specialty" defaultValue={seller.specialty} className="input" /></div>
          <div className="sm:col-span-2"><label htmlFor="bio" className="field-label">Présentation</label><textarea id="bio" name="bio" rows={5} defaultValue={seller.bio} required className="input h-auto py-3" /></div>
          <div className="sm:col-span-2"><label htmlFor="logo" className="field-label">Logo ou photo (facultatif, 2 Mo max)</label><input id="logo" name="logo" type="file" accept="image/*" className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-ink file:bg-white file:px-3 file:py-2 file:text-sm" /></div>
          <div><label htmlFor="phone" className="field-label">Numéro Mobile Money (retraits)</label><input id="phone" name="phone" type="tel" defaultValue={seller.phone} required className="input" /></div>
          <div><label htmlFor="network" className="field-label">Opérateur</label><select id="network" name="network" defaultValue={seller.network} className="input">{networks.map((n) => <option key={n.code} value={n.code}>{n.name}</option>)}</select></div>
          <div className="sm:col-span-2"><Submit className="btn-violet" pendingLabel="Enregistrement…">Enregistrer</Submit></div>
        </ActionForm>
      </div>
    </div>
  );
}
