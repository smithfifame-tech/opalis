import { Check } from 'lucide-react';
import type { Product } from '@/lib/types';

export type StepKey = 'infos' | 'couverture' | 'fichier' | 'extrait' | 'publication';
export interface WizardStep { key: StepKey; label: string; done: boolean; optional?: boolean }

export function wizardSteps(p: Pick<Product, 'type' | 'cover_image' | 'file_path' | 'preview_path' | 'status'> | null): WizardStep[] {
  const steps: WizardStep[] = [
    { key: 'infos', label: 'Informations', done: Boolean(p) },
    { key: 'couverture', label: 'Couverture', done: Boolean(p?.cover_image) },
  ];
  if (!p || p.type !== 'service') {
    steps.push({ key: 'fichier', label: p?.type === 'course' ? 'Vidéo' : 'Fichier', done: Boolean(p?.file_path) });
    steps.push({ key: 'extrait', label: p?.type === 'course' ? 'Bande-annonce' : 'Extrait', done: Boolean(p?.preview_path), optional: true });
  }
  steps.push({ key: 'publication', label: 'Mise en ligne', done: p?.status === 'published' });
  return steps;
}

/** Barre d'étapes de l'assistant de publication vendeur. */
export function WizardBar({ steps }: { steps: WizardStep[] }) {
  const current = steps.find((s) => !s.done && !s.optional)?.key ?? 'publication';
  const doneCount = steps.filter((s) => s.done).length;
  return (
    <nav aria-label="Étapes de publication" className="mb-8">
      <div className="mb-3 flex items-center justify-between text-xs text-neutral-500">
        <span>Étape {Math.min(steps.length, steps.findIndex((s) => s.key === current) + 1)} sur {steps.length}</span>
        <span className="tabular">{Math.round((doneCount / steps.length) * 100)} % terminé</span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-violet-100"><div className="h-full rounded-full bg-violet transition-[width] duration-700" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
      <ol className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {steps.map((s, i) => {
          const active = s.key === current;
          return (
            <li key={s.key} className="shrink-0">
              <a href={`#${s.key}`} aria-current={active ? 'step' : undefined}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${s.done ? 'border-violet bg-violet text-white' : active ? 'border-violet bg-violet-50 font-medium text-violet-deep' : 'border-neutral-200 bg-white text-neutral-500 hover:border-violet-300'}`}>
                <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold ${s.done ? 'bg-white text-violet' : active ? 'bg-violet text-white' : 'bg-neutral-100'}`}>{s.done ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
                {s.label}{s.optional && !s.done ? <span className="text-xs opacity-70">(facultatif)</span> : null}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function StepTitle({ n, title, done, optional, children }: { n: number; title: string; done?: boolean; optional?: boolean; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${done ? 'bg-violet text-white' : 'bg-violet-50 text-violet-deep'}`}>{done ? <Check size={15} strokeWidth={3} /> : n}</span>
      <div><h2 className="font-semibold leading-8">{title}{optional && <span className="ml-2 text-xs font-normal text-neutral-500">facultatif</span>}</h2>{children && <p className="text-sm text-neutral-500">{children}</p>}</div>
    </div>
  );
}
