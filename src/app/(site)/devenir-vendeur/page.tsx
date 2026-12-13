import Link from 'next/link';
import { PAGE_BG } from '@/lib/photos';
import { BadgeCheck, Banknote, Clock, FileCheck2, Percent, Rocket, ShieldCheck, Store, Upload, Wallet } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getSellerByUser, marketplaceConfig } from '@/lib/marketplace';
import { saspayNetworks } from '@/lib/payments';
import { SectionHeading } from '@/components/ui/Basics';
import { Reveal } from '@/components/ui/Reveal';
import { ApplyForm, EarningsCalculator } from './ApplyForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Devenir vendeur', description: 'Vendez vos ebooks, formations, documents et services sur OPALIS et recevez vos gains sur Mobile Money.' };

export default async function BecomeSeller() {
  const [user, cfg, networks] = await Promise.all([getCurrentUser(), marketplaceConfig(), saspayNetworks()]);
  const seller = user ? await getSellerByUser(user.id) : null;
  const keep = 100 - cfg.commission;
  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PAGE_BG.vendre} alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/50" />
        <div aria-hidden className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-violet opacity-50 blur-3xl" />
        <div aria-hidden className="absolute inset-0 grid-lines opacity-[0.06]" />
        <div className="container relative grid gap-12 py-20 md:py-28 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.16em] text-violet-200"><Store size={13} />Vendeurs certifiés</p>
            <h1 className="mt-6 text-display-lg text-white">Vendez votre savoir.<br /><span className="text-violet-300">Gardez {keep} %.</span></h1>
            <p className="mt-6 max-w-xl text-lg text-white/70">Publiez vos ebooks, formations vidéo, modèles et prestations sur OPALIS. Vos clients paient en Mobile Money, vous suivez vos ventes en temps réel et vous retirez vos gains sur votre téléphone.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#demande" className="btn-violet btn-lg">Demander ma boutique</a>
              <Link href="/legal/vendeurs" className="btn btn-lg border border-white/25 text-white hover:bg-white/10">Conditions des vendeurs</Link>
            </div>
          </div>
          <Reveal><EarningsCalculator commission={cfg.commission} /></Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="Comment ça marche" title="De la demande au premier retrait" align="center" />
          <div className="grid gap-5 md:grid-cols-4">
            {[
              [FileCheck2, 'Vous faites la demande', 'Présentez votre activité et joignez une pièce d’identité.'],
              [BadgeCheck, 'Nous certifions', 'L’équipe vérifie votre profil, généralement sous 48 h.'],
              [Upload, 'Vous publiez', 'Ajoutez vos produits, couvertures, extraits gratuits et prix.'],
              [Wallet, 'Vous encaissez', `Chaque vente crédite votre portefeuille : ${keep} % du prix payé.`],
            ].map(([I, t, d], i) => {
              const Icon = I as typeof Store;
              return (
                <Reveal key={i} delay={i * 0.08}>
                  <div className="spotlight group card card-hover relative h-full p-6">
                    <span className="font-mono text-xs text-violet">0{i + 1}</span>
                    <span className="icon-pop mt-4 grid h-12 w-12 place-items-center rounded-xl bg-violet-50 text-violet group-hover:bg-violet group-hover:text-white"><Icon size={22} /></span>
                    <h3 className="mt-5 text-lg font-semibold">{t as string}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">{d as string}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [Percent, 'Commission', `${cfg.commission} % par vente, rien d’autre`],
              [Clock, 'Délai de sécurité', cfg.holdDays ? `${cfg.holdDays} jour${cfg.holdDays > 1 ? 's' : ''} avant retrait` : 'Gains disponibles immédiatement'],
              [Banknote, 'Retrait minimum', `${cfg.minWithdrawal.toLocaleString('fr-FR')} FCFA`],
              [ShieldCheck, 'Paiements', 'Vérifiés par SaaSPay, versés en Mobile Money'],
            ].map(([I, k, v]) => { const Icon = I as typeof Store; return (
              <div key={k as string} className="bg-white p-5"><p className="flex items-center gap-2 text-xs text-neutral-500"><Icon size={14} />{k as string}</p><p className="mt-1.5 font-semibold">{v as string}</p></div>
            ); })}
          </div>
        </div>
      </section>

      <section id="demande" className="section scroll-mt-24 bg-violet-50/60">
        <div className="container max-w-3xl">
          {!user ? (
            <div className="card p-8 text-center md:p-12">
              <Rocket size={32} className="mx-auto text-violet" />
              <h2 className="mt-5 text-2xl font-semibold">Connectez-vous pour ouvrir votre boutique</h2>
              <p className="mt-2 text-neutral-600">La demande est rattachée à votre compte OPALIS.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/connexion?mode=inscription&next=/devenir-vendeur%23demande" className="btn-violet">Créer mon compte</Link>
                <Link href="/connexion?next=/devenir-vendeur%23demande" className="btn-outline">J’ai déjà un compte</Link>
              </div>
            </div>
          ) : seller?.status === 'approved' ? (
            <div className="card p-8 text-center md:p-12">
              <BadgeCheck size={36} className="mx-auto text-violet" />
              <h2 className="mt-5 text-2xl font-semibold">Votre boutique « {seller.shop_name} » est active</h2>
              <Link href="/vendeur" className="btn-violet mt-6">Ouvrir mon espace vendeur</Link>
            </div>
          ) : seller?.status === 'pending' ? (
            <div className="card p-8 text-center md:p-12">
              <span className="mx-auto grid h-16 w-16 animate-float place-items-center rounded-full bg-violet-50 text-violet"><Clock size={28} /></span>
              <h2 className="mt-5 text-2xl font-semibold">Demande en cours d’examen</h2>
              <p className="mx-auto mt-2 max-w-md text-neutral-600">Nous vérifions la boutique « {seller.shop_name} ». Vous recevrez un e-mail dès la décision, généralement sous 48 h.</p>
            </div>
          ) : seller?.status === 'suspended' ? (
            <div className="card p-8 text-center md:p-12">
              <h2 className="text-2xl font-semibold">Boutique suspendue</h2>
              <p className="mx-auto mt-2 max-w-md text-neutral-600">{seller.review_note || 'Contactez le support pour en savoir plus.'}</p>
              <Link href="/contact" className="btn-outline mt-6">Contacter le support</Link>
            </div>
          ) : (
            <div className="card p-6 md:p-10">
              {seller?.status === 'rejected' && <p className="mb-6 rounded-md border border-ink/20 bg-neutral-50 p-4 text-sm"><strong>Demande précédente refusée.</strong> {seller.review_note} Vous pouvez la corriger et l’envoyer à nouveau.</p>}
              <h2 className="text-2xl font-semibold">Demande de boutique</h2>
              <p className="mt-1 text-neutral-600">Tous les champs sont obligatoires. La pièce d’identité reste privée et sert uniquement à la vérification.</p>
              <ApplyForm networks={networks} defaults={{ name: user.name, phone: user.phone ?? '', shop: seller?.shop_name ?? '', bio: seller?.bio ?? '', specialty: seller?.specialty ?? '' }} />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
