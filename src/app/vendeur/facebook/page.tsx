import Link from 'next/link';
import { CheckCircle2, ShieldCheck, Rocket, Unlink } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { ActionButton } from '@/components/admin/ActionButton';
import { BoostPicker } from '@/components/seller/BoostPicker';
import { FacebookEmbed, FacebookGlyph, FollowOnFacebook } from '@/components/seller/FacebookPage';
import { requireSeller, sellerWallet } from '@/lib/marketplace';
import { boostConfig, isFacebookBoosted } from '@/lib/boosts';
import { formatDate } from '@/lib/format';
import { saveFacebookPageAction, unlinkFacebookPageAction } from '../actions';

export const metadata = { title: 'Page Facebook' };
export const dynamic = 'force-dynamic';

export default async function SellerFacebookPage() {
  const { seller } = await requireSeller();
  const [wallet, cfg] = await Promise.all([sellerWallet(seller.id), boostConfig()]);
  const linked = Boolean(seller.facebook_page_url);
  const boosted = isFacebookBoosted(seller);

  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Ma page Facebook" intro="Affichez votre page Facebook sur votre boutique OPALIS, gagnez des abonnés et boostez-la sur l’accueil du site."
        action={linked ? <FollowOnFacebook url={seller.facebook_page_url!} label="Ouvrir ma page" /> : undefined} />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <section className="card p-6 md:p-8">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><span className="grid h-8 w-8 place-items-center rounded-full bg-violet text-white"><FacebookGlyph size={16} /></span>{linked ? 'Page liée' : 'Lier ma page'}</h2>
            <p className="mb-6 text-sm text-neutral-600">Collez l’adresse de votre page telle qu’elle apparaît dans votre navigateur (ex. <span className="font-mono">facebook.com/MaBoutique</span>) ou son nom d’utilisateur.</p>
            <ActionForm action={saveFacebookPageAction} className="grid gap-5">
              <div><label htmlFor="facebook_page_url" className="field-label">Adresse de la page Facebook</label>
                <input id="facebook_page_url" name="facebook_page_url" defaultValue={seller.facebook_page_url ?? ''} required placeholder="https://www.facebook.com/MaBoutique" className="input" inputMode="url" autoComplete="off" /></div>
              <div><label htmlFor="facebook_page_name" className="field-label">Nom affiché <span className="font-normal text-neutral-400">(facultatif)</span></label>
                <input id="facebook_page_name" name="facebook_page_name" defaultValue={seller.facebook_page_name ?? ''} placeholder={seller.shop_name} className="input" /></div>
              <div className="flex flex-wrap items-center gap-3">
                <Submit className="btn-violet" pendingLabel="Vérification…">{linked ? 'Mettre à jour' : 'Lier ma page'}</Submit>
                {linked && <ActionButton action={unlinkFacebookPageAction} confirm="Retirer la page Facebook de votre boutique ?" className="btn-ghost btn-sm"><Unlink size={14} />Retirer</ActionButton>}
              </div>
            </ActionForm>
            <p className="mt-6 flex gap-2 rounded-lg bg-violet-50 p-4 text-sm text-violet-deep"><ShieldCheck size={18} className="shrink-0" />
              OPALIS ne vous demandera jamais votre e-mail ni votre mot de passe Facebook. Seule l’adresse publique de votre page est enregistrée : votre compte reste entièrement sous votre contrôle.</p>
          </section>

          <section className="card p-6 md:p-8">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><Rocket size={18} className="text-violet" />Booster ma page sur OPALIS</h2>
            {boosted
              ? <p className="mb-5 flex items-center gap-2 text-sm text-violet-deep"><CheckCircle2 size={16} />Votre page est à la une jusqu’au {formatDate(seller.facebook_boosted_until)}. Un nouveau boost prolonge la période.</p>
              : <p className="mb-5 text-sm text-neutral-600">Votre page apparaît dans la section « Pages à suivre » de l’accueil, vue par tous les acheteurs du site.</p>}
            {!linked ? <p className="text-sm text-neutral-500">Liez d’abord votre page ci-dessus pour pouvoir la booster.</p>
              : cfg.enabled ? <BoostPicker products={[{ id: 'facebook', title: 'Ma page Facebook' }]} packages={cfg.packages} walletAvailable={wallet.available} />
              : <p className="text-sm text-neutral-500">Le boost est momentanément indisponible.</p>}
            <p className="mt-5 text-xs text-neutral-500">Le boost met votre page en avant sur OPALIS. Pour une publicité payante à l’intérieur de Facebook, utilisez le bouton « Booster la publication » de Facebook. Suivez tous vos boosts dans <Link href="/vendeur/boosts" className="underline">Booster mes ventes</Link>.</p>
          </section>
        </div>

        <section>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-neutral-500">Aperçu sur votre boutique</h2>
          {linked ? <FacebookEmbed url={seller.facebook_page_url!} name={seller.facebook_page_name ?? seller.shop_name} height={620} />
            : <div className="grid h-[420px] place-items-center rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">Le fil de votre page apparaîtra ici une fois liée.<br />Votre page doit être publique pour être affichée.</div>}
        </section>
      </div>
    </div>
  );
}
