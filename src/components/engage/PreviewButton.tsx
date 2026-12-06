'use client';
import dynamic from 'next/dynamic';
import { BookOpenText, PlayCircle } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '../ui/Modal';

const PdfReader = dynamic(() => import('../readers/PdfReader').then((m) => m.PdfReader), { ssr: false });

/* Extrait gratuit (PDF) ou bande-annonce (vidéo), visible avant l'achat. */
export function PreviewButton({ productId, title, type, poster }: { productId: string; title: string; type: string; poster?: string | null }) {
  const [open, setOpen] = useState(false);
  const video = type === 'course';
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="group mt-3 flex w-full items-center justify-center gap-2.5 rounded-md border-2 border-dashed border-violet/50 bg-violet-50/50 px-4 py-3 text-[15px] font-medium text-violet-deep transition hover:border-violet hover:bg-violet-50">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-violet text-white transition-transform duration-300 group-hover:scale-110">{video ? <PlayCircle size={16} /> : <BookOpenText size={15} />}</span>
        {video ? 'Voir la bande-annonce gratuite' : 'Lire un extrait gratuit'}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={video ? `Bande-annonce — ${title}` : `Extrait gratuit — ${title}`} size="xl">
        {video ? (
          <div className="bg-ink">
            <video src={`/api/preview/${productId}`} poster={poster ?? undefined} controls autoPlay playsInline className="aspect-video w-full" controlsList="nodownload" />
          </div>
        ) : (
          <div className="h-[75vh]"><PdfReader productId={productId} title={title} initialPage={1} watermark="EXTRAIT GRATUIT · OPALIS" src={`/api/preview/${productId}`} trackProgress={false} /></div>
        )}
        <p className="border-t hairline px-6 py-4 text-sm text-neutral-600">{video ? 'Ceci est un aperçu. La formation complète est disponible dès l’achat.' : 'Ceci est un extrait. Le document complet est disponible dès l’achat.'}</p>
      </Modal>
    </>
  );
}
