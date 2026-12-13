import { CheckCircle2, CircleSlash } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { AdminForm } from '@/components/admin/Forms';
import { ResourceManager } from '@/components/admin/ResourceManager';
import { Tabs } from '@/components/ui/Interactive';
import { getSettings, siteUrl } from '@/lib/settings';
import { getPaymentMode, isSaspayReady, saspayConfig } from '@/lib/payments';
import { isPostgresConfigured, isSupabaseConfigured, store } from '@/lib/store';
import { RESOURCES } from '@/lib/admin/resources';
import { adminOptions } from '@/lib/admin/data';
import { saveSettingsAction } from '../actions';

export const metadata = { title: 'Paramètres' };

const Status = ({ ok, label, hint }: { ok: boolean; label: string; hint: string }) => (
  <li className="flex items-start gap-3 rounded-md border border-neutral-200 p-4">
    {ok ? <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-violet" /> : <CircleSlash size={19} className="mt-0.5 shrink-0 text-neutral-400" />}
    <div><p className="font-medium">{label}</p><p className="text-sm text-neutral-500">{hint}</p></div>
  </li>
);

export default async function SettingsAdmin() {
  const [s, mode, { rows: faqs }, { rows: testimonials }, options] = await Promise.all([getSettings(), getPaymentMode(), store().list('faqs', { order: { column: 'sort' } }), store().list('testimonials'), adminOptions()]);
  const cfg = await saspayConfig(); const ready = isSaspayReady(cfg);
  return (
    <>
      <AdminTitle title="Paramètres" intro="Boutique, bandeau d’annonce, paiement, contenus administrables." />
      <Tabs tabs={[
        { label: 'Boutique & annonce', content: (
          <AdminForm action={saveSettingsAction} submit="Enregistrer les paramètres" className="space-y-6" submitClass="btn-primary">
            <section className="card grid gap-5 p-6 sm:grid-cols-2">
              <h2 className="font-semibold sm:col-span-2">Identité & contact</h2>
              <div><label className="field-label" htmlFor="store_name">Nom de la boutique</label><input id="store_name" name="store_name" defaultValue={s.store_name} className="input" /></div>
              <div><label className="field-label" htmlFor="tagline">Signature</label><input id="tagline" name="tagline" defaultValue={s.tagline} className="input" /></div>
              <div><label className="field-label" htmlFor="contact_email">E-mail de contact</label><input id="contact_email" name="contact_email" type="email" defaultValue={s.contact_email} className="input" /></div>
              <div><label className="field-label" htmlFor="contact_phone">Téléphone</label><input id="contact_phone" name="contact_phone" defaultValue={s.contact_phone} className="input" /></div>
              <div className="sm:col-span-2"><label className="field-label" htmlFor="address">Adresse</label><input id="address" name="address" defaultValue={s.address} className="input" /></div>
              <div className="sm:col-span-2"><label className="field-label" htmlFor="socials">Réseaux sociaux (une ligne : Nom | URL)</label><textarea id="socials" name="socials" defaultValue={s.socials.map((x) => `${x.label} | ${x.href}`).join('\n')} rows={4} className="input font-mono text-sm" /></div>
            </section>
            <section id="annonce" className="card grid scroll-mt-24 gap-5 p-6 sm:grid-cols-2">
              <h2 className="font-semibold sm:col-span-2">Bandeau d’annonce</h2>
              <label className="flex items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" name="ann_enabled" defaultChecked={s.announcement.enabled} className="h-4 w-4 accent-violet" />Afficher le bandeau en haut du site</label>
              <div className="sm:col-span-2"><label className="field-label" htmlFor="ann_text">Message</label><input id="ann_text" name="ann_text" defaultValue={s.announcement.text} className="input" maxLength={160} /></div>
              <div><label className="field-label" htmlFor="ann_label">Texte du lien</label><input id="ann_label" name="ann_label" defaultValue={s.announcement.link_label} className="input" /></div>
              <div><label className="field-label" htmlFor="ann_href">Lien</label><input id="ann_href" name="ann_href" defaultValue={s.announcement.link_href} className="input" placeholder="/boutique" /></div>
            </section>
            <section id="paiement" className="card scroll-mt-24 space-y-4 p-6">
              <h2 className="font-semibold">Paiement</h2>
              {process.env.VERCEL_ENV === 'production'
                ? <p className="text-sm text-neutral-600">Site en ligne : <strong>paiements réels uniquement</strong>. Le mode test est désactivé ; sans clé SaaSPay, le paiement reste fermé.</p>
                : <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="payments_test_mode" defaultChecked={s.payments_test_mode} className="mt-0.5 h-4 w-4 accent-violet" /><span>Autoriser le <strong>mode test</strong> (environnement de développement uniquement, aucun encaissement).</span></label>}
            </section>
          </AdminForm>) },
        { label: 'Intégrations', content: (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-6">
              <h2 className="font-semibold">État des services</h2>
              <ul className="mt-4 space-y-3">
                <Status ok={isPostgresConfigured() || isSupabaseConfigured()} label="Base de données PostgreSQL (Supabase)" hint={isPostgresConfigured() ? `Connexion directe, schéma « ${process.env.DATABASE_SCHEMA || 'opalis'} »` : isSupabaseConfigured() ? `API Supabase, schéma « ${process.env.SUPABASE_SCHEMA || 'public'} »` : 'Mode démo : données en mémoire (réinitialisées au redémarrage).'} />
                <Status ok={isSupabaseConfigured()} label="Supabase Storage (bucket privé)" hint={isSupabaseConfigured() ? `Bucket « ${process.env.SUPABASE_BUCKET || 'private-content'} », URL signées de 2 min` : 'Non configuré : fichiers ≤ 4 Mo conservés en base privée. Ajoutez SUPABASE_SERVICE_ROLE_KEY pour les vidéos lourdes.'} />
                <Status ok={ready} label={`SaaSPay — ${cfg.env === 'live' ? 'production' : 'sandbox'}`} hint={ready ? `API ${cfg.baseUrl}` : `Mode actuel : ${mode === 'test' ? 'test (simulé)' : 'paiement fermé'}. Renseignez vos clés dans Paiements → Configuration SaaSPay.`} />
                <Status ok={Boolean(process.env.RESEND_API_KEY)} label="E-mails (Resend)" hint={process.env.RESEND_API_KEY ? `Expéditeur : ${process.env.EMAIL_FROM}` : 'Simulation : e-mails journalisés sans envoi.'} />
                <Status ok={Boolean(process.env.AUTH_SECRET)} label="Secret de session" hint={process.env.AUTH_SECRET ? 'AUTH_SECRET défini.' : 'Définissez AUTH_SECRET (32+ caractères) en production.'} />
              </ul>
            </section>
            <section className="card p-6 text-sm">
              <h2 className="font-semibold">Configurer SaaSPay</h2>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-neutral-700">
                <li>Créez une clé API (portée PAYIN) dans votre tableau de bord SaaSPay.</li>
                <li>Déclarez le webhook <code className="rounded bg-neutral-100 px-1 font-mono">{siteUrl()}/api/webhooks/saspay</code> (événements <code className="font-mono">transaction.success</code>, <code className="font-mono">transaction.failed</code>) et copiez le <em>signing secret</em>.</li>
                <li>Sur Vercel : <code className="font-mono">SASPAY_ENVIRONMENT</code>, <code className="font-mono">SASPAY_SECRET_KEY</code>, <code className="font-mono">SASPAY_WEBHOOK_SECRET</code>, puis redéployez.</li>
                <li>Testez en sandbox (<code className="font-mono">sk_test_…</code>) avant de passer en <code className="font-mono">live</code>.</li>
              </ol>
            </section>
          </div>) },
        { label: 'FAQ', count: faqs.length, content: <ResourceManager def={RESOURCES.faqs} rows={faqs} options={options} addLabel="Nouvelle question" filterField="scope" filters={[{ value: 'general', label: 'Générale' }, { value: 'payment', label: 'Paiement' }, { value: 'services', label: 'Services' }, { value: 'contact', label: 'Contact' }]} /> },
        { label: 'Témoignages', count: testimonials.length, content: <ResourceManager def={RESOURCES.testimonials} rows={testimonials} options={options} addLabel="Nouveau témoignage" /> },
      ]} />
    </>
  );
}
