'use client';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FieldDef, ResourceDef } from '@/lib/admin/resources';
import { deleteRecord, saveRecord } from '@/app/admin/actions';
import { formatDate, formatPrice, typeLabel } from '@/lib/format';
import { DataTable } from './DataTable';
import { ResourceForm, type Options } from './ResourceForm';
import { ActionButton } from './ActionButton';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/Basics';

type Rec = { id: string } & { [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

function cell(kind: string | undefined, v: unknown) {
  if (v === null || v === undefined || v === '') return <span className="text-neutral-400">—</span>;
  switch (kind) {
    case 'price': return <span className="tabular">{formatPrice(Number(v))}</span>;
    case 'date': return <span className="text-neutral-600">{formatDate(String(v))}</span>;
    case 'status': return <StatusBadge status={String(v)} />;
    case 'bool': return <StatusBadge status={v ? 'active' : 'inactive'} />;
    case 'percent': return <span className="tabular">{String(v)} %</span>;
    case 'mono': return <span className="font-mono text-xs">{String(v)}</span>;
    default: return <span>{typeLabel[String(v)] ?? String(v)}</span>;
  }
}

/** Gestion CRUD générique : table + création/modification en modale + suppression confirmée. */
export function ResourceManager({ def, rows, options, addLabel, filterField, filters }: {
  def: Pick<ResourceDef, 'key' | 'label' | 'singular' | 'columns' | 'search'> & { fields: FieldDef[] }; rows: object[]; options: Options; addLabel?: string;
  filterField?: string; filters?: { value: string; label: string }[];
}) {
  const [editing, setEditing] = useState<Rec | null>(null);
  const [creating, setCreating] = useState(false);
  const router = useRouter();
  const close = () => { setEditing(null); setCreating(false); router.refresh(); };
  return (
    <>
      <div className="mb-4 flex justify-end"><button onClick={() => setCreating(true)} className="btn-primary"><Plus size={16} />{addLabel ?? `Ajouter`}</button></div>
      <DataTable headers={def.columns.map((c) => c.label)} filters={filters}
        rows={(rows as Rec[]).map((r) => ({
          id: r.id, filter: filterField ? String(r[filterField]) : undefined, search: def.search.map((s) => String(r[s] ?? '')).join(' '),
          cells: def.columns.map((c, i) => i === 0 ? <button key={c.name} onClick={() => setEditing(r)} className="text-left font-medium hover:text-violet">{String(r[c.name] ?? '—')}</button> : cell(c.kind, r[c.name])),
          actions: <>
            <button onClick={() => setEditing(r)} className="btn-ghost h-8 w-8 p-0" aria-label="Modifier"><Pencil size={15} /></button>
            <ActionButton action={() => deleteRecord(def.key, r.id)} className="btn-ghost h-8 w-8 p-0" title="Supprimer" confirm={`Supprimer ce(tte) ${def.singular} ? Cette action est définitive.`} confirmLabel="Supprimer"><Trash2 size={15} /></ActionButton>
          </>,
        }))} />
      <Modal open={creating || !!editing} onClose={() => { setEditing(null); setCreating(false); }} title={editing ? `Modifier — ${def.singular}` : `Nouveau(elle) ${def.singular}`} size="lg">
        {(creating || editing) && (
          <ResourceForm key={editing?.id ?? 'new'} action={saveRecord.bind(null, def.key)} fields={def.fields} values={editing ?? {}} options={options} onDone={close} />
        )}
      </Modal>
    </>
  );
}
