'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export function Modal({ open, onClose, title, children, size = 'md', side = false }: {
  open: boolean; onClose: () => void; title?: string; children: React.ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl'; side?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (typeof document === 'undefined') return null;
  const w = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size];
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          {side ? (
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 40 }}
              className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-lift flex flex-col">
              <div className="flex items-center justify-between border-b hairline px-5 h-16">
                <p className="font-semibold text-violet-deep">{title}</p>
                <button onClick={onClose} className="btn-ghost btn-sm" aria-label="Fermer"><X size={18} /></button>
              </div>
              <div className="flex-1 overflow-y-auto">{children}</div>
            </motion.div>
          ) : (
            <div className="absolute inset-0 grid place-items-end sm:place-items-center p-0 sm:p-6 pointer-events-none">
              <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16 }}
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                className={`pointer-events-auto w-full ${w} max-h-[92vh] overflow-y-auto rounded-t-xl sm:rounded-xl bg-white shadow-lift`}>
                {title && (
                  <div className="sticky top-0 z-10 flex items-center justify-between border-b hairline bg-white px-6 h-16">
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <button onClick={onClose} className="btn-ghost btn-sm" aria-label="Fermer"><X size={18} /></button>
                  </div>
                )}
                <div className="p-6">{children}</div>
              </motion.div>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
