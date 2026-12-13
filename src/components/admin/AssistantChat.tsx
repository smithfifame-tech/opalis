'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { askAssistantAction } from '@/app/admin/ia/actions';
import { Spinner } from '@/components/ui/Basics';

type Msg = { role: 'user' | 'assistant'; content: string };

const SUGGESTIONS = [
  'Le site est-il en bonne santé ?',
  'Que dois-je corriger en priorité ?',
  'Un client dit avoir payé sans recevoir son produit : que faire ?',
  'Qu’est-ce qui manque pour encaisser de vrais paiements ?',
];

/** Conversation avec l'assistant : il répond à partir de l'état réel du site (problèmes, réglages, commandes). */
export function AssistantChat({ aiOn }: { aiOn: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [msgs, pending]);

  const send = (q: string) => {
    const question = q.trim();
    if (!question || pending) return;
    const next: Msg[] = [...msgs, { role: 'user', content: question }];
    setMsgs(next); setText('');
    start(async () => {
      const r = await askAssistantAction(next);
      setMsgs([...next, { role: 'assistant', content: r.answer ?? `Je n’ai pas pu répondre : ${r.error ?? 'erreur inconnue'}.` }]);
    });
  };

  return (
    <section className="card mb-8 overflow-hidden">
      <div className="flex items-center gap-3 border-b hairline bg-[#1E0A3C] px-6 py-4 text-white">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10"><Sparkles size={17} className="text-violet-200" /></span>
        <div><h2 className="font-semibold text-white">Demandez à l’assistant</h2><p className="text-xs text-white/60">{aiOn ? 'Il répond à partir de l’état réel du site : problèmes, réglages, commandes.' : 'Mode règles intégrées : ajoutez ANTHROPIC_API_KEY pour des réponses détaillées.'}</p></div>
      </div>
      <div className="max-h-[420px] space-y-4 overflow-y-auto px-6 py-5" aria-live="polite">
        {!msgs.length && <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-sm text-neutral-700 transition hover:border-violet hover:text-violet">{s}</button>)}</div>}
        {msgs.map((m, k) => (
          <div key={k} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
            <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === 'user' ? 'bg-violet text-white' : 'bg-neutral-100 text-ink'}`}>{m.content}</p>
          </div>
        ))}
        {pending && <p className="flex items-center gap-2 text-sm text-neutral-500"><Spinner size={14} />L’assistant examine le site…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-end gap-2 border-t hairline p-3">
        <label htmlFor="assistant-q" className="sr-only">Votre question</label>
        <textarea id="assistant-q" value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text); } }}
          placeholder="Décrivez un problème ou posez une question…" className="input min-h-[44px] flex-1 resize-none" />
        <button type="submit" disabled={pending || !text.trim()} className="btn-violet h-11 w-11 shrink-0 !p-0" aria-label="Envoyer"><ArrowUp size={18} /></button>
      </form>
    </section>
  );
}
