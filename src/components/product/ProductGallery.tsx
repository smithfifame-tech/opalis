'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';
import { BookMockup, PhoneLibraryScreen, PhoneMockup, VideoMockup } from '../illustrations/Mockups';
import { ProductCover } from '../illustrations/ProductCover';
import { CategoryArt } from '../illustrations/Art';
import { Modal } from '../ui/Modal';
import { coverSrc } from '@/lib/media';

interface P { id: string; cover_image?: string | null; title: string; type: string; cover_variant: number; features: string[]; curriculum: { title: string; lessons: { title: string; duration: string }[] }[]; subtitle: string }

export function ProductGallery({ p }: { p: P }) {
  const views = [
    { key: 'cover', label: 'Couverture' },
    { key: 'device', label: p.type === 'course' ? 'Lecteur' : 'Sur mobile' },
    { key: 'inside', label: 'Contenu' },
  ];
  const [v, setV] = useState('cover');
  const [preview, setPreview] = useState(false);
  return (
    <div>
      <div className="relative grid aspect-[5/4] place-items-center overflow-hidden rounded-xl bg-violet-50 grid-lines">
        <AnimatePresence mode="wait">
          <motion.div key={v} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="grid h-full w-full place-items-center p-8">
            {v === 'cover' && (p.type === 'service' ? <CategoryArt kind="service" className="w-[80%] rounded-lg" /> : <BookMockup variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="w-[44%]" />)}
            {v === 'device' && (p.type === 'course' ? <VideoMockup title={p.title} variant={p.cover_variant} image={coverSrc(p)} className="w-[92%]" /> : <PhoneMockup className="scale-[0.82]"><PhoneLibraryScreen /></PhoneMockup>)}
            {v === 'inside' && (
              <div className="w-[80%] rounded-lg border border-neutral-200 bg-white p-6 shadow-lift">
                <p className="eyebrow">{p.type === 'course' ? 'Programme' : 'Sommaire'}</p>
                <ol className="mt-4 space-y-2.5 text-sm">
                  {(p.curriculum.length ? p.curriculum.map((m) => m.title) : p.features).slice(0, 6).map((t, i) => (
                    <li key={t} className="flex items-center gap-3 border-b border-neutral-100 pb-2.5"><span className="font-mono text-xs text-violet">{String(i + 1).padStart(2, '0')}</span>{t}</li>
                  ))}
                </ol>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        {p.type !== 'service' && (
          <button onClick={() => setPreview(true)} className="btn-white btn-sm absolute bottom-4 right-4 shadow-soft"><Eye size={15} /> Aperçu</button>
        )}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {views.map((x) => (
          <button key={x.key} onClick={() => setV(x.key)} aria-pressed={v === x.key}
            className={clsx('flex flex-col items-center gap-2 rounded-lg border p-3 text-xs transition-colors', v === x.key ? 'border-violet bg-violet-50 text-violet-deep' : 'border-neutral-200 hover:border-ink')}>
            <span className="h-12 w-9 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={p.cover_variant + (x.key === 'cover' ? 0 : x.key === 'device' ? 3 : 6)} image={x.key === 'cover' ? coverSrc(p) : null} title={p.title} type={p.type} className="h-full w-full" /></span>
            {x.label}
          </button>
        ))}
      </div>
      <Modal open={preview} onClose={() => setPreview(false)} title={`Aperçu — ${p.title}`} size="lg">
        <div className="grid gap-6 sm:grid-cols-[160px_1fr]">
          <div className="mx-auto w-40 overflow-hidden rounded-sm shadow-lift"><ProductCover variant={p.cover_variant} image={coverSrc(p)} title={p.title} type={p.type} className="w-full" /></div>
          <div>
            <p className="text-neutral-600">{p.subtitle}</p>
            <div className="mt-5 rounded-lg bg-violet-50 p-5">
              <p className="text-sm font-semibold text-violet-deep">Extrait du {p.type === 'course' ? 'programme' : 'sommaire'}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {p.curriculum.length
                  ? p.curriculum.flatMap((m) => m.lessons.map((l) => <li key={m.title + l.title} className="flex justify-between gap-4"><span>{m.title} · {l.title}</span><span className="font-mono text-neutral-500">{l.duration}</span></li>))
                  : p.features.map((f) => <li key={f}>• {f}</li>)}
              </ul>
            </div>
            <p className="mt-4 text-xs text-neutral-500">Le contenu complet est accessible dans le lecteur sécurisé après confirmation du paiement.</p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
