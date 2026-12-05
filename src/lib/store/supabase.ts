import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Query, Store } from './types';

/* Adaptateur Supabase (PostgreSQL). Utilise la clé service_role CÔTÉ SERVEUR UNIQUEMENT.
   Toutes les tables ont la RLS activée sans politique publique : aucune lecture possible
   depuis le navigateur, tout passe par le serveur Next.js. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let client: SupabaseClient<any, any, any> | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function supabaseAdmin(): SupabaseClient<any, any, any> {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: process.env.SUPABASE_SCHEMA || 'public' },
    });
  }
  return client!;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Builder = any;

function apply(b: Builder, q: Query<unknown> = {}): Builder {
  for (const [k, v] of Object.entries(q.eq ?? {})) b = v === null ? b.is(k, null) : b.eq(k, v);
  for (const [k, v] of Object.entries(q.neq ?? {})) b = v === null ? b.not(k, 'is', null) : b.neq(k, v);
  for (const [k, v] of Object.entries(q.in ?? {})) b = b.in(k, v as unknown[]);
  for (const [k, v] of Object.entries(q.gte ?? {})) b = b.gte(k, v);
  for (const [k, v] of Object.entries(q.lte ?? {})) b = b.lte(k, v);
  if (q.search && q.search.term.trim()) {
    const t = q.search.term.trim().replace(/[%,()*]/g, ' ');
    b = b.or(q.search.columns.map((c) => `${c}.ilike.%${t}%`).join(','));
  }
  return b;
}

function fail(error: { message: string; code?: string } | null) {
  if (!error) return;
  const e = new Error(error.message) as Error & { code?: string };
  e.code = error.code;
  throw e;
}

export const supabaseStore: Store = {
  kind: 'supabase',
  async list(table, q = {}) {
    let b = apply(supabaseAdmin().from(table).select('*', { count: 'exact' }), q as never);
    if (q.order) b = b.order(q.order.column, { ascending: q.order.ascending ?? true, nullsFirst: false });
    if (q.limit !== undefined) b = b.range(q.offset ?? 0, (q.offset ?? 0) + q.limit - 1);
    const { data, error, count } = await b;
    fail(error);
    return { rows: (data ?? []) as never, count: count ?? (data?.length ?? 0) };
  },
  async get(table, id) {
    const { data, error } = await supabaseAdmin().from(table).select('*').eq('id', id).maybeSingle();
    fail(error);
    return (data ?? null) as never;
  },
  async findOne(table, eq) {
    const { data, error } = await apply(supabaseAdmin().from(table).select('*'), { eq } as never).limit(1).maybeSingle();
    fail(error);
    return (data ?? null) as never;
  },
  async insert(table, row) {
    const { data, error } = await supabaseAdmin().from(table).insert(row as never).select('*').single();
    fail(error);
    return data as never;
  },
  async update(table, where, patch) {
    const { data, error } = await apply(supabaseAdmin().from(table).update(patch as never), where as never).select('*');
    fail(error);
    return (data ?? []) as never;
  },
  async remove(table, eq) {
    const { data, error } = await apply(supabaseAdmin().from(table).delete(), { eq } as never).select('id');
    fail(error);
    return data?.length ?? 0;
  },
};
