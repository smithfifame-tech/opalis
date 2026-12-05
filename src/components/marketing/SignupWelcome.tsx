'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Check, Copy, KeyRound, PartyPopper, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

const COLORS = ['#6428C8', '#351269', '#111111', '#C9B5F0'];

/* Fenêtre affichée juste après la création du compte. */
export function SignupWelcome({ name, code = 'BIENVENUE10' }: { name: string; code?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => { setOpen(true); try { localStorage.setItem('opl_welcome_v1', 'signed-up'); } catch { /* ignore */ } }, []);
  const close = () => { setOpen(false); router.replace('/compte', { scroll: false }); };
  const confetti = useMemo(() => Array.from({ length: 36 }, (_, i) => ({
    x: (Math.random() - 0.5) * 520, y: -(120 + Math.random() * 260), r: Math.random() * 540 - 270, d: Math.random() * 0.25, c: COLORS[i % COLORS.length], w: 6 + Math.random() * 6, round: i % 3 === 0,
  })), []);
  const copy = async () => { try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ } };
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="signup-title">
          <motion.div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }} className="relative w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lift">
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-16">
              {confetti.map((p, i) => (
                <motion.span key={i} className="absolute block" style={{ width: p.w, height: p.round ? p.w : p.w * 0.45, background: p.c, borderRadius: p.round ? 999 : 2 }}
                  initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: p.x, y: [0, p.y, p.y + 420], opacity: [1, 1, 0], rotate: p.r }}
                  transition={{ duration: 1.9, delay: p.d, ease: [0.2, 0.7, 0.4, 1], times: [0, 0.35, 1] }} />
              ))}
            </div>
            <button onClick={close} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full transition hover:rotate-90 hover:bg-violet-50" aria-label="Fermer"><X size={18} /></button>
            <span className="mx-auto grid h-16 w-16 animate-pop-in place-items-center rounded-2xl bg-violet text-white shadow-glow"><PartyPopper size={28} /></span>
            <h2 id="signup-title" className="mt-6 text-3xl font-semibold">Bienvenue, {name.split(' ')[0]} !</h2>
            <p className="mt-3 text-neutral-600">Votre compte est prêt. Voici votre cadeau de bienvenue : <strong className="text-ink">-10 %</strong> sur votre première commande.</p>
            <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-dashed border-violet/60 bg-violet-50/60 px-4 py-3 text-left">
              <div><p className="text-xs text-neutral-500">Code de réduction</p><p className="font-mono text-lg font-semibold tracking-wider text-violet-deep">{code}</p></div>
              <button onClick={copy} className="btn-outline btn-sm">{copied ? <><Check size={15} />Copié</> : <><Copy size={15} />Copier</>}</button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2 text-left text-sm">
              <Link href="/compte/bibliotheque" onClick={() => setOpen(false)} className="group card card-hover flex items-center gap-2.5 p-3"><BookOpen size={16} className="text-violet" />Ma bibliothèque</Link>
              <Link href="/deblocage" onClick={() => setOpen(false)} className="group card card-hover flex items-center gap-2.5 p-3"><KeyRound size={16} className="text-violet" />Débloquer un code</Link>
            </div>
            <Link href="/boutique" onClick={() => setOpen(false)} className="btn-primary btn-lg mt-6 w-full">Commencer mes achats <ArrowRight size={18} /></Link>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
