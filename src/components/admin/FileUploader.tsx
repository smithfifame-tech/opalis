'use client';
import { useRouter } from 'next/navigation';
import { CheckCircle2, FileUp, Lock } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { createClient } from '@supabase/supabase-js';
import { attachUploadedFile, signedUploadAction, uploadFileAction } from '@/app/admin/actions';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

/** Envoi d'un fichier vers le stockage PRIVÉ.
 *  - Supabase configuré : envoi direct navigateur → bucket via URL signée (gros fichiers, vidéos).
 *  - Sinon : envoi via Server Action (≤ 4 Mo, mode démo). */
export function FileUploader({ productId, current, accept, direct }: { productId: string; current: string | null; accept: string; direct: boolean }) {
  const toast = useToast(); const router = useRouter();
  const [state, formAction] = useActionState(uploadFileAction.bind(null, productId), null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string>('');
  useEffect(() => {
    if (state?.error) toast({ kind: 'error', title: 'Envoi impossible', description: state.error });
    if (state?.ok) { toast({ kind: 'success', title: state.message ?? 'Fichier enregistré' }); router.refresh(); }
  }, [state, toast, router]);

  async function directUpload(file: File) {
    setBusy(true); setProgress('Préparation…');
    try {
      const s = await signedUploadAction(productId, file.name);
      if (!s) throw new Error('Stockage indisponible.');
      setProgress(`Envoi de ${(file.size / 1048576).toFixed(1)} Mo…`);
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const { error } = await sb.storage.from(process.env.NEXT_PUBLIC_SUPABASE_BUCKET || 'private-content').uploadToSignedUrl(s.path, s.token, file, { contentType: file.type || undefined });
      if (error) throw new Error(error.message);
      const r = await attachUploadedFile(productId, s.path, file.name);
      if (r?.error) throw new Error(r.error);
      toast({ kind: 'success', title: 'Fichier envoyé dans le stockage privé' }); router.refresh();
    } catch (e) { toast({ kind: 'error', title: 'Envoi impossible', description: (e as Error).message }); }
    finally { setBusy(false); setProgress(''); }
  }

  return (
    <div className="rounded-lg border border-dashed border-ink/40 p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-violet-50 text-violet"><Lock size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Fichier protégé</p>
          {current ? <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-neutral-600"><CheckCircle2 size={14} className="text-violet" />{current}</p> : <p className="text-sm text-neutral-500">Aucun fichier. Les clients verront « contenu en cours de mise en ligne ».</p>}
          <p className="mt-1 text-xs text-neutral-500">{direct ? 'Envoi direct vers le bucket Supabase privé (gros fichiers acceptés).' : 'Fichiers ≤ 4 Mo, stockés en base privée. Ajoutez SUPABASE_SERVICE_ROLE_KEY pour activer le bucket privé (vidéos lourdes).'}</p>
        </div>
      </div>
      {direct ? (
        <label className="btn-outline btn-sm mt-4 cursor-pointer">
          {busy ? <><Spinner size={14} />{progress}</> : <><FileUp size={15} />Choisir un fichier</>}
          <input type="file" accept={accept} className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) directUpload(f); e.target.value = ''; }} />
        </label>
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
