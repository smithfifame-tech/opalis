'use client';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';

export function AuthClient({ next, initialMode, initialEmail, demo, google = false, buying = false, pending2fa = false, initialError = '' }: {
  next: string | null; initialMode: 'login' | 'register'; initialEmail: string; demo: { admin: { email: string; password: string }; customer: { email: string; password: string } } | null;
  google?: boolean; buying?: boolean; pending2fa?: boolean; initialError?: string;
}) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: '', email: initialEmail, password: '', newsletter: false });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>(initialError ? { form: initialError } : {});
  const [twofa, setTwofa] = useState(false);
  const [code, setCode] = useState('');
  const router = useRouter();
  const toast = useToast();

  async function submitPending(e: React.FormEvent) {
    e.preventDefault();
    if (code.trim().length < 6) { setErrors({ code: 'Saisissez le code à 6 chiffres.' }); return; }
    setLoading(true);
    const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'pending2fa', code }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setLoading(false);
    if (!r?.ok) { setErrors({ form: d?.error || 'Vérification impossible.' }); return; }
    toast({ kind: 'success', title: `Bonjour ${d.user.name.split(' ')[0]}` });
    router.push(next ?? (d.user.role === 'customer' ? '/compte' : '/admin'));
    router.refresh();
  }

  const googleHref = `/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ''}`;

  if (pending2fa) return (
    <div className="w-full max-w-sm">
      <h1 className="text-display-md">Vérification</h1>
      <p className="mt-2 text-neutral-600">Votre compte est protégé par la double authentification. Saisissez le code affiché par votre application.</p>
      <form onSubmit={submitPending} noValidate className="mt-6 space-y-4">
        <div><label htmlFor="pc" className="field-label">Code de vérification</label>
          <input id="pc" className="input text-center font-mono text-lg tracking-[0.3em]" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!errors.code} />
          {errors.code && <p className="field-error">{errors.code}</p>}</div>
        {errors.form && <p className="rounded-md bg-ink px-3 py-2.5 text-sm text-white" role="alert">{errors.form}</p>}
        <button className="btn-primary btn-lg w-full" disabled={loading}>{loading ? <Spinner /> : 'Vérifier et me connecter'}</button>
      </form>
    </div>
  );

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
      {buying && <p className="mt-5 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-deep">Un compte est nécessaire pour payer : vos achats y sont enregistrés et vous les retrouvez sur tous vos appareils. C’est gratuit et rapide{google ? ', surtout avec Google' : ''}.</p>}
      {google && (
        <>
          <a href={googleHref} className="btn-outline btn-lg mt-6 w-full gap-3" rel="nofollow">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            Continuer avec Google
          </a>
          <p className="my-5 flex items-center gap-3 text-xs text-neutral-500"><span className="h-px flex-1 bg-neutral-200" />ou avec votre e-mail<span className="h-px flex-1 bg-neutral-200" /></p>
        </>
      )}
      <div className={`${google ? '' : 'mt-8 '}grid grid-cols-2 rounded-md border border-neutral-200 p-1`}>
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
