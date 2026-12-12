import Link from 'next/link';
import { CheckCircle2, MessageCircle, PenLine, Sparkles, Wand2, XCircle } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { ProductWriter, ProSubscribe, SiteDesigner } from '@/components/seller/ProTools';
import { requireSeller, sellerWallet } from '@/lib/marketplace';
import { isPro, proConfig } from '@/lib/pro';
import { aiEnabled } from '@/lib/ai';
import { refreshOrderPayment } from '@/lib/payments';
import { store } from '@/lib/store';
import { formatDate } from '@/lib/format';

export const metadata = { title: 'Offre Pro' };
export const dynamic = 'force-dynamic';
export const maxDuration = 90;

export default async function SellerProPage({ searchParams }: { searchParams: Promise<{ commande?: string }> }) {
  const sp = await searchParams;
  const { user, seller: s0 } = await requireSeller();

  // Retour de paiement Mobile Money : on vérifie la transaction sans attendre la notification
  let banner: { ok: boolean; text: string } | null = null;
  if (sp.commande) {
    const order = await store().findOne('orders', { number: sp.commande.slice(0, 40) });
    if (order && order.kind === 'pro' && order.user_id === user.id) {
      if (order.payment_status !== 'paid') await refreshOrderPayment(order).catch(() => null);
      const fresh = await store().get('orders', order.id);
      banner = fresh?.payment_status === 'paid' ? { ok: true, text: `Paiement reçu (${order.number}) : votre offre Pro est active.` }
        : fresh?.payment_status === 'failed' ? { ok: false, text: `Le paiement ${order.number} n’a pas abouti. Aucun montant n’a été prélevé.` }
        : { ok: true, text: `Paiement ${order.number} en cours de confirmation : l’offre s’activera automatiquement.` };
    }
  }
  const seller = (await store().get('sellers', s0.id)) ?? s0;
  const pro = isPro(seller);
  const [cfg, wallet, { rows: products }] = await Promise.all([
    proConfig(), sellerWallet(seller.id),
    store().list('products', { eq: { seller_id: seller.id }, order: { column: 'updated_at', ascending: false }, limit: 100 }),
  ]);
  const features: [typeof Wand2, string, string][] = [
    [Wand2, 'Site créé par l’IA', 'Décrivez votre activité : textes, couleurs et mise en page de votre site sont faits pour vous.'],
    [PenLine, 'Fiches produits rédigées', 'Description, bénéfices, contenu et FAQ écrits pour donner envie d’acheter.'],
    [MessageCircle, 'Réponses aux clients', 'Dans vos messages, l’IA propose une réponse adaptée en un clic.'],
  ];

  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Offre Pro" intro="Votre assistant IA personnel : il construit votre site, rédige vos fiches produits et vous aide à répondre à vos clients." />
      {banner && <p className={`mb-6 flex items-center gap-2 rounded-lg px-4 py-3 text-sm ${banner.ok ? 'bg-violet-50 text-violet-deep' : 'bg-ink text-white'}`}>{banner.ok ? <CheckCircle2 size={17} /> : <XCircle size={17} />}{banner.text}</p>}
      {!aiEnabled() && <p className="mb-6 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-deep">L’assistant IA est en cours d’activation par l’équipe OPALIS. Vous pourrez l’utiliser très bientôt.</p>}

      <section className={`mb-6 overflow-hidden rounded-xl p-6 md:p-8 ${pro ? 'bg-violet-deep text-white' : 'card'}`}>
        <div className="flex flex-wrap items-center gap-3">
          <span className={`grid h-10 w-10 place-items-center rounded-full ${pro ? 'bg-white text-violet-deep' : 'bg-violet text-white'}`}><Sparkles size={19} /></span>
          <div>
            <p className="text-lg font-semibold">{pro ? 'Vous êtes Pro' : 'Passez à l’offre Pro'}</p>
            <p className={pro ? 'text-white/75' : 'text-neutral-600'}>{pro ? `Actif jusqu’au ${formatDate(seller.pro_until)}. Un nouvel abonnement prolonge la période.` : `À partir de ${cfg.price.toLocaleString('fr-FR')} FCFA par mois. Votre site reste gratuit : le Pro ajoute l’assistant IA.`}</p>
          </div>
        </div>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {features.map(([I, t, d]) => <li key={t} className={`rounded-lg p-4 ${pro ? 'bg-white/10' : 'bg-violet-50'}`}><I size={18} className={pro ? 'text-violet-200' : 'text-violet'} /><p className="mt-2 font-semibold">{t}</p><p className={`mt-1 text-sm ${pro ? 'text-white/70' : 'text-neutral-600'}`}>{d}</p></li>)}
        </ul>
      </section>

      <section className="card mb-6 p-6 md:p-8">
        <h2 className="mb-5 text-lg font-semibold">{pro ? 'Prolonger mon offre Pro' : 'Choisir ma durée'}</h2>
        <ProSubscribe plans={cfg.plans} walletAvailable={wallet.available} />
      </section>

      {pro && (
        <div className="grid gap-6 xl:grid-cols-2">
          <section className="card p-6 md:p-8">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><Wand2 size={18} className="text-violet" />Créer mon site avec l’IA</h2>
            <p className="text-sm text-neutral-600">Le résultat s’applique à <Link href="/vendeur/site" className="text-violet underline">Mon site</Link> ; vous pourrez tout retoucher ensuite.</p>
            <SiteDesigner />
          </section>
          <section className="card p-6 md:p-8">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><PenLine size={18} className="text-violet" />Rédiger une fiche produit</h2>
            <ProductWriter products={products.map((p) => ({ id: p.id, title: p.title }))} />
          </section>
        </div>
      )}
    </div>
  );
}
