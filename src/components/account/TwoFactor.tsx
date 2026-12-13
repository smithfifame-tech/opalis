'use client';
import { useState, useTransition } from 'react';
import { Copy, KeyRound, LogOut, ShieldCheck, ShieldOff } from 'lucide-react';
import { confirmTwofaAction, disableTwofaAction, logoutEverywhereAction, startTwofaAction } from '@/app/compte/securite-actions';
import { useToast } from '@/components/ui/Toast';

/** Double authentification (application d'authentification) + déconnexion de tous les appareils. */
export function TwoFactorCard({ enabled, recoveryLeft, admin }: { enabled: boolean; recoveryLeft: number; admin: boolean }) {
  const [on, setOn] = useState(enabled);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();

  const run = (fn: () => Promise<void>) => start(async () => { setErr(''); await fn(); });

  return (
    <section className="card p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck size={19} className="text-violet" />Double authentification</h2>
          <p className="mt-1 max-w-2xl text-sm text-neutral-600">Même si quelqu’un découvre votre mot de passe, il ne pourra pas se connecter sans le code à 6 chiffres affiché sur votre téléphone (Google Authenticator, Microsoft Authenticator, 2FAS…).</p>
        </div>
        <span className={on ? 'badge-violet' : 'badge'}>{on ? 'Activée' : 'Désactivée'}</span>
      </div>
      {admin && !on && <p className="mt-4 rounded-md bg-ink px-3 py-2.5 text-sm text-white">Compte administrateur : activez-la maintenant. C’est la protection la plus efficace contre le vol de compte.</p>}

      {codes && (
        <div className="mt-5 rounded-lg border border-violet-200 bg-violet-50 p-5">
          <p className="flex items-center gap-2 font-semibold"><KeyRound size={17} />Vos codes de secours (à garder en lieu sûr)</p>
          <p className="mt-1 text-sm text-neutral-600">Chaque code fonctionne une seule fois, si vous perdez votre téléphone. Ils ne seront plus affichés.</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-4">{codes.map((c) => <li key={c} className="rounded bg-white px-2 py-1.5 text-center">{c}</li>)}</ul>
          <button type="button" className="btn-outline btn-sm mt-3" onClick={() => { navigator.clipboard?.writeText(codes.join('\n')); toast({ kind: 'success', title: 'Codes copiés' }); }}><Copy size={14} />Copier les codes</button>
        </div>
      )}

      {!on && !setup && (
        <button type="button" className="btn-violet mt-5" disabled={pending} onClick={() => run(async () => { const r = await startTwofaAction(); if (r.error) setErr(r.error); else setSetup({ secret: r.secret!, qr: r.qr! }); })}>
          <ShieldCheck size={16} />Activer la double authentification
        </button>
      )}

      {!on && setup && (
        <div className="mt-5 grid gap-6 md:grid-cols-[220px_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="QR code à scanner avec votre application d’authentification" className="h-[220px] w-[220px] rounded-lg border border-neutral-200" />
          <div className="space-y-4">
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-neutral-700">
              <li>Ouvrez votre application d’authentification et ajoutez un compte.</li>
              <li>Scannez le QR code, ou saisissez la clé : <span className="select-all font-mono font-semibold">{setup.secret}</span></li>
              <li>Saisissez ci-dessous le code à 6 chiffres affiché.</li>
            </ol>
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await confirmTwofaAction(code); if (r.error) setErr(r.error); else { setOn(true); setSetup(null); setCode(''); setCodes(r.codes ?? null); toast({ kind: 'success', title: 'Double authentification activée' }); } }); }}>
              <input className="input w-40 text-center font-mono tracking-[0.3em]" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" aria-label="Code à 6 chiffres" />
              <button className="btn-violet" disabled={pending}>Confirmer</button>
            </form>
          </div>
        </div>
      )}

      {on && !codes && (
        <form className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await disableTwofaAction(pw, code); if (r.error) setErr(r.error); else { setOn(false); setPw(''); setCode(''); toast({ kind: 'success', title: 'Double authentification désactivée' }); } }); }}>
          <p className="text-sm text-neutral-600 md:col-span-3">Codes de secours restants : <strong>{recoveryLeft}</strong>. Pour désactiver la protection, confirmez avec votre mot de passe et un code.</p>
          <input type="password" className="input" placeholder="Mot de passe" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Mot de passe" />
          <input className="input font-mono" placeholder="Code à 6 chiffres" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Code de vérification" />
          <button className="btn-outline" disabled={pending}><ShieldOff size={15} />Désactiver</button>
        </form>
      )}

      {err && <p className="mt-4 rounded-md bg-ink px-3 py-2.5 text-sm text-white" role="alert">{err}</p>}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-5">
        <p className="text-sm text-neutral-600">Un appareil perdu ou un doute ? Fermez votre session partout.</p>
        <form action={logoutEverywhereAction}><button className="btn-outline btn-sm"><LogOut size={14} />Déconnecter tous les appareils</button></form>
      </div>
    </section>
  );
}
