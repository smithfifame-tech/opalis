'use client';
import { Check, Send } from 'lucide-react';
import { useState } from 'react';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

type State = { status: 'idle' | 'loading' | 'done' | 'error'; message: string; errors: Record<string, string> };

/** Envoi JSON vers /api/forms avec validation côté client et retour d'état. */
export function usePublicForm(kind: string, validate: (d: Record<string, string>) => Record<string, string>) {
  const [s, setS] = useState<State>({ status: 'idle', message: '', errors: {} });
  const toast = useToast();
  async function onSubmit(e: React.FormEvent<HTMLFormElement>, extra: Record<string, unknown> = {}) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const errors = validate(data);
    if (Object.keys(errors).length) { setS({ status: 'error', message: 'Merci de corriger les champs indiqués.', errors }); return; }
    setS({ status: 'loading', message: '', errors: {} });
    const res = await fetch('/api/forms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, ...data, ...extra }) }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    if (res?.ok) { setS({ status: 'done', message: json.message, errors: {} }); form.reset(); toast({ kind: 'success', title: 'Envoyé', description: json.message }); }
    else { const m = json?.error || 'Envoi impossible. Vérifiez votre connexion.'; setS({ status: 'error', message: m, errors: {} }); toast({ kind: 'error', title: 'Erreur', description: m }); }
  }
  return { s, onSubmit };
}

const emailOk = (v?: string) => !!v && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

export function Field({ label, name, error, hint, children }: { label: string; name: string; error?: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="field-label">{label}</label>
      {children}
      {error ? <p className="field-error" role="alert">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

function Done({ message, onAgain }: { message: string; onAgain: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-violet-200 bg-violet-50 p-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-violet text-white"><Check size={22} /></span>
      <p className="mt-4 text-lg font-semibold text-violet-deep">{message}</p>
      <button onClick={onAgain} className="btn-ghost mt-4">Envoyer un autre message</button>
    </div>
  );
}

export function ContactForm({ defaultSubject = '', defaults }: { defaultSubject?: string; defaults?: { name?: string; email?: string } }) {
  const { s, onSubmit } = usePublicForm('contact', (d) => {
    const e: Record<string, string> = {};
    if ((d.name ?? '').trim().length < 2) e.name = 'Indiquez votre nom.';
    if (!emailOk(d.email)) e.email = 'Adresse e-mail invalide.';
    if ((d.message ?? '').trim().length < 10) e.message = 'Au moins 10 caractères.';
    return e;
  });
  const [again, setAgain] = useState(0);
  if (s.status === 'done' && again === 0) return <Done message={s.message} onAgain={() => setAgain(1)} />;
  return (
    <form onSubmit={(e) => { setAgain(0); onSubmit(e); }} noValidate className="space-y-5">
      <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nom complet" name="name" error={s.errors.name}><input id="name" name="name" className="input" autoComplete="name" defaultValue={defaults?.name} aria-invalid={!!s.errors.name} /></Field>
        <Field label="E-mail" name="email" error={s.errors.email}><input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={defaults?.email} aria-invalid={!!s.errors.email} /></Field>
      </div>
      <Field label="Objet" name="subject">
        <select id="subject" name="subject" className="input" defaultValue={defaultSubject || 'Question sur un produit'}>
          {['Question sur un produit', 'Problème d’accès', 'Paiement', 'Prestation sur mesure', 'Partenariat', 'Affiliation', 'Autre'].map((o) => <option key={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="Message" name="message" error={s.errors.message}><textarea id="message" name="message" rows={6} className="input" aria-invalid={!!s.errors.message} placeholder="Décrivez votre demande…" /></Field>
      {s.status === 'error' && !Object.keys(s.errors).length && <p className="field-error">{s.message}</p>}
      <button className="btn-primary btn-lg w-full sm:w-auto" disabled={s.status === 'loading'}>{s.status === 'loading' ? <Spinner /> : <><Send size={16} /> Envoyer le message</>}</button>
    </form>
  );
}

export function ServiceRequestForm({ services, defaultService }: { services: { id: string; title: string }[]; defaultService?: string }) {
  const { s, onSubmit } = usePublicForm('service', (d) => {
    const e: Record<string, string> = {};
    if ((d.name ?? '').trim().length < 2) e.name = 'Indiquez votre nom.';
    if (!emailOk(d.email)) e.email = 'Adresse e-mail invalide.';
    if ((d.message ?? '').trim().length < 10) e.message = 'Décrivez votre projet (10 caractères minimum).';
    return e;
  });
  if (s.status === 'done') return <Done message={s.message} onAgain={() => location.reload()} />;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nom complet" name="name" error={s.errors.name}><input id="name" name="name" className="input" aria-invalid={!!s.errors.name} /></Field>
        <Field label="E-mail" name="email" error={s.errors.email}><input id="email" name="email" type="email" className="input" aria-invalid={!!s.errors.email} /></Field>
        <Field label="Téléphone (facultatif)" name="phone"><input id="phone" name="phone" className="input" inputMode="tel" placeholder="+229 01 00 00 00 00" /></Field>
        <Field label="Prestation" name="serviceId">
          <select id="serviceId" name="serviceId" className="input" defaultValue={defaultService}>
            {services.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}<option value="">Autre besoin</option>
          </select>
        </Field>
      </div>
      <Field label="Budget indicatif" name="budget">
        <select id="budget" name="budget" className="input" defaultValue="">
          <option value="">Je ne sais pas encore</option>{['< 100 000 FCFA', '100 000 – 250 000 FCFA', '250 000 – 500 000 FCFA', '> 500 000 FCFA'].map((o) => <option key={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="Votre projet" name="message" error={s.errors.message}><textarea id="message" name="message" rows={5} className="input" aria-invalid={!!s.errors.message} placeholder="Objectifs, délais, références…" /></Field>
      {s.status === 'error' && !Object.keys(s.errors).length && <p className="field-error">{s.message}</p>}
      <button className="btn-primary btn-lg w-full" disabled={s.status === 'loading'}>{s.status === 'loading' ? <Spinner /> : 'Envoyer ma demande'}</button>
      <p className="text-center text-xs text-neutral-500">Réponse sous 24 h ouvrées · Devis gratuit et sans engagement</p>
    </form>
  );
}
