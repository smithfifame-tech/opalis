import Link from 'next/link';
import { CheckCircle2, ExternalLink, Rocket, ShieldCheck, Unlink, XCircle } from 'lucide-react';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { ActionButton } from '@/components/admin/ActionButton';
import { NetworkLogo } from './NetworkLogo';
import { PageBoostPicker } from './PageBoostPicker';
import { removeSocialPageAction, saveSocialPageAction } from '@/app/reseaux-actions';
import { boostConfig } from '@/lib/boosts';
import { sellerWallet } from '@/lib/marketplace';
import { isPageBoosted, listMyPages } from '@/lib/social-pages';
import { NETWORKS } from '@/lib/social';
import { refreshOrderPayment } from '@/lib/payments';
import { store } from '@/lib/store';
import { formatDate } from '@/lib/format';

/** Gestion des pages sociales : un lien par réseau, puis boost sur OPALIS. Partagé entre l'espace client et l'espace vendeur. */
export async function SocialManager({ userId, commande }: { userId: string; commande?: string }) {
  const s = store();
  const [pages, cfg, seller] = await Promise.all([listMyPages(userId), boostConfig(), s.findOne('sellers', { user_id: userId })]);
  const wallet = seller?.status === 'approved' ? (await sellerWallet(seller.id)).available : null;

  // Retour de paiement Mobile Money : vérification directe auprès du prestataire, sans attendre le webhook
  let banner: { ok: boolean; text: string } | null = null;
  if (commande) {
    const order = await s.findOne('orders', { number: commande.slice(0, 40) });
    if (order && order.kind === 'boost' && order.user_id === userId) {
      const r = order.payment_status === 'paid' ? { outcome: 'already_paid' as const } : await refreshOrderPayment(order).catch(() => null);
      const fresh = await s.get('orders', order.id);
      if (fresh?.payment_status === 'paid' || r?.outcome === 'paid' || r?.outcome === 'already_paid') banner = { ok: true, text: `Paiement reçu (${order.number}) : votre page est boostée.` };
      else if (fresh?.payment_status === 'failed') banner = { ok: false, text: `Le paiement ${order.number} n’a pas abouti. Aucun montant n’a été prélevé : vous pouvez réessayer.` };
      else banner = { ok: true, text: `Paiement ${order.number} en cours de confirmation : le boost s’activera automatiquement dès réception.` };
    }
  }
  const linked = pages.length;
  const boosted = pages.filter((p) => isPageBoosted(p)).length;

  return (
    <div>
      {banner && <p className={`mb-6 flex items-center gap-2 rounded-xl p-4 text-sm ${banner.ok ? 'bg-violet-50 text-violet-deep' : 'bg-red-50 text-red-700'}`}>{banner.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}{banner.text}</p>}

      <div className="mb-8 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl bg-[#1E0A3C] p-6 text-white md:p-7">
          <p className="font-display text-2xl font-semibold text-white">Collez le lien, boostez, c’est tout.</p>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/70">Ajoutez l’adresse publique de vos pages. Un boost les place dans « Pages à découvrir » sur l’accueil d’OPALIS{seller?.status === 'approved' ? ' et sur votre boutique' : ''}, avec un bouton pour vous suivre.</p>
          <p className="mt-5 flex gap-6 text-sm"><span><strong className="font-display text-2xl text-white">{linked}</strong> <span className="text-white/60">/ {NETWORKS.length} réseaux connectés</span></span><span><strong className="font-display text-2xl text-white">{boosted}</strong> <span className="text-white/60">boostés</span></span></p>
        </div>
        <p className="flex gap-3 rounded-2xl bg-violet-50 p-5 text-sm leading-relaxed text-violet-deep"><ShieldCheck size={20} className="mt-0.5 shrink-0" />
          OPALIS ne demande jamais vos identifiants ni vos mots de passe. Seule l’adresse publique de la page est enregistrée. Le boost vous rend visible sur OPALIS ; ce n’est pas une publicité payante à l’intérieur du réseau lui-même.</p>
      </div>

      <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {NETWORKS.map((n) => {
          const page = pages.find((p) => p.network === n.key);
          const live = page && isPageBoosted(page);
          return (
            <li key={n.key} className={`card flex flex-col p-5 ${live ? 'ring-2 ring-violet' : ''}`}>
              <div className="flex items-center gap-3">
                <NetworkLogo network={n.key} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{n.name}</p>
                  <p className="truncate text-sm text-neutral-500">{page ? page.display_name || page.handle : n.what}</p>
                </div>
                {live ? <span className="inline-flex items-center gap-1 rounded-full bg-violet px-2.5 py-1 text-xs font-medium text-white"><Rocket size={12} />Boostée</span>
                  : page ? <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600">Connectée</span> : null}
              </div>

              {page ? (
                <div className="mt-4 flex flex-1 flex-col">
                  <a href={page.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 truncate text-sm text-violet hover:underline"><ExternalLink size={14} className="shrink-0" /><span className="truncate">{page.url.replace(/^https:\/\/(www\.)?/, '')}</span></a>
                  {live && <p className="mt-2 text-sm text-violet-deep">Mise en avant jusqu’au {formatDate(page.boosted_until)}. Un nouveau boost prolonge la période.</p>}
                  <details className="group mt-3">
                    <summary className="btn-violet btn-sm w-fit cursor-pointer list-none"><Rocket size={14} />{live ? 'Prolonger le boost' : 'Booster cette page'}</summary>
                    {cfg.enabled ? <PageBoostPicker pageId={page.id} packages={cfg.packages} walletAvailable={wallet} /> : <p className="mt-3 text-sm text-neutral-500">Le boost est momentanément indisponible.</p>}
                  </details>
                  <details className="mt-auto pt-3">
                    <summary className="w-fit cursor-pointer list-none text-sm text-neutral-500 hover:text-ink">Modifier le lien</summary>
                    <LinkForm network={n.key} placeholder={n.placeholder} url={page.url} name={page.display_name} />
                  </details>
                  <div className="mt-2"><ActionButton action={removeSocialPageAction.bind(null, page.id)} confirm={`Retirer votre ${n.what.toLowerCase()} d’OPALIS ?`} className="btn-ghost btn-sm -ml-2 text-neutral-500"><Unlink size={14} />Retirer</ActionButton></div>
                </div>
              ) : <LinkForm network={n.key} placeholder={n.placeholder} />}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-sm text-neutral-500">Les pages boostées apparaissent sur <Link href="/reseaux" className="underline">Pages à découvrir</Link>. Tarifs des boosts fixés par l’administration du site.</p>
    </div>
  );
}

function LinkForm({ network, placeholder, url, name }: { network: string; placeholder: string; url?: string; name?: string | null }) {
  return (
    <ActionForm action={saveSocialPageAction} className="mt-4 grid gap-2">
      <input type="hidden" name="network" value={network} />
      <label className="sr-only" htmlFor={`url-${network}`}>Lien de la page</label>
      <input id={`url-${network}`} name="url" defaultValue={url ?? ''} required placeholder={placeholder} className="input" inputMode="url" autoComplete="off" />
      <label className="sr-only" htmlFor={`name-${network}`}>Nom affiché</label>
      <input id={`name-${network}`} name="display_name" defaultValue={name ?? ''} placeholder="Nom affiché (facultatif)" className="input" maxLength={80} />
      <Submit className="btn-outline btn-sm w-fit" pendingLabel="Vérification…">{url ? 'Mettre à jour' : 'Connecter ma page'}</Submit>
    </ActionForm>
  );
}
