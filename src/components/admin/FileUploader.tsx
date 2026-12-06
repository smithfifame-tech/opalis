'use client';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Eye, FileUp, Lock, Trash2 } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { upload } from '@vercel/blob/client';
import { attachPreviewAction, attachUploadedFile, removePreviewAction, uploadFileAction, uploadPreviewAction } from '@/app/admin/actions';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

const cleanName = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80) || 'fichier';

/** Envoi d'un fichier protégé (ebook, vidéo, document).
 *  - Stockage privé Vercel actif : envoi direct navigateur → stockage, par morceaux, avec progression (vidéos lourdes).
 *  - Sinon : envoi via le serveur (≤ 4 Mo). */
export function FileUploader({ productId, current, accept, direct, kind = 'file', productType }: { productId: string; current: string | null; accept: string; direct: boolean; kind?: 'file' | 'preview'; productType?: string }) {
  const toast = useToast(); const router = useRouter();
  const preview = kind === 'preview';
  const [state, formAction] = useActionState((preview ? uploadPreviewAction : uploadFileAction).bind(null, productId), null);
  const [removing, setRemoving] = useState(false);
  const title = preview ? (productType === 'course' ? 'Bande-annonce gratuite' : 'Extrait gratuit') : 'Fichier protégé';
  const hint = preview
    ? (productType === 'course' ? 'Courte vidéo (1 à 3 min) visible par tous sur la fiche, avant l’achat.' : 'Quelques pages en PDF, lisibles par tous sur la fiche, avant l’achat.')
    : null;
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  useEffect(() => {
    if (state?.error) toast({ kind: 'error', title: 'Envoi impossible', description: state.error });
    if (state?.ok) { toast({ kind: 'success', title: state.message ?? 'Fichier enregistré' }); router.refresh(); }
  }, [state, toast, router]);

  async function directUpload(file: File) {
    setBusy(true); setPct(0);
    try {
      const blob = await upload(`${preview ? 'previews' : 'products'}/${productId}/${cleanName(file.name)}`, file, {
        access: 'private', handleUploadUrl: '/api/admin/blob', contentType: file.type || undefined,
        multipart: file.size > 20 * 1024 * 1024, onUploadProgress: (e) => setPct(Math.round(e.percentage)),
      });
      const r = preview ? await attachPreviewAction(productId, blob.url, file.name) : await attachUploadedFile(productId, blob.url, file.name);
      if (r?.error) throw new Error(r.error);
      toast({ kind: 'success', title: r?.message ?? 'Fichier envoyé' }); router.refresh();
    } catch (e) { toast({ kind: 'error', title: 'Envoi impossible', description: (e as Error).message }); }
    finally { setBusy(false); setPct(0); }
  }

  return (
    <div className="rounded-lg border border-dashed border-ink/40 p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-violet-50 text-violet">{preview ? <Eye size={18} /> : <Lock size={18} />}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{title}</p>
          {hint && <p className="text-xs text-neutral-500">{hint}</p>}
          {current ? <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-neutral-600"><CheckCircle2 size={14} className="shrink-0 text-violet" /><span className="truncate">{current.startsWith('blob:') ? 'Fichier enregistré' : current}</span></p> : <p className="text-sm text-neutral-500">{preview ? 'Aucun aperçu pour le moment.' : 'Aucun fichier. Les clients verront « contenu en cours de mise en ligne ».'}</p>}
          {!preview && <p className="mt-1 text-xs text-neutral-500">{direct ? 'Stockage privé : seuls les acheteurs y accèdent. Vidéos jusqu’à 2 Go.' : 'Fichiers ≤ 4 Mo (stockage des gros fichiers non activé).'}</p>}
        </div>
      </div>
      {direct ? (
        <div className="mt-4">
          <label className={`btn-outline btn-sm cursor-pointer ${busy ? 'pointer-events-none opacity-70' : ''}`}>
            {busy ? <><Spinner size={14} />Envoi… {pct} %</> : <><FileUp size={15} />{current ? 'Remplacer le fichier' : 'Choisir un fichier'}</>}
            <input type="file" accept={accept} className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) directUpload(f); e.target.value = ''; }} />
          </label>
          {preview && current && !busy && (
            <button type="button" disabled={removing} className="btn-ghost btn-sm ml-2 text-neutral-600" onClick={async () => { setRemoving(true); const r = await removePreviewAction(productId); setRemoving(false); if (r?.error) toast({ kind: 'error', title: r.error }); else { toast({ kind: 'success', title: r?.message ?? 'Retiré' }); router.refresh(); } }}>
              {removing ? <Spinner size={14} /> : <Trash2 size={15} />}Retirer
            </button>
          )}
          {busy && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-violet-50"><div className="h-full rounded-full bg-violet transition-[width] duration-300" style={{ width: `${pct}%` }} /></div>}
        </div>
      ) : (
        <form action={formAction} className="mt-4 flex flex-wrap items-center gap-2">
          <input type="file" name="file" accept={accept} required className="text-sm file:mr-3 file:rounded-md file:border file:border-ink file:bg-white file:px-3 file:py-1.5 file:text-sm" />
          <UploadSubmit />
        </form>
      )}
    </div>
  );
}

function UploadSubmit() {
  const { pending } = useFormStatus();
  return <button className="btn-primary btn-sm" disabled={pending}>{pending ? <Spinner size={14} /> : <FileUp size={15} />}Envoyer</button>;
}
