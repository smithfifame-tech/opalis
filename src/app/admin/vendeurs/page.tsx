import Link from 'next/link';
import { BadgeCheck, Ban, ExternalLink, FileSearch, Percent, X } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { DataTable } from '@/components/admin/DataTable';
import { ActionButton } from '@/components/admin/ActionButton';
import { DetailButton } from '@/components/admin/DetailButton';
import { StatCard } from '@/components/admin/Charts';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { store } from '@/lib/store';
import { marketplaceConfig, sellerWallet } from '@/lib/marketplace';
import { ambassadorConfig } from '@/lib/ambassadors';
import { downloadLimit } from '@/lib/protection';
import { FALLBACK_NETWORKS } from '@/lib/payments';
import { formatDateTime, formatPrice } from '@/lib/format';
import { approveSellerAction, grantProAction, rejectSellerAction, saveMarketplaceAction, setSellerCommissionAction, suspendSellerAction } from '../actions';
import { isPro, proConfig } from '@/lib/pro';
import { Sparkles } from 'lucide-react';

export const metadata = { title: 'Vendeurs' };
const STATUS: Record<string, [string, string]> = { pending: ['À examiner', 'badge-solid'], approved: ['Certifié', 'badge-violet'], rejected: ['Refusé', 'badge-ink'], suspended: ['Suspendu', 'badge-ink'] };

