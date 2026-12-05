'use client';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { useActionState, useEffect, useState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

type R = { ok?: boolean; error?: string; message?: string } | null;

function useResultToast(state: R, onOk?: () => void) {
  const toast = useToast(); const router = useRouter();
  useEffect(() => {
    if (!state) return;
    if (state.error) toast({ kind: 'error', title: 'Action impossible', description: state.error });
    else if (state.ok) { toast({ kind: 'success', title: state.message ?? 'Enregistré' }); router.refresh(); onOk?.(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}

function Btn({ children, className = 'btn-primary' }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? <Spinner /> : children}</button>;
}

/** Formulaire générique relié à une Server Action (retour toast + rafraîchissement). */
export function AdminForm({ action, children, submit, className = 'space-y-4', reset = false, submitClass }: { action: (s: R, fd: FormData) => Promise<R>; children: React.ReactNode; submit: string; className?: string; reset?: boolean; submitClass?: string }) {
  const [state, formAction] = useActionState(action, null);
  const [k, setK] = useState(0);
  useResultToast(state, () => reset && setK((x) => x + 1));
  return (
    <form key={k} action={formAction} className={className}>
      {children}
      {state?.ok && state.message && state.message.length > 60 && <p className="rounded-md bg-violet-50 p-3 font-mono text-xs text-violet-deep">{state.message}</p>}
      <Btn className={submitClass}>{submit}</Btn>
    </form>
  );
}

/** Attribution manuelle d'un accès produit à un client. */
export function GrantAccess({ options, onGrant }: { options: { value: string; label: string }[]; onGrant: (productId: string) => Promise<R> }) {
  const [pid, setPid] = useState(''); const [pending, start] = useTransition();
  const toast = useToast(); const router = useRouter();
  return (
    <div className="flex gap-2">
      <select value={pid} onChange={(e) => setPid(e.target.value)} className="input h-10" aria-label="Produit à attribuer"><option value="">Choisir un produit…</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      <button className="btn-primary btn-sm h-10 shrink-0" disabled={!pid || pending} onClick={() => start(async () => { const r = await onGrant(pid); if (r?.error) toast({ kind: 'error', title: r.error }); else { toast({ kind: 'success', title: r?.message ?? 'Accès accordé' }); setPid(''); router.refresh(); } })}>{pending ? <Spinner size={14} /> : <Plus size={15} />}Attribuer</button>
    </div>
  );
}

/** Éditeur de chapitres vidéo (titre + horodatage mm:ss). */
export function ChaptersEditor({ initial, action }: { initial: { title: string; start: number }[]; action: (s: R, fd: FormData) => Promise<R> }) {
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const [rows, setRows] = useState(initial.length ? initial.map((c) => ({ title: c.title, start: fmt(c.start) })) : [{ title: 'Introduction', start: '0:00' }]);
  const [state, formAction] = useActionState(action, null);
  useResultToast(state);
  return (
    <form action={formAction} className="space-y-2">
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <span className="grid h-10 w-8 shrink-0 place-items-center font-mono text-xs text-neutral-400">{i + 1}</span>
          <input name="title" value={r.title} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className="input h-10" placeholder="Titre du chapitre" aria-label={`Titre du chapitre ${i + 1}`} />
          <input name="start" value={r.start} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} pattern="\d{1,3}:\d{2}" className="input h-10 w-24 font-mono" placeholder="0:00" aria-label="Début (mm:ss)" />
          <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="btn-ghost h-10 w-10 shrink-0 p-0" aria-label="Retirer"><Trash2 size={15} /></button>
        </div>
      ))}
      <div className="flex justify-between pt-2">
        <button type="button" onClick={() => setRows([...rows, { title: '', start: rows.length ? rows[rows.length - 1].start : '0:00' }])} className="btn-ghost btn-sm"><Plus size={15} />Ajouter un chapitre</button>
        <Btn className="btn-primary btn-sm">Enregistrer les chapitres</Btn>
      </div>
    </form>
  );
}
