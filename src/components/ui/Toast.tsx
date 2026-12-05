'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info, X, AlertCircle } from 'lucide-react';
import { createContext, useCallback, useContext, useState } from 'react';

type Kind = 'success' | 'error' | 'info';
interface Toast { id: number; kind: Kind; title: string; description?: string }
const Ctx = createContext<{ toast: (t: Omit<Toast, 'id'>) => void }>({ toast: () => {} });
export const useToast = () => useContext(Ctx).toast;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = (id: number) => setItems((l) => l.filter((t) => t.id !== id));
  const toast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l.slice(-3), { ...t, id }]);
    setTimeout(() => dismiss(id), 4500);
  }, []);
  const Icon = { success: Check, error: AlertCircle, info: Info };
  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div aria-live="polite" className="fixed z-[100] bottom-4 right-4 left-4 sm:left-auto flex flex-col gap-2 sm:w-[380px] pointer-events-none">
        <AnimatePresence initial={false}>
          {items.map((t) => {
            const I = Icon[t.kind];
            return (
              <motion.div key={t.id} layout initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="pointer-events-auto flex items-start gap-3 rounded-lg border border-neutral-200 bg-white p-4 shadow-lift">
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${t.kind === 'error' ? 'bg-ink text-white' : 'bg-violet text-white'}`}><I size={14} strokeWidth={2.5} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-sm text-neutral-600">{t.description}</p>}
                </div>
                <button onClick={() => dismiss(t.id)} className="text-neutral-400 hover:text-ink" aria-label="Fermer"><X size={16} /></button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
