'use client';
import { useRouter } from 'next/navigation';
import { ResourceForm, type Options } from '@/components/admin/ResourceForm';
import { saveRecord } from '../actions';
import type { FieldDef } from '@/lib/admin/resources';

export function ProductEditor({ fields, values, options, isNew }: { fields: FieldDef[]; values: Record<string, unknown>; options: Options; isNew: boolean }) {
  const router = useRouter();
  return (
    <ResourceForm action={saveRecord.bind(null, 'products')} fields={fields} values={values} options={options} submitLabel={isNew ? 'Créer le produit' : 'Enregistrer'}
      onDone={(r) => { if (isNew && r?.id) router.push(`/admin/produits/${r.id}?cree=1`); else router.refresh(); }} />
  );
}
