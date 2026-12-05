'use client';
import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { Spinner } from '../ui/Basics';

export function NewsletterForm({ dark = true }: { dark?: boolean }) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setState('error'); setMsg('Saisissez une adresse e-mail valide.'); return; }
    if (!consent) { setState('error'); setMsg('Merci de cocher la case de consentement.'); return; }
    setState('loading');
    const res = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, consent }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (res?.ok) { setState('done'); setMsg(data.message); } else { setState('error'); setMsg(data?.error || 'Inscription impossible pour le moment.'); }
  }
  if (state === 'done') return (
    <div className={`flex items-center gap-3 rounded-lg p-4 ${dark ? 'bg-white/10 text-white' : 'bg-violet-50 text-violet-deep'}`}>
      <span className="grid h-8 w-8 place-items-center rounded-full bg-violet text-white"><Check size={16} /></span><p className="text-sm">{msg}</p>
    </div>
  );
  return (
    <form onSubmit={submit} noValidate className="w-full">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="nl-email">Adresse e-mail</label>
        <input id="nl-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre@email.com" autoComplete="email"
          aria-invalid={state === 'error' && !email.includes('@')}
          className={`h-12 flex-1 rounded-md border px-4 outline-none transition ${dark ? 'border-white bg-transparent text-white placeholder:text-white/50 focus:border-violet-300' : 'input h-12'}`} />
        <button disabled={state === 'loading'} className={dark ? 'btn-white btn-lg h-12' : 'btn-primary btn-lg h-12'}>
          {state === 'loading' ? <Spinner /> : <>S’inscrire <ArrowRight size={16} /></>}
        </button>
      </div>
      <label className={`mt-4 flex items-start gap-3 text-sm ${dark ? 'text-white/70' : 'text-neutral-600'}`}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-violet" />
        J’accepte de recevoir la newsletter et j’ai lu la politique de confidentialité. Désinscription en un clic.
      </label>
      {state === 'error' && <p className={`mt-2 text-sm font-medium ${dark ? 'text-violet-200' : 'text-violet'}`} role="alert">{msg}</p>}
    </form>
  );
}
