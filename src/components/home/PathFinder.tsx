'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Briefcase, Compass, GraduationCap, Hand, LineChart, Palette, PlayCircle, RotateCcw, Rocket, Sparkles, Zap } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ProductCover } from '../illustrations/ProductCover';
import { formatPrice, typeLabel } from '@/lib/format';

export interface FinderProduct { id: string; slug: string; title: string; type: string; level: string | null; category: string; price: number; coverVariant: number; coverImage: string | null; rating: number; subtitle: string }

const Q = [
  { key: 'goal', title: 'Quel est votre objectif principal ?', options: [
    { v: 'business', label: 'Lancer ou développer mon activité', icon: Rocket },
    { v: 'skill', label: 'Apprendre un métier du numérique', icon: Palette },
    { v: 'productivity', label: 'Gagner du temps au quotidien', icon: Zap },
    { v: 'help', label: 'Confier un projet à un expert', icon: Briefcase },
  ] },
  { key: 'format', title: 'Comment préférez-vous apprendre ?', options: [
    { v: 'read', label: 'En lisant, à mon rythme', icon: BookOpen },
    { v: 'watch', label: 'En regardant des vidéos', icon: PlayCircle },
    { v: 'done', label: 'Je préfère qu’on le fasse pour moi', icon: Hand },
    { v: 'any', label: 'Peu importe', icon: Sparkles },
  ] },
  { key: 'level', title: 'Où en êtes-vous ?', options: [
    { v: 'Débutant', label: 'Je débute', icon: Compass },
    { v: 'Intermédiaire', label: 'J’ai déjà des bases', icon: LineChart },
    { v: 'Avancé', label: 'Je veux aller plus loin', icon: GraduationCap },
  ] },
] as const;

const GOAL_RE: Record<string, RegExp> = {
  business: /business|entrepren|marketing|vente|commerce|freelance/i,
  skill: /design|tech|développ|création|code|web/i,
  productivity: /data|productiv|modèle|kit|excel|organisation/i,
  help: /prestation|service/i,
};
const FORMAT_TYPES: Record<string, string[]> = { read: ['ebook', 'document'], watch: ['course'], done: ['service'], any: [] };

function recommend(products: FinderProduct[], a: Record<string, string>) {
  return products.map((p) => {
    let s = p.rating / 5;
    if (GOAL_RE[a.goal]?.test(`${p.category} ${p.title} ${p.subtitle}`)) s += 3;
    if (a.goal === 'help' && p.type === 'service') s += 3;
    if (a.goal !== 'help' && p.type === 'service' && a.format !== 'done') s -= 2;
    if (FORMAT_TYPES[a.format]?.includes(p.type)) s += 2.5;
    if (a.level && p.level === a.level) s += 1.5;
    else if (a.level === 'Débutant' && p.level === 'Avancé') s -= 1;
    return { p, s };
  }).sort((x, y) => y.s - x.s).slice(0, 3).map((x) => x.p);
}

/* « Trouvez votre parcours » : 3 questions, 3 recommandations. Tout se passe dans le navigateur. */
export function PathFinder({ products }: { products: FinderProduct[] }) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const done = step >= Q.length;
  const results = useMemo(() => (done ? recommend(products, answers) : []), [done, products, answers]);
  const pick = (k: string, v: string) => { setAnswers((a) => ({ ...a, [k]: v })); setDir(1); setTimeout(() => setStep((s) => s + 1), 160); };
  const back = () => { setDir(-1); setStep((s) => Math.max(0, s - 1)); };
  const reset = () => { setDir(-1); setAnswers({}); setStep(0); };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-violet-deep text-white shadow-lift">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet opacity-60 blur-2xl" />
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-[0.07]" />
      <div className="relative grid gap-10 p-6 md:p-10 lg:grid-cols-[0.8fr_1.2fr] lg:p-14">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.16em] text-violet-200"><Compass size={13} />Trouvez votre parcours</p>
          <h2 className="mt-5 text-3xl font-semibold leading-tight text-white md:text-4xl">Trois questions, et nous vous guidons vers le bon contenu.</h2>
          <p className="mt-4 text-white/70">Moins de 30 secondes. Aucune inscription nécessaire.</p>
          <div className="mt-8 flex gap-1.5" aria-hidden>
            {Q.map((_, i) => <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><motion.span className="block h-full bg-white" initial={false} animate={{ width: step > i ? '100%' : step === i ? '35%' : '0%' }} transition={{ duration: 0.4 }} /></span>)}
          </div>
          <p className="mt-2 text-xs text-white/50">{done ? 'Vos recommandations' : `Question ${step + 1} sur ${Q.length}`}</p>
        </div>

        <div className="relative min-h-[330px]">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            {!done ? (
              <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xl font-semibold text-white md:text-2xl">{Q[step].title}</h3>
                  {step > 0 && <button onClick={back} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/20 text-white/80 transition hover:bg-white/10" aria-label="Question précédente"><ArrowLeft size={16} /></button>}
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {Q[step].options.map((o, i) => {
                    const I = o.icon; const active = answers[Q[step].key] === o.v;
                    return (
                      <motion.button key={o.v} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                        onClick={() => pick(Q[step].key, o.v)}
                        className={`group flex items-center gap-4 rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${active ? 'border-white bg-white text-ink' : 'border-white/15 bg-white/[0.06] hover:border-white/40 hover:bg-white/10'}`}>
                        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg transition-colors ${active ? 'bg-violet text-white' : 'bg-white/10 text-white group-hover:bg-violet'}`}><I size={20} /></span>
                        <span className="font-medium">{o.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div key="results" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xl font-semibold text-white md:text-2xl">Notre sélection pour vous</h3>
                  <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-sm text-white/80 transition hover:bg-white/10"><RotateCcw size={14} />Recommencer</button>
                </div>
                <div className="mt-6 grid gap-3">
                  {results.map((p, i) => (
                    <motion.div key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.1 }}>
                      <Link href={`/produit/${p.slug}`} className="group flex items-center gap-4 rounded-xl bg-white p-3 pr-4 text-ink transition hover:-translate-y-0.5 hover:shadow-glow">
                        <span className="w-14 shrink-0 overflow-hidden rounded-sm shadow-soft"><ProductCover variant={p.coverVariant} image={p.coverImage} title={p.title} type={p.type} className="w-full" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="text-xs text-neutral-500">{typeLabel[p.type as keyof typeof typeLabel]}{p.level ? ` · ${p.level}` : ''}</span>
                          <span className="block truncate font-semibold group-hover:text-violet">{p.title}</span>
                          <span className="text-sm font-medium tabular text-violet-deep">{formatPrice(p.price)}</span>
                        </span>
                        {i === 0 && <span className="hidden rounded-full bg-violet px-2.5 py-1 text-[11px] font-semibold text-white sm:inline">Idéal pour vous</span>}
                        <ArrowRight size={18} className="shrink-0 text-neutral-400 transition group-hover:translate-x-1 group-hover:text-violet" />
                      </Link>
                    </motion.div>
                  ))}
                  {!results.length && <p className="text-white/70">Le catalogue arrive bientôt.</p>}
                </div>
                <Link href="/boutique" className="mt-5 inline-flex items-center gap-1.5 text-sm text-violet-200 hover:text-white">Voir tout le catalogue <ArrowRight size={14} /></Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
