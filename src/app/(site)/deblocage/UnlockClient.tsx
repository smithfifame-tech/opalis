'use client';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { LockArt } from '@/components/illustrations/Art';
import { ProductCover } from '@/components/illustrations/ProductCover';
import { coverSrc } from '@/lib/media';

type Phase = 'idle' | 'checking' | 'success' | 'error';

export function UnlockClient({ loggedIn, initialCode }: { loggedIn: boolean; initialCode: string }) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [phase, setPhase] = useState<Phase>('idle');
  const [msg, setMsg] = useState('');
  const [result, setResult] = useState<{ product: { id: string; title: string; type: string; cover_variant: number; cover_image?: string | null }; href: string; already: boolean } | null>(null);

  const format = (v: string) => {
    const raw = v.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^OPL/, '').slice(0, 8);
    return raw.length ? `OPL-${raw.slice(0, 4)}${raw.length > 4 ? '-' + raw.slice(4) : ''}` : '';
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^OPL-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) { setPhase('error'); setMsg('Le code doit avoir la forme OPL-XXXX-XXXX.'); return; }
    setPhase('checking'); setMsg('');
    const started = Date.now();
    const r = await fetch('/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    await new Promise((res) => setTimeout(res, Math.max(0, 900 - (Date.now() - started)))); // animation de vérification lisible
    if (r?.ok) { setResult(d); setPhase('success'); } else { setPhase('error'); setMsg(d?.error || 'Vérification impossible. Réessayez.'); }
  }

  return (
    <div className="grid min-h-[78vh] place-items-center bg-violet-soft px-4 py-16">
      <div className="w-full max-w-md text-center">
        <motion.div animate={phase === 'checking' ? { rotate: [0, -6, 6, -4, 4, 0] } : {}} transition={{ duration: 0.8, repeat: phase === 'checking' ? Infinity : 0 }}>
          <LockArt unlocked={phase === 'success'} className="mx-auto w-36" />
        </motion.div>
        <AnimatePresence mode="wait">
          {phase === 'success' && result ? (
            <motion.div key="ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <h1 className="mt-6 text-display-md">{result.already ? 'Déjà débloqué' : 'Accès autorisé'}</h1>
              <div className="mt-6 flex items-center gap-4 rounded-xl border border-neutral-200 bg-white p-4 text-left shadow-soft">
                <div className="h-20 w-[60px] shrink-0 overflow-hidden rounded-[3px]"><ProductCover variant={result.product.cover_variant} image={coverSrc(result.product)} title={result.product.title} type={result.product.type} className="h-full w-full" /></div>
                <div><p className="font-semibold">{result.product.title}</p><p className="mt-1 text-sm text-neutral-500">Ajouté à votre bibliothèque</p></div>
              </div>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                <Link href={result.href} className="btn-primary">Ouvrir maintenant <ArrowRight size={16} /></Link>
                <Link href="/compte/bibliotheque" className="btn-outline">Ma bibliothèque</Link>
              </div>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <h1 className="mt-6 text-display-md">Débloquer un produit</h1>
              <p className="mt-3 text-neutral-600">Saisissez le code unique reçu par e-mail après votre paiement.</p>
              {!loggedIn ? (
                <div className="mt-8 rounded-xl border border-neutral-200 bg-white p-6 shadow-soft">
                  <p className="text-sm text-neutral-600">Connectez-vous pour rattacher le produit à votre compte.</p>
                  <Link href={`/connexion?next=${encodeURIComponent(`/deblocage${code ? `?code=${code}` : ''}`)}`} className="btn-primary mt-4 w-full">Se connecter / Créer un compte</Link>
                </div>
              ) : (
                <form onSubmit={submit} noValidate className="mt-8">
                  <label htmlFor="code" className="sr-only">Code d’accès</label>
                  <div className="relative">
                    <KeyRound size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-violet" />
                    <input id="code" value={code} onChange={(e) => { setCode(format(e.target.value)); if (phase === 'error') setPhase('idle'); }} placeholder="OPL-XXXX-XXXX" autoComplete="off" spellCheck={false}
                      aria-invalid={phase === 'error'} className="input h-16 pl-12 text-center font-mono text-2xl tracking-[0.18em]" />
                  </div>
                  {phase === 'error' && <motion.p initial={{ x: -6 }} animate={{ x: [6, -4, 2, 0] }} className="field-error text-center" role="alert">{msg}</motion.p>}
                  <button className="btn-primary btn-lg mt-4 w-full" disabled={phase === 'checking'}>
                    {phase === 'checking' ? <span className="flex items-center gap-3"><span className="flex gap-1">{[0, 1, 2].map((i) => <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-white" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />)}</span>Vérification du code</span> : 'Débloquer'}
                  </button>
                </form>
              )}
              <p className="mt-6 text-sm text-neutral-500">Code perdu ? <Link href="/compte/commandes" className="link">Consultez vos commandes</Link> ou <Link href="/contact" className="link">contactez le support</Link>.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
