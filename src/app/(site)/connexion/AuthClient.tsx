'use client';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';

export function AuthClient({ next, initialMode, initialEmail, demo }: {
  next: string | null; initialMode: 'login' | 'register'; initialEmail: string; demo: { admin: { email: string; password: string }; customer: { email: string; password: string } } | null;
}) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: '', email: initialEmail, password: '', newsletter: false });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [twofa, setTwofa] = useState(false);
  const [code, setCode] = useState('');
  const router = useRouter();
  const toast = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (mode === 'register' && f.name.trim().length < 2) er.name = 'Indiquez votre nom.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) er.email = 'Adresse e-mail invalide.';
    if (f.password.length < (mode === 'register' ? 8 : 1)) er.password = mode === 'register' ? 'Au moins 8 caractères.' : 'Saisissez votre mot de passe.';
    if (twofa && code.trim().length < 6) er.code = 'Saisissez le code à 6 chiffres.';
    setErrors(er); if (Object.keys(er).length) return;
    setLoading(true);
    const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode, ...f, ...(twofa ? { code } : {}) }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setLoading(false);
    if (!r?.ok) { setErrors({ form: d?.error || 'Connexion impossible.' }); return; }
    if (d?.twofa) { setTwofa(true); setErrors({}); return; }
    toast({ kind: 'success', title: mode === 'register' ? 'Compte créé' : `Bonjour ${d.user.name.split(' ')[0]}` });
    router.push(mode === 'register' && !next ? '/compte?bienvenue=1' : next ?? (d.user.role === 'customer' ? '/compte' : '/admin'));
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-display-md">{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h1>
      <p className="mt-2 text-neutral-600">{mode === 'login' ? 'Accédez à votre espace client.' : 'Retrouvez vos achats et suivez votre progression.'}</p>
      <div className="mt-8 grid grid-cols-2 rounded-md border border-neutral-200 p-1">
        {(['login', 'register'] as const).map((m) => (
          <button key={m} onClick={() => { setMode(m); setErrors({}); setTwofa(false); setCode(''); }} className={clsx('h-10 rounded-[6px] text-sm font-medium transition-colors', mode === m ? 'bg-ink text-white' : 'text-neutral-600 hover:text-ink')}>{m === 'login' ? 'Connexion' : 'Inscription'}</button>
        ))}
      </div>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        {mode === 'register' && <div><label htmlFor="n" className="field-label">Nom complet</label><input id="n" className="input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={!!errors.name} />{errors.name && <p className="field-error">{errors.name}</p>}</div>}
        <div><label htmlFor="e" className="field-label">E-mail</label><input id="e" type="email" className="input" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={!!errors.email} />{errors.email && <p className="field-error">{errors.email}</p>}</div>
        <div><label htmlFor="p" className="field-label">Mot de passe</label>
          <div className="relative"><input id="p" type={show ? 'text' : 'password'} className="input pr-11" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} aria-invalid={!!errors.password} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500" aria-label={show ? 'Masquer' : 'Afficher'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
          {errors.password && <p className="field-error">{errors.password}</p>}</div>
        {twofa && (
          <div className="rounded-lg border border-violet-200 bg-violet-50 p-4">
            <label htmlFor="c" className="field-label">Code de vérification</label>
            <p className="mb-2 text-xs text-neutral-600">Ouvrez votre application d’authentification et saisissez le code à 6 chiffres. Vous pouvez aussi utiliser un code de secours.</p>
            <input id="c" className="input text-center font-mono text-lg tracking-[0.3em]" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!errors.code} />
            {errors.code && <p className="field-error">{errors.code}</p>}
          </div>
        )}
        {mode === 'register' && <label className="flex items-start gap-3 text-sm text-neutral-600"><input type="checkbox" checked={f.newsletter} onChange={(e) => setF({ ...f, newsletter: e.target.checked })} className="mt-0.5 h-4 w-4 accent-violet" />Recevoir les nouveautés par e-mail (facultatif)</label>}
        {errors.form && <p className="rounded-md bg-ink px-3 py-2.5 text-sm text-white" role="alert">{errors.form}</p>}
        <button className="btn-primary btn-lg w-full" disabled={loading}>{loading ? <Spinner /> : twofa ? 'Vérifier et me connecter' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button>
      </form>
      {demo && (
        <div className="mt-8 rounded-lg border border-dashed border-violet-300 bg-violet-50 p-4 text-sm">
          <p className="font-semibold text-violet-deep">Comptes de démonstration</p>
          {[['Client', demo.customer], ['Administrateur', demo.admin]].map(([l, a]) => {
            const acc = a as { email: string; password: string };
            return (
              <button key={l as string} type="button" onClick={() => { setMode('login'); setF({ ...f, email: acc.email, password: acc.password }); }} className="mt-2 flex w-full items-center justify-between rounded-md bg-white px-3 py-2 text-left hover:ring-1 hover:ring-violet">
                <span><span className="block font-medium">{l as string}</span><span className="font-mono text-xs text-neutral-500">{acc.email} · {acc.password}</span></span><span className="text-xs text-violet">Remplir</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
