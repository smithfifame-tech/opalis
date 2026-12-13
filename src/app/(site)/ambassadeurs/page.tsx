import Link from 'next/link';
import { Banknote, Clock, Gift, Link2, ShieldCheck, Store, Users } from 'lucide-react';
import { PageHero } from '@/components/ui/PageHero';
import { WhatsAppIcon } from '@/components/share/WhatsAppIcon';
import { ambassadorConfig, MIN_WITHDRAWAL_FCFA } from '@/lib/ambassadors';
import { PAGE_BG } from '@/lib/photos';

export const metadata = { title: 'Programme Ambassadeurs', description: 'Recommandez les ebooks, formations et services d’OPALIS et gagnez une commission sur chaque vente, retirée sur votre Mobile Money.' };
export const dynamic = 'force-dynamic';

export default async function AmbassadorsLanding() {
  const cfg = await ambassadorConfig();
  return (
    <>
      <PageHero image={PAGE_BG.vendeurs} title="Gagnez de l’argent en partageant" crumbs={[{ label: 'Accueil', href: '/' }, { label: 'Ambassadeurs' }]}
        intro={`Recommandez les produits d’OPALIS à vos contacts. Sur chaque vente apportée, vous touchez jusqu’à ${cfg.defaultPercent} %, retirés sur votre Mobile Money.`}>
        <Link href="/compte/ambassadeur" className="btn btn-lg shrink-0 bg-white text-ink hover:bg-violet-50"><Gift size={18} />Obtenir mon lien</Link>
      </PageHero>

      <section className="bg-white py-16 md:py-24">
        <div className="container">
          <h2 className="font-display max-w-2xl text-4xl font-semibold tracking-[-0.03em]">Comment ça marche</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              [Link2, 'Créez votre lien', 'Inscription gratuite. Vous obtenez un code et un lien personnel pour chaque produit du catalogue.'],
              [WhatsAppIcon, 'Partagez-le', 'Statut WhatsApp, groupe, page Facebook, vidéo TikTok : où vous voulez. Le lien reste valable 30 jours.'],
              [Banknote, 'Encaissez', `Chaque vente apportée crédite votre portefeuille. Retrait sur Mobile Money dès ${MIN_WITHDRAWAL_FCFA.toLocaleString('fr-FR')} FCFA.`],
            ].map(([I, t, d], k) => {
              const Icon = I as typeof Link2;
              return (
                <li key={t as string} className="rounded-2xl bg-[#F4F0FC] p-7">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-[#1E0A3C] text-white"><Icon size={20} /></span>
                  <p className="mt-5 text-lg font-semibold"><span className="mr-2 text-neutral-400">{k + 1}.</span>{t as string}</p>
                  <p className="mt-2 leading-relaxed text-neutral-600">{d as string}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="bg-[#1E0A3C] py-16 text-white md:py-24">
        <div className="container grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl font-semibold tracking-[-0.03em] text-white">Les règles, en clair</h2>
            <p className="mt-4 text-white/70">Un programme simple et honnête, pour les ambassadeurs comme pour les vendeurs.</p>
          </div>
          <ul className="space-y-5 text-white/80">
            <li className="flex gap-3"><Store size={20} className="mt-0.5 shrink-0 text-violet-200" />Le taux dépend du produit : chaque vendeur choisit la part qu’il reverse (souvent {cfg.defaultPercent} %). Le gain exact s’affiche avant de partager.</li>
            <li className="flex gap-3"><Clock size={20} className="mt-0.5 shrink-0 text-violet-200" />Les commissions deviennent retirables {cfg.holdDays ? `${cfg.holdDays} jour(s) après la vente` : 'dès la vente'}. Une vente remboursée annule sa commission.</li>
            <li className="flex gap-3"><Users size={20} className="mt-0.5 shrink-0 text-violet-200" />Pas de commission sur vos propres achats, ni sur les produits de votre propre boutique.</li>
            <li className="flex gap-3"><ShieldCheck size={20} className="mt-0.5 shrink-0 text-violet-200" />Seuls les paiements confirmés par SaaSPay génèrent une commission. Les retraits sont envoyés sur votre numéro Mobile Money.</li>
          </ul>
        </div>
      </section>

      <section className="bg-white py-16 text-center md:py-24">
        <div className="container">
          <h2 className="font-display mx-auto max-w-2xl text-4xl font-semibold tracking-[-0.03em]">Votre réseau a de la valeur. Faites-le travailler.</h2>
          <Link href="/compte/ambassadeur" className="btn-primary btn-lg mt-8"><Gift size={18} />Devenir ambassadeur gratuitement</Link>
        </div>
      </section>
    </>
  );
}
