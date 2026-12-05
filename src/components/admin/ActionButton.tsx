'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

type R = { ok?: boolean; error?: string; message?: string } | null;

/** Bouton déclenchant une Server Action, avec confirmation optionnelle, toast et rafraîchissement. */
export function ActionButton({ action, children, className = 'btn-outline btn-sm', confirm, confirmLabel = 'Confirmer', title }: {
  action: () => Promise<R>; children: React.ReactNode; className?: string; confirm?: string; confirmLabel?: string; title?: string;
}) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const toast = useToast(); const router = useRouter();
  const run = () => start(async () => {
    const r = await action();
    setOpen(false);
    if (r?.error) toast({ kind: 'error', title: 'Action impossible', description: r.error });
    else { toast({ kind: 'success', title: r?.message ?? 'Fait' }); router.refresh(); }
  });
  return (
    <>
      <button type="button" title={title} aria-label={title} className={className} disabled={pending} onClick={() => (confirm ? setOpen(true) : run())}>{pending ? <Spinner size={14} /> : children}</button>
      {confirm && (
        <Modal open={open} onClose={() => setOpen(false)} title="Confirmation" size="sm">
          <p className="text-neutral-700">{confirm}</p>
          <div className="mt-6 flex justify-end gap-2"><button onClick={() => setOpen(false)} className="btn-ghost">Annuler</button><button onClick={run} disabled={pending} className="btn-primary">{pending ? <Spinner /> : confirmLabel}</button></div>
        </Modal>
      )}
    </>
  );
}
