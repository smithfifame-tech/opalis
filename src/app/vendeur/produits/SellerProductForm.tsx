'use client';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Save } from 'lucide-react';
import { saveSellerProductAction } from '../actions';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/lib/types';

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className="btn-violet" disabled={pending}>{pending ? <Spinner size={15} /> : <Save size={16} />}{label}</button>;
}

export function SellerProductForm({ product, categories, commission }: { product: Partial<Product> | null; categories: { id: string; name: string }[]; commission: number }) {
  const router = useRouter(); const toast = useToast();
  const [state, action] = useActionState(saveSellerProductAction.bind(null, product?.id ?? null), null);
  const [type, setType] = useState(product?.type ?? 'ebook');
  const [price, setPrice] = useState(product?.price ?? 5000);
  useEffect(() => {
    if (state?.error) toast({ kind: 'error', title: 'Enregistrement impossible', description: state.error });
    if (state?.ok) { toast({ kind: 'success', title: state.message ?? 'Enregistré' }); if (!product?.id && state.id) router.push(`/vendeur/produits/${state.id}?cree=1`); else router.refresh(); }
  }, [state, toast, router, product?.id]);
  const net = Math.round(price - (price * commission) / 100);
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2"><label htmlFor="title" className="field-label">Titre</label><input id="title" name="title" required minLength={4} maxLength={120} defaultValue={product?.title} className="input" /></div>
      <div className="sm:col-span-2"><label htmlFor="subtitle" className="field-label">Accroche (une phrase)</label><input id="subtitle" name="subtitle" maxLength={180} defaultValue={product?.subtitle} className="input" /></div>
      <div><label htmlFor="type" className="field-label">Type</label>
        <select id="type" name="type" className="input" value={type} onChange={(e) => setType(e.target.value as Product['type'])}>
          <option value="ebook">Ebook (PDF)</option><option value="course">Formation vidéo</option><option value="document">Document / modèle</option><option value="service">Prestation de service</option>
        </select></div>
      <div><label htmlFor="category_id" className="field-label">Catégorie</label>
        <select id="category_id" name="category_id" className="input" defaultValue={product?.category_id ?? ''}><option value="">—</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div><label htmlFor="price" className="field-label">Prix (FCFA)</label><input id="price" name="price" type="number" min={500} step={100} required value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} className="input tabular" />
        <p className="field-hint">Vous recevez <strong className="text-violet-deep">{formatPrice(net)}</strong> par vente (commission {commission} %).</p></div>
      <div><label htmlFor="compare_at_price" className="field-label">Prix barré (facultatif)</label><input id="compare_at_price" name="compare_at_price" type="number" min={0} step={100} defaultValue={product?.compare_at_price ?? ''} className="input tabular" /></div>
      <div className="sm:col-span-2"><label htmlFor="description" className="field-label">Description</label><textarea id="description" name="description" required minLength={60} rows={6} defaultValue={product?.description} className="input h-auto py-3" /></div>
      <div><label htmlFor="features" className="field-label">Points forts (un par ligne)</label><textarea id="features" name="features" rows={4} defaultValue={product?.features?.join('\n')} className="input h-auto py-3" /></div>
      <div><label htmlFor="includes" className="field-label">Contenu inclus (un par ligne)</label><textarea id="includes" name="includes" rows={4} defaultValue={product?.includes?.join('\n')} className="input h-auto py-3" /></div>
      <div><label htmlFor="level" className="field-label">Niveau</label><select id="level" name="level" defaultValue={product?.level ?? ''} className="input"><option value="">—</option><option>Débutant</option><option>Intermédiaire</option><option>Avancé</option></select></div>
      <div><label htmlFor="format" className="field-label">Format</label><input id="format" name="format" defaultValue={product?.format ?? ''} placeholder={type === 'course' ? 'Vidéo HD' : type === 'service' ? 'Prestation' : 'PDF'} className="input" /></div>
      {type === 'course' ? <div><label htmlFor="duration" className="field-label">Durée totale</label><input id="duration" name="duration" defaultValue={product?.duration ?? ''} placeholder="Ex. 3 h 20" className="input" /></div>
        : type === 'service' ? <div><label htmlFor="delivery_days" className="field-label">Délai de réalisation (jours)</label><input id="delivery_days" name="delivery_days" type="number" min={1} defaultValue={product?.delivery_days ?? 7} className="input" /></div>
        : <div><label htmlFor="pages" className="field-label">Nombre de pages</label><input id="pages" name="pages" type="number" min={1} defaultValue={product?.pages ?? ''} className="input" /></div>}
      <div><label htmlFor="status" className="field-label">Statut</label><select id="status" name="status" defaultValue={product?.status ?? 'draft'} className="input"><option value="draft">Brouillon (invisible)</option><option value="published">Publié</option></select></div>
      <div className="sm:col-span-2"><Submit label={product?.id ? 'Enregistrer' : 'Créer le produit'} /></div>
    </form>
  );
}
