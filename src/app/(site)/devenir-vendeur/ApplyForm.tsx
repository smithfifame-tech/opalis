'use client';
import { Calculator, Send } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { startTransition, useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { applyAsSellerAction } from '@/app/vendeur/actions';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';
import { formatPrice } from '@/lib/format';

export function EarningsCalculator({ commission }: { commission: number }) {
  const [price, setPrice] = useState(15000);
  const [sales, setSales] = useState(20);
  const fee = Math.round((price * commission) / 100);
  return (
    <div className="rounded-2xl bg-white p-6 text-ink shadow-lift md:p-8">
      <p className="flex items-center gap-2 text-sm font-semibold text-violet-deep"><Calculator size={16} />Simulez vos gains</p>
      <label className="mt-6 block text-sm text-neutral-600">Prix de votre produit <span className="float-right font-semibold text-ink tabular">{formatPrice(price)}</span></label>
      <input type="range" min={1000} max={100000} step={500} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="mt-2 w-full accent-violet" />
      <label className="mt-5 block text-sm text-neutral-600">Ventes par mois <span className="float-right font-semibold text-ink tabular">{sales}</span></label>
      <input type="range" min={1} max={300} value={sales} onChange={(e) => setSales(Number(e.target.value))} className="mt-2 w-full accent-violet" />
      <dl className="mt-6 space-y-2 border-t hairline pt-5 text-sm">
        <div className="flex justify-between"><dt className="text-neutral-500">Par vente, vous recevez</dt><dd className="font-semibold tabular">{formatPrice(price - fee)}</dd></div>
        <div className="flex justify-between"><dt className="text-neutral-500">Commission plateforme ({commission} %)</dt><dd className="tabular text-neutral-500">{formatPrice(fee)}</dd></div>
      </dl>
      <div className="mt-5 rounded-xl bg-violet-deep p-5 text-white">
        <p className="text-sm text-white/70">Vos gains estimés par mois</p>
        <p className="mt-1 text-3xl font-semibold tabular">{formatPrice((price - fee) * sales)}</p>
      </div>
    </div>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return <button className="btn-violet btn-lg w-full sm:w-auto" disabled={pending}>{pending ? <><Spinner size={16} />Envoi…</> : <><Send size={17} />Envoyer ma demande</>}</button>;
}

/* La photo de la pièce d'identité est réduite dans le navigateur avant l'envoi. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size < 900_000) return file;
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.85));
  return b ? new File([b], 'piece-identite.jpg', { type: 'image/jpeg' }) : file;
}

/** Photo de profil : recadrage carré automatique (640 px) avant l'envoi. */
async function squareCrop(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas'); c.width = 640; c.height = 640;
  c.getContext('2d')!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 640, 640);
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.86));
  return b ? new File([b], 'photo-profil.jpg', { type: 'image/jpeg' }) : file;
}

export function ApplyForm({ networks, defaults }: { networks: { code: string; name: string }[]; defaults: { name: string; phone: string; shop: string; bio: string; specialty: string } }) {
  const toast = useToast(); const router = useRouter();
  const [state, action] = useActionState(applyAsSellerAction, null);
  useEffect(() => {
    if (state?.error) toast({ kind: 'error', title: 'Demande incomplète', description: state.error });
    if (state?.ok) { toast({ kind: 'success', title: state.message ?? 'Demande envoyée' }); router.refresh(); }
  }, [state, toast, router]);
  return (
    <form action={async (fd) => {
      const f = fd.get('id_document'); if (f instanceof File && f.size) fd.set('id_document', await shrink(f));
      const l = fd.get('logo'); if (l instanceof File && l.size && l.type.startsWith('image/')) fd.set('logo', await squareCrop(l).catch(() => l)); else fd.delete('logo');
      startTransition(() => action(fd));
    }} className="mt-8 grid gap-5 sm:grid-cols-2">
      <div><label htmlFor="shop_name" className="field-label">Nom de la boutique</label><input id="shop_name" name="shop_name" required minLength={3} maxLength={60} defaultValue={defaults.shop} className="input" placeholder="Ex. Studio Akwè" /></div>
      <div><label htmlFor="specialty" className="field-label">Domaine</label><input id="specialty" name="specialty" maxLength={80} defaultValue={defaults.specialty} className="input" placeholder="Ex. Marketing digital, design…" /></div>
      <div className="sm:col-span-2"><label htmlFor="bio" className="field-label">Présentation</label><textarea id="bio" name="bio" required minLength={40} rows={4} maxLength={1200} defaultValue={defaults.bio} className="input h-auto py-3" placeholder="Votre parcours, ce que vous allez vendre, à qui cela s’adresse…" /></div>
      <div><label htmlFor="legal_name" className="field-label">Nom complet (ou entreprise)</label><input id="legal_name" name="legal_name" required defaultValue={defaults.name} className="input" /></div>
      <div><label htmlFor="id_document" className="field-label">Pièce d’identité (photo ou PDF)</label><input id="id_document" name="id_document" type="file" required accept="image/*,application/pdf" className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-ink file:bg-white file:px-3 file:py-2 file:text-sm" /></div>
      <div className="sm:col-span-2"><label htmlFor="logo" className="field-label">Photo de profil ou logo (facultatif)</label><input id="logo" name="logo" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-ink file:bg-white file:px-3 file:py-2 file:text-sm" /><p className="field-hint">Recadrée automatiquement. Vous pourrez aussi ajouter la couverture de votre boutique une fois certifié.</p></div>
      <div><label htmlFor="phone" className="field-label">Numéro Mobile Money pour vos retraits</label><input id="phone" name="phone" type="tel" required defaultValue={defaults.phone} className="input" placeholder="+229 01 97 00 00 00" /></div>
      <div><label htmlFor="network" className="field-label">Opérateur</label><select id="network" name="network" required className="input">{networks.map((n) => <option key={n.code} value={n.code}>{n.name}</option>)}</select></div>
      <label className="flex items-start gap-3 text-sm sm:col-span-2"><input type="checkbox" name="terms" required className="mt-0.5 h-4 w-4 accent-violet" /><span>J’accepte les <a href="/legal/vendeurs" target="_blank" className="link">conditions des vendeurs</a>, dont la commission de la plateforme sur chaque vente, et je certifie détenir les droits sur les contenus que je publierai.</span></label>
      <div className="sm:col-span-2"><Submit /></div>
    </form>
  );
}
