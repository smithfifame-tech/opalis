'use client';
import { useActionState, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { Save } from 'lucide-react';
import clsx from 'clsx';
import type { FieldDef } from '@/lib/admin/resources';
import { Spinner } from '../ui/Basics';
import { useToast } from '../ui/Toast';

type R = { ok?: boolean; error?: string; message?: string; id?: string } | null;
export type Options = Record<string, { value: string; label: string }[]>;

const toInput = (f: FieldDef, v: unknown) => {
  if (v === null || v === undefined) return '';
  if (f.type === 'list') return (v as string[]).join('\n');
  if (f.type === 'json') return (v as unknown[]).length ? JSON.stringify(v, null, 2) : '';
  if (f.type === 'datetime') return String(v).slice(0, 16);
  return String(v);
};

export function FieldsGrid({ fields, values, options }: { fields: FieldDef[]; values: Record<string, unknown>; options: Options }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `f-${f.name}`;
        const opts = f.options ?? (f.optionsFrom ? options[f.optionsFrom] : []) ?? [];
        const v = values[f.name];
        if (f.type === 'checkbox') return (
          <label key={f.name} className="flex items-center gap-3 rounded-md border border-neutral-200 px-4 py-3 text-sm"><input type="checkbox" name={f.name} defaultChecked={Boolean(v)} className="h-4 w-4 accent-violet" />{f.label}</label>
        );
        return (
          <div key={f.name} className={clsx(f.colSpan === 2 && 'sm:col-span-2')}>
            <label htmlFor={id} className="field-label">{f.label}{f.required && <span className="text-violet"> *</span>}</label>
            {f.type === 'textarea' || f.type === 'list' || f.type === 'json' ? (
              <textarea id={id} name={f.name} defaultValue={toInput(f, v)} rows={f.type === 'json' ? 6 : 4} className={clsx('input', f.type === 'json' && 'font-mono text-xs')} placeholder={f.placeholder} />
            ) : f.type === 'select' ? (
              <select id={id} name={f.name} defaultValue={toInput(f, v)} className="input">
                {!f.required && !opts.some((o) => o.value === '') && <option value="">—</option>}
                {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : f.type === 'multiselect' ? (
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-ink/80 p-2">
                {opts.map((o) => <label key={o.value} className="flex items-center gap-2.5 rounded px-2 py-1.5 text-sm hover:bg-violet-50"><input type="checkbox" name={f.name} value={o.value} defaultChecked={Array.isArray(v) && v.includes(o.value)} className="h-4 w-4 accent-violet" />{o.label}</label>)}
              </div>
            ) : (
              <input id={id} name={f.name} type={f.type === 'datetime' ? 'datetime-local' : f.type === 'number' ? 'text' : f.type === 'email' ? 'email' : f.type === 'password' ? 'password' : 'text'}
                inputMode={f.type === 'number' ? 'numeric' : undefined} defaultValue={toInput(f, v)} required={f.required} placeholder={f.placeholder} className={clsx('input', f.uppercase && 'uppercase font-mono')} />
            )}
            {f.hint && <p className="field-hint">{f.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}

function SaveBtn({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className="btn-primary" disabled={pending}>{pending ? <Spinner /> : <Save size={16} />}{label}</button>;
}

export function ResourceForm({ action, fields, values, options, onDone, submitLabel = 'Enregistrer', footer }: {
  action: (s: R, fd: FormData) => Promise<R>; fields: FieldDef[]; values: Record<string, unknown>; options: Options; onDone?: (r: R) => void; submitLabel?: string; footer?: React.ReactNode;
}) {
  const [state, formAction] = useActionState(action, null);
  const toast = useToast();
  useEffect(() => {
    if (!state) return;
    if (state.error) toast({ kind: 'error', title: 'Vérifiez le formulaire', description: state.error });
    else if (state.ok) { toast({ kind: 'success', title: state.message ?? 'Enregistré' }); onDone?.(state); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <form action={formAction} className="space-y-6">
      {typeof values.id === 'string' && <input type="hidden" name="id" value={values.id} />}
      <FieldsGrid fields={fields} values={values} options={options} />
      {state?.error && <p className="rounded-md bg-ink px-3 py-2.5 text-sm text-white" role="alert">{state.error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t hairline pt-5">{footer}<SaveBtn label={submitLabel} /></div>
    </form>
  );
}
