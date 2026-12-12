'use client';
import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Send } from 'lucide-react';
import { Spinner } from '@/components/ui/Basics';

type R = { ok?: boolean; error?: string; message?: string } | null;

function SendButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className="btn-violet shrink-0" disabled={pending}>{pending ? <Spinner size={15} /> : <Send size={16} />}{label}</button>;
}

/** Zone de saisie : Entrée envoie, Maj+Entrée va à la ligne. */
export function MessageComposer({ action, placeholder = 'Écrivez votre message…', label = 'Envoyer', autoFocus = false, rows = 3 }: {
  action: (s: R, fd: FormData) => Promise<R>; placeholder?: string; label?: string; autoFocus?: boolean; rows?: number;
}) {
  const [state, formAction] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => { if (state?.ok) { form.current?.reset(); router.refresh(); } }, [state, router]);
  return (
    <form ref={form} action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor="msg-body" className="sr-only">Message</label>
        <textarea id="msg-body" name="body" required maxLength={4000} rows={rows} autoFocus={autoFocus} placeholder={placeholder} className="input h-auto resize-y py-3"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit(); } }} />
        {state?.error && <p className="field-error mt-2" role="alert">{state.error}</p>}
      </div>
      <SendButton label={label} />
    </form>
  );
}

/** Rafraîchit la conversation toutes les `seconds` secondes tant que l'onglet est visible (réponses en quasi temps réel). */
export function AutoRefresh({ seconds = 8 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}

/** Garde le dernier message visible. */
export function ScrollToEnd({ dep }: { dep: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: 'end' }); }, [dep]);
  return <div ref={ref} />;
}
