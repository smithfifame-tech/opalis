'use client';
import { Check, Copy, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { saveSaspayAction } from '@/app/admin/actions';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

export function CopyField({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-md border hairline bg-neutral-50 p-1.5 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-sm">{value}</code>
      <button type="button" className="btn-outline btn-sm shrink-0" onClick={async () => { try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1600); } catch { /* ignore */ } }}>
        {done ? <><Check size={14} />Copié</> : <><Copy size={14} />Copier</>}
      </button>
    </div>
  );
}

function Secret({ name, label, placeholder, help }: { name: string; label: string; placeholder: string; help: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <div className="relative">
        <input id={name} name={name} type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} placeholder={placeholder} className="input pr-11 font-mono text-sm" />
        <button type="button" onClick={() => setShow(!show)} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-neutral-500 hover:text-ink" aria-label={show ? 'Masquer' : 'Afficher'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
      </div>
      <p className="mt-1.5 text-xs text-neutral-500">{help}</p>
    </div>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return <button className="btn-violet" disabled={pending}>{pending ? <><Spinner size={15} />Vérification auprès de SaaSPay…</> : <><ShieldCheck size={16} />Enregistrer et vérifier</>}</button>;
}

export function SaspayForm({ environment, keyMask, hasWebhookSecret }: { environment: 'live' | 'sandbox'; keyMask: string; hasWebhookSecret: boolean }) {
  const toast = useToast(); const router = useRouter();
  const [state, action] = useActionState(saveSaspayAction, null);
  const [env, setEnv] = useState(environment);
  useEffect(() => {
    if (state?.error) toast({ kind: 'error', title: 'Configuration refusée', description: state.error });
    if (state?.ok) { toast({ kind: 'success', title: state.message ?? 'Enregistré' }); router.refresh(); }
  }, [state, toast, router]);
  return (
    <form action={action} className="space-y-5">
      <fieldset>
        <legend className="label">Environnement</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {([['sandbox', 'Test (sandbox)', 'Clés sk_test_ — aucun vrai débit'], ['live', 'Production', 'Clés sk_live_ — vrais paiements']] as const).map(([v, t, d]) => (
            <label key={v} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition ${env === v ? 'border-violet bg-violet-50/60' : 'hairline hover:border-ink/40'}`}>
              <input type="radio" name="environment" value={v} checked={env === v} onChange={() => setEnv(v)} className="mt-1 accent-violet" />
              <span><span className="block text-sm font-semibold">{t}</span><span className="text-xs text-neutral-500">{d}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <Secret name="secret_key" label="Clé API secrète" placeholder={keyMask ? `Enregistrée : ${keyMask} — laisser vide pour la garder` : env === 'live' ? 'sk_live_…' : 'sk_test_…'}
        help="SaaSPay → Clés API. Choisissez une clé autorisée à encaisser (PAYIN ou BOTH)." />
      <Secret name="webhook_secret" label="Secret de notification (webhook)" placeholder={hasWebhookSecret ? 'Enregistré — laisser vide pour le garder' : 'Collez le « signing secret » affiché à la création'}
        help="Affiché une seule fois par SaaSPay quand vous créez l’adresse de notification (ou via « Changer le secret »)." />
      <div className="flex flex-wrap items-center gap-3">
        <Submit />
        <span className="flex items-center gap-1.5 text-xs text-neutral-500"><KeyRound size={13} />Conservées chiffrées, jamais affichées ni envoyées au navigateur.</span>
      </div>
    </form>
  );
}
