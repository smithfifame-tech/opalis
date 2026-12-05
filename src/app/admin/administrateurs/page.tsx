import { ShieldCheck, ShieldOff } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { AdminForm } from '@/components/admin/Forms';
import { ActionButton } from '@/components/admin/ActionButton';
import { requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { formatDate } from '@/lib/format';
import { createAdmin, setAdminRole } from '../actions';

export const metadata = { title: 'Administrateurs' };

export default async function AdminsPage() {
  const me = await requireAdmin();
  const { rows } = await store().list('users', { in: { role: ['admin', 'superadmin'] }, order: { column: 'created_at' } });
  const superadmin = me.role === 'superadmin';
  return (
    <>
      <AdminTitle title="Gestion des administrateurs" intro="Les super-administrateurs gèrent les accès ; les administrateurs gèrent le catalogue, les ventes et le support." />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="card divide-y divide-neutral-100">
          {rows.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-4 p-5">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ink font-semibold text-white">{u.name[0]}</span>
              <div className="min-w-0 flex-1"><p className="font-medium">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-neutral-500">(vous)</span>}</p><p className="text-sm text-neutral-500">{u.email} · dernière connexion {formatDate(u.last_login_at)}</p></div>
              <span className={u.role === 'superadmin' ? 'badge-solid' : 'badge-violet'}>{u.role === 'superadmin' ? 'Super-admin' : 'Admin'}</span>
              {superadmin && u.id !== me.id && (
                <div className="flex gap-1">
                  <ActionButton action={setAdminRole.bind(null, u.id, u.role === 'superadmin' ? 'admin' : 'superadmin')} title={u.role === 'superadmin' ? 'Rétrograder en admin' : 'Promouvoir super-admin'}><ShieldCheck size={14} />{u.role === 'superadmin' ? 'Admin' : 'Super-admin'}</ActionButton>
                  <ActionButton action={setAdminRole.bind(null, u.id, 'customer')} className="btn-danger btn-sm" confirm={`Retirer les droits d’administration de ${u.name} ?`} confirmLabel="Retirer"><ShieldOff size={14} />Retirer</ActionButton>
                </div>
              )}
            </div>
          ))}
        </div>
        <aside className="card self-start p-5">
          <h2 className="font-semibold">Ajouter un administrateur</h2>
          {superadmin ? (
            <AdminForm action={createAdmin} submit="Ajouter" reset className="mt-4 space-y-4" submitClass="btn-primary w-full">
              <div><label className="field-label" htmlFor="name">Nom</label><input id="name" name="name" className="input" required /></div>
              <div><label className="field-label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" className="input" required /><p className="field-hint">Un compte client existant sera simplement promu.</p></div>
              <div><label className="field-label" htmlFor="password">Mot de passe initial</label><input id="password" name="password" type="password" minLength={10} className="input" /><p className="field-hint">10 caractères minimum, à changer à la première connexion.</p></div>
              <div><label className="field-label" htmlFor="role">Rôle</label><select id="role" name="role" className="input"><option value="admin">Administrateur</option><option value="superadmin">Super-administrateur</option></select></div>
            </AdminForm>
          ) : <p className="mt-3 text-sm text-neutral-500">Réservé aux super-administrateurs.</p>}
        </aside>
      </div>
    </>
  );
}
