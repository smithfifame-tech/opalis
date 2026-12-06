'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, Wand2 } from 'lucide-react';
import { removeShopImageAction, uploadShopImageAction } from '@/app/vendeur/actions';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';

type Kind = 'logo' | 'banner';
const SIZE: Record<Kind, [number, number]> = { logo: [640, 640], banner: [1800, 560] };

/** Recadre automatiquement l'image au bon format (centrée), la redimensionne et la compresse avant l'envoi. */
async function autoCrop(file: File, kind: Kind): Promise<File> {
  const [w, h] = SIZE[kind];
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Image illisible.')); i.src = url; });
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / scale, sh = h / scale;
    // Portrait : on garde plutôt le haut de l'image (visages) ; sinon centré
    const sx = (img.naturalWidth - sw) / 2;
    const sy = kind === 'logo' || img.naturalHeight <= img.naturalWidth ? (img.naturalHeight - sh) / 2 : (img.naturalHeight - sh) * 0.3;
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d')!; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.86));
    if (!blob) throw new Error('Conversion impossible.');
    return new File([blob], kind === 'logo' ? 'photo-profil.jpg' : 'couverture-boutique.jpg', { type: 'image/jpeg' });
  } finally { URL.revokeObjectURL(url); }
}

export function ShopImagesEditor({ shopName, logoSrc, bannerSrc, autoBanner }: { shopName: string; logoSrc: string | null; bannerSrc: string | null; autoBanner: string }) {
  const router = useRouter(); const toast = useToast();
  const logoInput = useRef<HTMLInputElement>(null); const bannerInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Partial<Record<Kind, string>>>({});
  const [busy, setBusy] = useState<Kind | null>(null);
  const [over, setOver] = useState(false);

  async function send(kind: Kind, raw: File) {
    if (!raw.type.startsWith('image/')) { toast({ kind: 'error', title: 'Choisissez une image (JPG, PNG ou WebP).' }); return; }
    if (raw.size > 15 * 1024 * 1024) { toast({ kind: 'error', title: 'Image trop lourde (15 Mo maximum).' }); return; }
    setBusy(kind);
    try {
      const file = await autoCrop(raw, kind);
      setPreview((p) => ({ ...p, [kind]: URL.createObjectURL(file) }));
      const fd = new FormData(); fd.set('image', file);
      const r = await uploadShopImageAction(kind, fd);
      if (r?.error) { toast({ kind: 'error', title: r.error }); setPreview((p) => ({ ...p, [kind]: undefined })); }
      else { toast({ kind: 'success', title: r?.message ?? 'Image enregistrée' }); router.refresh(); }
    } catch (e) { toast({ kind: 'error', title: (e as Error).message || 'Envoi impossible.' }); setPreview((p) => ({ ...p, [kind]: undefined })); }
    setBusy(null);
  }
  async function remove(kind: Kind) {
    setBusy(kind);
    const r = await removeShopImageAction(kind);
    setBusy(null);
    if (r?.error) toast({ kind: 'error', title: r.error });
    else { setPreview((p) => ({ ...p, [kind]: undefined })); toast({ kind: 'success', title: r?.message ?? 'Retiré' }); router.refresh(); }
  }

  const banner = preview.banner ?? bannerSrc;
  const logo = preview.logo ?? logoSrc;
  return (
    <div className="overflow-hidden rounded-xl border hairline bg-white">
      {/* Couverture */}
      <div className={`group relative aspect-[16/7] w-full overflow-hidden bg-violet-deep sm:aspect-[45/14] ${over ? 'ring-4 ring-inset ring-violet' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) send('banner', f); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={banner ?? autoBanner} alt="" className={`h-full w-full object-cover ${banner ? '' : 'opacity-80 grayscale'}`} />
        {!banner && <div className="absolute inset-0 bg-violet/50 mix-blend-multiply" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent" />
        {!banner && <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-violet-deep"><Wand2 size={13} />Couverture automatique</span>}
        <div className="absolute bottom-3 right-3 flex gap-2">
          <button type="button" onClick={() => bannerInput.current?.click()} disabled={!!busy} className="btn btn-sm bg-white text-ink shadow-soft hover:bg-violet-50">
            {busy === 'banner' ? <Spinner size={14} /> : <ImagePlus size={15} />}{banner ? 'Changer la couverture' : 'Ajouter ma couverture'}
          </button>
          {bannerSrc && <button type="button" onClick={() => remove('banner')} disabled={!!busy} className="btn btn-sm h-9 w-9 bg-white/90 p-0 text-ink hover:bg-white" aria-label="Retirer la couverture"><Trash2 size={15} /></button>}
        </div>
        <input ref={bannerInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) send('banner', f); e.target.value = ''; }} />
      </div>

      {/* Photo de profil */}
      <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:px-6">
        <div className="relative -mt-12 w-fit sm:-mt-14">
          <button type="button" onClick={() => logoInput.current?.click()} disabled={!!busy} aria-label="Changer la photo de profil"
            className="group/avatar relative block h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-violet shadow-lift sm:h-28 sm:w-28">
            {logo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={logo} alt="" className="h-full w-full object-cover" />
              : <span className="grid h-full w-full place-items-center text-4xl font-semibold text-white">{shopName.slice(0, 1).toUpperCase()}</span>}
            <span className={`absolute inset-0 grid place-items-center bg-ink/55 text-white transition-opacity ${busy === 'logo' ? 'opacity-100' : 'opacity-0 group-hover/avatar:opacity-100'}`}>
              {busy === 'logo' ? <Spinner size={20} /> : <Camera size={22} />}
            </span>
          </button>
          <button type="button" onClick={() => logoInput.current?.click()} disabled={!!busy} aria-label="Ajouter une photo de profil"
            className="absolute bottom-1 right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-violet text-white shadow-soft hover:bg-violet-deep"><Camera size={14} /></button>
          <input ref={logoInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) send('logo', f); e.target.value = ''; }} />
        </div>
        <div className="min-w-0 flex-1 pb-1">
          <p className="truncate text-lg font-semibold">{shopName}</p>
          <p className="text-sm text-neutral-500">Cliquez sur la photo ou la couverture pour les changer : elles sont recadrées et enregistrées automatiquement.</p>
        </div>
        {logoSrc && <button type="button" onClick={() => remove('logo')} disabled={!!busy} className="btn-ghost btn-sm self-start text-neutral-600 sm:self-end"><Trash2 size={14} />Retirer la photo</button>}
      </div>
    </div>
  );
}
