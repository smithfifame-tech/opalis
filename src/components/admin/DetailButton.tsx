'use client';
import { useState } from 'react';
import { Modal } from '../ui/Modal';

/** Ouvre une modale dont le contenu est rendu côté serveur. */
export function DetailButton({ label, title, children, className = 'btn-ghost btn-sm', size = 'lg' }: { label: React.ReactNode; title: string; children: React.ReactNode; className?: string; size?: 'md' | 'lg' | 'xl' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} size={size}>{children}</Modal>
    </>
  );
}
