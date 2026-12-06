'use client';
import { useRouter } from 'next/navigation';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { attachCoverAction, removeCoverAction, uploadCoverAction } from '@/app/admin/actions';
import { ProductCover } from '../illustrations/ProductCover';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

/* Réduit l'image dans le navigateur (1200 × 1600 max, WebP) : envoi rapide, affichage léger pour les clients. */
async function prepare(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bmp.width, 1600 / bmp.height);
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.86));
  if (!blob || blob.type !== 'image/webp') {
    const jpg = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.88));
    return new File([jpg!], 'couverture.jpg', { type: 'image/jpeg' });
  }
  return new File([blob], 'couverture.webp', { type: 'image/webp' });
}

export function CoverUploader({ product, image, direct }: {
  product: { id: string; title: string; type: string; cover_variant: number }; image: string | null; direct: boolean;
}) {
  const toast = useToast(); const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<'' | 'send' | 'remove'>('');
  const [over, setOver] = useState(false);
  const isVideo = product.type === 'course';

  async function send(raw: File) {
    if (!raw.type.startsWith('image/')) { toast({ kind: 'error', title: 'Format non pris en charge', description: 'Choisissez une image JPG, PNG ou WebP.' }); return; }
    setBusy('send');
    try {
      const file = await prepare(raw);
      setPreview(URL.createObjectURL(file));
      let r;
      if (direct) {
        const blob = await upload(`covers/${product.id}/${file.name}`, file, { access: 'private', handleUploadUrl: '/api/admin/blob', contentType: file.type });
        r = await attachCoverAction(product.id, blob.url);
      } else {
        const fd = new FormData(); fd.set('file', file); r = await uploadCoverAction(product.id, fd);
      }
      if (r?.error) throw new Error(r.error);
      toast({ kind: 'success', title: r?.message ?? 'Photo enregistrée' }); router.refresh();
    } catch (e) { setPreview(null); toast({ kind: 'error', title: 'Envoi impossible', description: (e as Error).message }); }
    finally { setBusy(''); }
  }
  async function remove() {
    setBusy('remove');
    const r = await removeCoverAction(product.id);
    setBusy(''); setPreview(null);
    if (r?.error) toast({ kind: 'error', title: r.error }); else { toast({ kind: 'success', title: r?.message ?? 'Photo retirée' }); router.refresh(); }
  }

  const shown = preview ?? image;
  return (
    <div>
      <p className="text-sm font-semibold">{isVideo ? 'Image de couverture de la vidéo' : 'Photo de couverture'}</p>
      <p className="mt-0.5 text-xs text-neutral-500">
        {isVideo ? 'Affichée dans le catalogue, sur la fiche et en attendant le lancement de la vidéo.' : 'Affichée dans le catalogue, sur la fiche et dans la bibliothèque.'} Format portrait 3:4 conseillé (1200 × 1600).
      </p>
      <button type="button" onClick={() => input.current?.click()} disabled={!!busy}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) send(f); }}
        className={`group relative mx-auto mt-4 block w-40 overflow-hidden rounded-md shadow-lift outline-none ring-violet ring-offset-2 transition focus-visible:ring-2 ${over ? 'ring-2' : ''}`}
        aria-label="Choisir une photo de couverture">
        <ProductCover variant={product.cover_variant} image={shown} title={product.title} type={product.type} className="w-full" />
        <span className={`absolute inset-0 grid place-items-center bg-violet-deep/70 text-white transition-opacity ${busy || over ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
          {busy === 'send' ? <Spinner size={22} /> : <span className="flex flex-col items-center gap-1.5 text-xs font-medium"><UploadCloud size={22} />{shown ? 'Changer la photo' : 'Ajouter une photo'}</span>}
        </span>
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) send(f); e.target.value = ''; }} />
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => input.current?.click()} disabled={!!busy} className="btn-outline btn-sm"><ImagePlus size={15} />{image ? 'Changer' : 'Ajouter une photo'}</button>
        {image && <button type="button" onClick={remove} disabled={!!busy} className="btn-ghost btn-sm text-neutral-600">{busy === 'remove' ? <Spinner size={14} /> : <Trash2 size={15} />}Retirer</button>}
      </div>
    </div>
  );
}
