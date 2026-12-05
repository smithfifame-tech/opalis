import { requireUser } from '@/lib/auth';
import { store } from '@/lib/store';
import { PageTitle } from '@/components/account/Shell';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { formatDate, formatPrice } from '@/lib/format';
import { updateProfile } from '../actions';

export const metadata = { title: 'Profil' };

export default async function ProfilePage() {
  const user = await requireUser();
  const [{ rows: orders }, { count: owned }] = await Promise.all([
    store().list('orders', { eq: { user_id: user.id, status: 'paid' } }), store().list('entitlements', { eq: { user_id: user.id }, limit: 1 }),
  ]);
  return (
    <>
      <PageTitle title="Profil" intro="Vos informations personnelles." />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="card overflow-hidden self-start">
          <div className="h-24 bg-violet-radial" />
          <div className="-mt-10 px-6 pb-6">
            <span className="grid h-20 w-20 place-items-center rounded-full border-4 border-white bg-ink text-2xl font-semibold text-white">{user.name[0]}</span>
            <p className="mt-3 text-lg font-semibold">{user.name}</p><p className="text-sm text-neutral-500">{user.email}</p>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t hairline pt-5 text-sm">
              <div><dt className="text-neutral-500">Membre depuis</dt><dd className="font-medium">{formatDate(user.created_at, { month: 'long', year: 'numeric' })}</dd></div>
              <div><dt className="text-neutral-500">Produits</dt><dd className="font-medium tabular">{owned}</dd></div>
              <div className="col-span-2"><dt className="text-neutral-500">Total des achats</dt><dd className="font-medium tabular">{formatPrice(orders.reduce((s, o) => s + o.total, 0))}</dd></div>
            </dl>
          </div>
        </aside>
        <section className="card p-6 md:p-8">
          <h2 className="text-lg font-semibold">Informations personnelles</h2>
          <ActionForm action={updateProfile} className="mt-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div><label className="field-label" htmlFor="name">Nom complet</label><input id="name" name="name" defaultValue={user.name} className="input" required minLength={2} /></div>
              <div><label className="field-label" htmlFor="phone">Téléphone Mobile Money</label><input id="phone" name="phone" defaultValue={user.phone ?? ''} className="input" inputMode="tel" placeholder="+229 01 00 00 00 00" /></div>
            </div>
            <div><label className="field-label" htmlFor="email">E-mail</label><input id="email" value={user.email} disabled className="input" /><p className="field-hint">L’adresse e-mail identifie vos achats. Pour la modifier, contactez le support.</p></div>
            <Submit>Enregistrer</Submit>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
