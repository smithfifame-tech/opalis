'use client';
import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

type S = { ok?: boolean; error?: string; message?: string } | null;

/** Formulaire relié à une Server Action, avec retour en toast et état de chargement. */
export function ActionForm({ action, children, className = '', resetOnSuccess = false }: {
  action: (s: S, fd: FormData) => Promise<S>; children: React.ReactNode; className?: string; resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, null);
  const toast = useToast();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state) return;
    if (state.error) toast({ kind: 'error', title: 'Action impossible', description: state.error });
    else if (state.ok) { toast({ kind: 'success', title: state.message ?? 'Enregistré' }); if (resetOnSuccess) ref.current?.reset(); }
  }, [state, toast, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state?.error && <p className="field-error mt-3" role="alert">{state.error}</p>}
    </form>
  );
}

export function Submit({ children, className = 'btn-primary', pendingLabel }: { children: React.ReactNode; className?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? <><Spinner />{pendingLabel ?? ''}</> : children}</button>;
}
