'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Copy, Gift, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Logo } from '@/components/ui/Basics';

const KEY = 'opl_welcome_v1';
const HIDDEN_ON = ['/connexion', '/checkout', '/panier', '/confirmation', '/paiement', '/deblocage'];
const store = { get: () => { try { return localStorage.getItem(KEY); } catch { return '1'; } }, set: (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* navigation privée */ } } };

/* Fenêtre de bienvenue : affichée une seule fois aux nouveaux visiteurs non connectés. */
export function WelcomePopup({ loggedIn, code = 'BIENVENUE10' }: { loggedIn: boolean; code?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const close = useCallback(() => { setOpen(false); store.set(String(Date.now())); }, []);

  useEffect(() => {
    if (loggedIn || store.get() || HIDDEN_ON.some((p) => pathname.startsWith(p))) return;
    let shown = false;
    const show = () => { if (shown) return; shown = true; setOpen(true); };
    const t = setTimeout(show, 6500);
    const onLeave = (e: MouseEvent) => { if (e.clientY <= 0) show(); };
    const onScroll = () => { if (window.scrollY > document.body.scrollHeight * 0.45) show(); };
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(t); document.removeEventListener('mouseleave', onLeave); window.removeEventListener('scroll', onScroll); };
  }, [loggedIn, pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  const copy = async () => { try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ } };
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] grid place-items-end p-0 sm:place-items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
          <motion.div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.div initial={{ opacity: 0, y: 40, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="relative grid w-full max-w-3xl overflow-hidden rounded-t-2xl bg-white shadow-lift sm:rounded-2xl md:grid-cols-[1fr_1.15fr]">
            <button onClick={close} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink transition hover:rotate-90 hover:bg-violet-50" aria-label="Fermer"><X size={18} /></button>

            {/* Visuel */}
            <div className="relative hidden overflow-hidden bg-violet-deep p-8 text-white md:block">
              <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet opacity-80" />
              <div className="absolute -bottom-20 -left-10 h-52 w-52 rounded-full border-[28px] border-white/10" />
              <div className="relative"><Logo light /></div>
              <motion.div initial={{ rotate: -12, scale: 0.6, opacity: 0 }} animate={{ rotate: -6, scale: 1, opacity: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 200, damping: 14 }}
                className="relative mt-14 inline-block rounded-xl bg-white px-6 py-5 text-ink shadow-lift">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-violet">Offre de bienvenue</p>
                <p className="mt-1 text-6xl font-semibold tracking-tight text-violet-deep">-10<span className="text-3xl">%</span></p>
                <p className="text-sm text-neutral-500">sur votre première commande</p>
              </motion.div>
              <ul className="relative mt-10 space-y-2.5 text-sm text-white/80">
                {['Accès immédiat après paiement', 'Bibliothèque sur tous vos écrans', 'Paiement Mobile Money sécurisé'].map((t, i) => (
                  <motion.li key={t} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 + i * 0.08 }} className="flex items-center gap-2.5">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-white/15"><Check size={12} /></span>{t}
                  </motion.li>
                ))}
              </ul>
            </div>

            {/* Contenu */}
            <div className="p-7 sm:p-10">
              <span className="grid h-12 w-12 animate-pop-in place-items-center rounded-xl bg-violet-50 text-violet"><Gift size={22} /></span>
              <h2 id="welcome-title" className="mt-5 text-3xl font-semibold leading-tight">Bienvenue sur OPALIS</h2>
              <p className="mt-3 leading-relaxed text-neutral-600">Créez votre compte gratuit et recevez <strong className="text-ink">10 % de réduction</strong> sur votre premier ebook, formation ou service.</p>
              <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-dashed border-violet/60 bg-violet-50/60 px-4 py-3">
                <div><p className="text-xs text-neutral-500">Votre code</p><p className="font-mono text-lg font-semibold tracking-wider text-violet-deep">{code}</p></div>
                <button onClick={copy} className="btn-outline btn-sm" aria-live="polite">{copied ? <><Check size={15} />Copié</> : <><Copy size={15} />Copier</>}</button>
              </div>
              <div className="mt-6 grid gap-2.5">
                <Link href="/connexion?mode=inscription" onClick={close} className="btn-violet btn-lg">Créer mon compte <ArrowRight size={18} /></Link>
                <Link href="/boutique" onClick={close} className="btn-ghost">Découvrir le catalogue d’abord</Link>
              </div>
              <p className="mt-5 text-center text-xs text-neutral-400">Code à saisir au moment du paiement.</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
