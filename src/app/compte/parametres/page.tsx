import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { PageTitle } from '@/components/account/Shell';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { updatePassword, updatePreferences } from '../actions';
import { TwoFactorCard } from '@/components/account/TwoFactor';
import { store } from '@/lib/store';
import { isAdmin } from '@/lib/auth';

export const metadata = { title: 'Paramètres' };

export default async function SettingsPage() {
  const user = await requireUser();
  const full = await store().get('users', user.id);
  return (
    <>
      <PageTitle title="Paramètres" intro="Sécurité du compte et préférences de communication." />
      <div className="space-y-6">
        <section className="card p-6 md:p-8">
          <h2 className="text-lg font-semibold">Mot de passe</h2>
          <ActionForm action={updatePassword} resetOnSuccess className="mt-6 grid gap-5 md:grid-cols-3">
            <div><label className="field-label" htmlFor="current">Mot de passe actuel</label><input id="current" name="current" type="password" className="input" autoComplete="current-password" required /></div>
            <div><label className="field-label" htmlFor="next">Nouveau mot de passe</label><input id="next" name="next" type="password" className="input" autoComplete="new-password" minLength={8} required /><p className="mt-1 text-xs text-neutral-500">8 caractères minimum, évitez les mots de passe trop simples. Vos autres appareils seront déconnectés.</p></div>
            <div><label className="field-label" htmlFor="confirm">Confirmation</label><input id="confirm" name="confirm" type="password" className="input" autoComplete="new-password" minLength={8} required /></div>
            <div className="md:col-span-3"><Submit>Modifier le mot de passe</Submit></div>
          </ActionForm>
        </section>
        <TwoFactorCard enabled={Boolean(full?.totp_enabled)} recoveryLeft={full?.recovery_codes?.length ?? 0} admin={isAdmin(user)} />
        <section className="card p-6 md:p-8">
          <h2 className="text-lg font-semibold">Communications</h2>
          <ActionForm action={updatePreferences} className="mt-5 space-y-5">
            <label className="flex items-start gap-3"><input type="checkbox" name="newsletter" defaultChecked={user.newsletter} className="mt-1 h-4 w-4 accent-violet" /><span><span className="font-medium">Newsletter hebdomadaire</span><span className="block text-sm text-neutral-500">Nouveautés et offres réservées. Les e-mails de commande restent toujours envoyés.</span></span></label>
            <Submit className="btn-outline">Enregistrer les préférences</Submit>
          </ActionForm>
        </section>
        <section className="card p-6 md:p-8">
          <h2 className="text-lg font-semibold">Données personnelles</h2>
          <p className="mt-2 text-sm text-neutral-600">Vous pouvez demander l’export ou la suppression de vos données à tout moment.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/contact?sujet=Autre" className="btn-outline btn-sm">Demander un export</Link>
            <Link href="/contact?sujet=Autre" className="btn-danger btn-sm">Demander la suppression du compte</Link>
          </div>
        </section>
      </div>
    </>
  );
}