export default async function SellersAdmin() {
  const [{ rows: sellers }, { rows: users }, { rows: items }, cfg, pro, ambCfg, dlLimit] = await Promise.all([
    store().list('sellers', { order: { column: 'created_at', ascending: false } }), store().list('users'), store().list('order_items'), marketplaceConfig(), proConfig(), ambassadorConfig(), downloadLimit(),
  ]);
  const sold = items.filter((i) => i.seller_id);
  const wallets = Object.fromEntries(await Promise.all(sellers.filter((s) => s.status !== 'pending').map(async (s) => [s.id, await sellerWallet(s.id)] as const)));
  const ordered = [...sellers].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));
  return (
    <>
      <AdminTitle title="Vendeurs" intro="Certifiez les demandes, suivez les boutiques et la commission de la plateforme." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Demandes à examiner" value={String(sellers.filter((s) => s.status === 'pending').length)} />
        <StatCard label="Boutiques certifiées" value={String(sellers.filter((s) => s.status === 'approved').length)} />
        <StatCard label="Ventes des vendeurs" value={formatPrice(sold.reduce((t, i) => t + i.seller_amount + i.commission, 0))} />
        <StatCard label="Commission encaissée" value={formatPrice(sold.reduce((t, i) => t + i.commission, 0))} hint={`Taux par défaut : ${cfg.commission} %`} />
      </div>
      <DataTable headers={['Boutique', 'Titulaire', 'Mobile Money', 'Solde', 'Demande', 'Statut']} empty="Aucune demande pour l’instant."
        filters={[{ value: 'pending', label: 'À examiner' }, { value: 'approved', label: 'Certifiés' }, { value: 'rejected', label: 'Refusés' }, { value: 'suspended', label: 'Suspendus' }]}
        rows={ordered.map((s) => {
          const u = users.find((x) => x.id === s.user_id);
          const w = wallets[s.id];
          return {
            id: s.id, filter: s.status, search: `${s.shop_name} ${s.legal_name} ${u?.email}`,
            cells: [
              <div key="b"><p className="font-medium">{s.shop_name}</p><p className="text-xs text-neutral-500">{s.specialty || '—'}{s.commission_percent !== null ? ` · ${s.commission_percent} %` : ''}</p></div>,
              <div key="u"><p>{s.legal_name}</p><p className="text-xs text-neutral-500">{u?.email}</p></div>,
              <div key="m"><p className="tabular">{s.phone}</p><p className="text-xs text-neutral-500">{FALLBACK_NETWORKS.find((n) => n.code === s.network)?.name ?? s.network}</p></div>,
              w ? <span key="w" className="tabular">{formatPrice(w.balance)}</span> : '—',
              <span key="d" className="text-neutral-500">{formatDateTime(s.created_at)}</span>,
              <span key="s" className={STATUS[s.status][1]}>{STATUS[s.status][0]}</span>,
            ],
            actions: <>
              <DetailButton title={`Demande — ${s.shop_name}`} label={<><FileSearch size={15} />Examiner</>} size="lg">
                <div className="space-y-5 p-6">
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-neutral-500">Titulaire</dt><dd className="font-medium">{s.legal_name}</dd></div>
                    <div><dt className="text-neutral-500">Compte</dt><dd className="font-medium">{u?.email}</dd></div>
                    <div><dt className="text-neutral-500">Mobile Money</dt><dd className="font-medium">{s.phone} · {s.network}</dd></div>
                    <div><dt className="text-neutral-500">Domaine</dt><dd className="font-medium">{s.specialty || '—'}</dd></div>
                  </dl>
                  <div><p className="text-sm text-neutral-500">Présentation</p><p className="mt-1 whitespace-pre-line rounded-md bg-neutral-50 p-3 text-sm">{s.bio}</p></div>
                  {s.id_document ? <a href={`/api/admin/kyc/${s.id}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm"><ExternalLink size={14} />Voir la pièce d’identité</a> : <p className="text-sm text-neutral-500">Pas de pièce d’identité.</p>}
                  {s.review_note && <p className="rounded-md border border-ink/15 p-3 text-sm"><strong>Note :</strong> {s.review_note}</p>}
                  {s.status !== 'approved' && <ActionButton action={approveSellerAction.bind(null, s.id)} className="btn-violet w-full"><BadgeCheck size={16} />Certifier cette boutique</ActionButton>}
                  {s.status === 'pending' && (
                    <ActionForm action={rejectSellerAction.bind(null, s.id)} className="space-y-2 border-t hairline pt-4">
                      <label htmlFor={`rj-${s.id}`} className="field-label">Refuser (motif envoyé au demandeur)</label>
                      <textarea id={`rj-${s.id}`} name="note" rows={2} className="input h-auto py-2" placeholder="Ex. pièce d’identité illisible, merci de la renvoyer." />
                      <Submit className="btn-outline btn-sm"><X size={14} />Refuser la demande</Submit>
                    </ActionForm>
                  )}
                  {s.status === 'approved' && (
                    <>
                      <ActionForm action={setSellerCommissionAction.bind(null, s.id)} className="flex items-end gap-2 border-t hairline pt-4">
                        <div className="flex-1"><label htmlFor={`cm-${s.id}`} className="field-label">Commission personnalisée (%)</label><input id={`cm-${s.id}`} name="commission" defaultValue={s.commission_percent ?? ''} placeholder={`Par défaut : ${cfg.commission}`} className="input" /></div>
                        <Submit className="btn-outline"><Percent size={14} />Appliquer</Submit>
                      </ActionForm>
                      <ActionForm action={suspendSellerAction.bind(null, s.id)} className="space-y-2 border-t hairline pt-4">
                        <label htmlFor={`sp-${s.id}`} className="field-label">Suspendre la boutique (ses produits sont masqués)</label>
                        <textarea id={`sp-${s.id}`} name="note" rows={2} className="input h-auto py-2" placeholder="Motif de la suspension" />
                        <Submit className="btn-outline btn-sm"><Ban size={14} />Suspendre</Submit>
                      </ActionForm>
                      <ActionForm action={grantProAction.bind(null, s.id)} className="flex items-end gap-2 border-t hairline pt-4">
                        <div className="flex-1"><label htmlFor={`pro-${s.id}`} className="field-label">Offrir l’offre Pro {isPro(s) ? `(Pro jusqu’au ${formatDateTime(s.pro_until!)})` : ''}</label>
                          <select id={`pro-${s.id}`} name="months" className="input" defaultValue="1"><option value="1">1 mois</option><option value="3">3 mois</option><option value="12">12 mois</option></select></div>
                        <Submit className="btn-outline"><Sparkles size={14} />Offrir</Submit>
                      </ActionForm>
                      <div className="flex flex-wrap gap-4">
                        <Link href={`/s/${s.slug}`} target="_blank" className="link inline-flex items-center gap-1 text-sm">Voir son site <ExternalLink size={13} /></Link>
                        <Link href={`/vendeurs/${s.slug}`} target="_blank" className="link inline-flex items-center gap-1 text-sm">Voir la boutique publique <ExternalLink size={13} /></Link>
                      </div>
                    </>
                  )}
                </div>
              </DetailButton>
              {s.status === 'pending' && <ActionButton action={approveSellerAction.bind(null, s.id)} className="btn-violet btn-sm"><BadgeCheck size={14} />Certifier</ActionButton>}
            </>,
          };
        })} />
      <section className="card mt-6 max-w-3xl p-6">
        <h2 className="font-semibold">Réglages de la place de marché</h2>
        <ActionForm action={saveMarketplaceAction} className="mt-4 grid gap-4 sm:grid-cols-3">
          <div><label htmlFor="commission_percent" className="field-label">Commission (%)</label><input id="commission_percent" name="commission_percent" defaultValue={cfg.commission} className="input tabular" /></div>
          <div><label htmlFor="hold_days" className="field-label">Délai de sécurité (jours)</label><input id="hold_days" name="hold_days" type="number" min={0} max={60} defaultValue={cfg.holdDays} className="input tabular" /></div>
          <div><label htmlFor="min_withdrawal" className="field-label">Retrait minimum (FCFA)</label><input id="min_withdrawal" name="min_withdrawal" type="number" min={3000} defaultValue={cfg.minWithdrawal} className="input tabular" /></div>
          <div><label htmlFor="ambassador_percent" className="field-label">Commission ambassadeurs par défaut (%)</label><input id="ambassador_percent" name="ambassador_percent" type="number" min={0} max={50} defaultValue={ambCfg.defaultPercent} className="input tabular" /></div>
          <div><label htmlFor="download_limit" className="field-label">Téléchargements par achat (0 = illimité)</label><input id="download_limit" name="download_limit" type="number" min={0} max={100} defaultValue={dlLimit} className="input tabular" /></div>
          <div><label htmlFor="pro_price" className="field-label">Offre Pro (FCFA / mois)</label><input id="pro_price" name="pro_price" type="number" min={0} defaultValue={pro.price} className="input tabular" /></div>
          <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" name="enabled" defaultChecked={cfg.enabled} className="h-4 w-4 accent-violet" />Accepter de nouvelles demandes de boutique</label>
          <div className="sm:col-span-3"><Submit className="btn-primary">Enregistrer</Submit></div>
        </ActionForm>
      </section>
    </>
  );
}
