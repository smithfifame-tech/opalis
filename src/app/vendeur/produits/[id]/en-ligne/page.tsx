import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { ArrowLeft, PartyPopper, Pencil, Rocket, Sparkles } from 'lucide-react';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { SharePanel } from '@/components/seller/SharePanel';
import { ShareLinks } from '@/components/share/ShareLinks';
import { BoostPicker } from '@/components/seller/BoostPicker';
import { requireSeller, sellerWallet } from '@/lib/marketplace';
import { boostConfig, isBoosted } from '@/lib/boosts';
import { store } from '@/lib/store';
import { siteUrl } from '@/lib/settings';
import { coverSrc } from '@/lib/media';
import { formatDateTime, formatPrice, typeLabel } from '@/lib/format';

export const metadata = { title: 'Votre produit est en ligne' };
export const dynamic = 'force-dynamic';

export default async function ProductOnline({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ booster?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { seller } = await requireSeller();
  const p = await store().get('products', id);
  if (!p || p.seller_id !== seller.id) notFound();
  if (p.status !== 'published') redirect(`/vendeur/produits/${p.id}#publication`);
  const url = `${siteUrl()}/produit/${p.slug}`;
  const [qrSvg, qrPng, wallet, boost] = await Promise.all([
    QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#351269', light: '#FFFFFF' } }),
    QRCode.toDataURL(url, { margin: 2, width: 720, errorCorrectionLevel: 'M', color: { dark: '#351269', light: '#FFFFFF' } }),
    sellerWallet(seller.id), boostConfig(),
  ]);
  const kind = p.type === 'course' ? 'Ma formation vidéo' : p.type === 'service' ? 'Mon service' : p.type === 'ebook' ? 'Mon ebook' : 'Mon document';
  const message = `${kind} « ${p.title} » est disponible sur OPALIS à ${formatPrice(p.price)} 🎉\n${p.subtitle ? `${p.subtitle}\n` : ''}Paiement Mobile Money, accès immédiat :`;
  const boosted = isBoosted(p);
  return (
    <div className="p-4 md:p-8">
      <Link href={`/vendeur/produits/${p.id}`} className="btn-ghost btn-sm -ml-3 mb-4"><ArrowLeft size={15} />Retour au produit</Link>

      <section className="relative overflow-hidden rounded-2xl bg-violet-deep p-6 text-white md:p-10">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet opacity-40 blur-3xl" />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-center">
          <div className="mx-auto w-32 shrink-0 overflow-hidden rounded-md shadow-[0_24px_50px_-20px_rgba(0,0,0,.6)] md:mx-0 md:w-40">
            <ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="w-full" />
          </div>
          <div className="min-w-0 text-center md:text-left">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm"><PartyPopper size={15} />Félicitations, c’est en ligne !</p>
            <h1 className="mt-4 text-display-md text-white">{p.title}</h1>
            <p className="mt-2 text-white/70">{typeLabel[p.type]} · {formatPrice(p.price)}{boosted ? ` · À la une jusqu’au ${formatDateTime(p.boosted_until!)}` : ''}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
              <a href="#partager" className="btn-white btn-sm">Partager le lien</a>
              <a href="#booster" className="btn btn-sm border border-white/30 text-white hover:bg-white/10"><Rocket size={15} />Booster les ventes</a>
              <Link href={`/vendeur/produits/${p.id}`} className="btn btn-sm text-white/80 hover:bg-white/10"><Pencil size={14} />Modifier</Link>
            </div>
          </div>
        </div>
      </section>

      <section id="partager" className="card mt-6 scroll-mt-24 p-6 md:p-8">
        <h2 className="text-xl font-semibold">Votre lien est prêt</h2>
        <p className="mb-6 mt-1 text-sm text-neutral-600">Envoyez-le à vos contacts, publiez-le en statut WhatsApp ou imprimez le QR code. Chaque achat via ce lien vous est crédité automatiquement.</p>
        <SharePanel url={url} title={p.title} message={message} qrSvg={qrSvg} qrPng={qrPng} fileBase={p.slug} />
        <div className="mt-8 border-t hairline pt-6">
          <h3 className="font-semibold">Lien d’achat direct</h3>
          <p className="mb-4 mt-1 text-sm text-neutral-600">Idéal pour un statut WhatsApp ou une conversation : le client arrive directement au paiement Mobile Money, sans chercher le bouton.</p>
          <ShareLinks url={`${siteUrl()}/acheter/${p.slug}`} text={`« ${p.title} » — ${formatPrice(p.price)}. Paiement Mobile Money en 1 minute, accès immédiat :`} />
        </div>
      </section>

      <section id="booster" className={`card mt-6 scroll-mt-24 p-6 md:p-8 ${sp.booster ? 'ring-2 ring-violet ring-offset-2' : ''}`}>
        <div className="mb-6 flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet text-white"><Sparkles size={20} /></span>
          <div>
            <h2 className="text-xl font-semibold">{boosted ? 'Prolonger le boost' : 'Booster pour vendre plus'}</h2>
            <p className="mt-1 text-sm text-neutral-600">{boosted ? `Déjà à la une jusqu’au ${formatDateTime(p.boosted_until!)} : un nouveau forfait s’ajoute à la suite.` : 'Votre produit passe « À la une » : plus de visibilité, plus de visites, plus de ventes.'}</p>
          </div>
        </div>
        {boost.enabled
          ? <BoostPicker products={[{ id: p.id, title: p.title }]} packages={boost.packages} walletAvailable={wallet.available} defaultProductId={p.id} />
          : <p className="text-sm text-neutral-500">Le boost est momentanément indisponible.</p>}
      </section>
    </div>
  );
}
