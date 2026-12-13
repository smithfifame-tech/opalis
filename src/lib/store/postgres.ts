import postgres from 'postgres';
import type { Query, Store } from './types';

/* Adaptateur PostgreSQL direct (pooler Supabase Supavisor) — rôle applicatif dédié, schéma isolé.
   Utilisé quand DATABASE_URL est défini. Même API que les adaptateurs mémoire et Supabase REST. */

const JSON_COLS = new Set(['features', 'includes', 'curriculum', 'faq', 'video_chapters', 'product_ids', 'raw', 'payload', 'data', 'detail', 'site', 'recovery_codes']);
const IDENT = /^[a-z_][a-z0-9_]*$/;
const id = (s: string) => { if (!IDENT.test(s)) throw new Error(`Identifiant SQL invalide : ${s}`); return `"${s}"`; };

const g = globalThis as unknown as { __opalisSql?: ReturnType<typeof postgres> };
export function sql() {
  if (!g.__opalisSql) {
    const url = process.env.DATABASE_URL!;
    const transactionPooler = /:6543\b|pgbouncer=true/.test(url);
    const local = /@(localhost|127\.0\.0\.1)/.test(url);
    g.__opalisSql = postgres(url, {
      prepare: !transactionPooler,
      max: Number(process.env.DATABASE_POOL_MAX || 5),
      max_pipeline: transactionPooler ? 1 : 100,
      idle_timeout: 20, connect_timeout: 15,
      ssl: local || process.env.DATABASE_SSL === 'disable' ? false : 'require',
      connection: { search_path: process.env.DATABASE_SCHEMA || 'opalis' },
      onnotice: () => {},
      types: {
        numeric: { to: 1700, from: [1700], serialize: (x: unknown) => String(x), parse: (x: string) => Number(x) },
        timestamptz: { to: 1184, from: [1184, 1114], serialize: (x: unknown) => (x instanceof Date ? x.toISOString() : String(x)), parse: (x: string) => new Date(x.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00')).toISOString() },
      },
    } as Parameters<typeof postgres>[1]);
  }
  return g.__opalisSql;
}

class Builder {
  params: unknown[] = [];
  p(col: string, v: unknown) {
    this.params.push(JSON_COLS.has(col) && v !== null && v !== undefined ? JSON.stringify(v) : v);
    return `$${this.params.length}${JSON_COLS.has(col) ? '::jsonb' : ''}`;
  }
  where(q: Query<unknown> = {}) {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(q.eq ?? {})) parts.push(v === null ? `${id(k)} is null` : `${id(k)} = ${this.p(k, v)}`);
    for (const [k, v] of Object.entries(q.neq ?? {})) parts.push(v === null ? `${id(k)} is not null` : `${id(k)} is distinct from ${this.p(k, v)}`);
    for (const [k, list] of Object.entries(q.in ?? {})) {
      const l = list as unknown[];
      parts.push(l.length ? `${id(k)} in (${l.map((x) => this.p(k, x)).join(', ')})` : 'false');
    }
    for (const [k, v] of Object.entries(q.gte ?? {})) parts.push(`${id(k)} >= ${this.p(k, v)}`);
    for (const [k, v] of Object.entries(q.lte ?? {})) parts.push(`${id(k)} <= ${this.p(k, v)}`);
    if (q.search && q.search.term.trim()) {
      const t = this.p('_', `%${q.search.term.trim().replace(/[%_\\]/g, (m) => `\\${m}`)}%`);
      parts.push(`(${q.search.columns.map((c) => `${id(c)}::text ilike ${t}`).join(' or ')})`);
    }
    return parts.length ? ` where ${parts.join(' and ')}` : '';
  }
}

const run = async <T>(text: string, params: unknown[]) => (await sql().unsafe(text, params as never[])) as unknown as T[];
const clean = <T>(rows: (T & { __count?: number })[]) => rows.map(({ __count: _c, ...r }) => r as T);

export const postgresStore: Store = {
  kind: 'supabase',
  async list(table, q = {}) {
    const b = new Builder();
    const w = b.where(q as never);
    let text = `select *, count(*) over()::int as __count from ${id(table)}${w}`;
    if (q.order) text += ` order by ${id(q.order.column)} ${q.order.ascending === false ? 'desc' : 'asc'} nulls last`;
    if (q.limit !== undefined) text += ` limit ${Math.max(0, Math.floor(q.limit))}`;
    if (q.offset) text += ` offset ${Math.max(0, Math.floor(q.offset))}`;
    const rows = await run<Record<string, unknown> & { __count: number }>(text, b.params);
    let count = rows[0]?.__count ?? 0;
    if (!rows.length && q.offset) {
      const c = new Builder();
      count = (await run<{ n: number }>(`select count(*)::int as n from ${id(table)}${c.where(q as never)}`, c.params))[0]?.n ?? 0;
    }
    return { rows: clean(rows) as never, count };
  },
  async get(table, rowId) {
    return ((await run(`select * from ${id(table)} where id = $1 limit 1`, [rowId]))[0] ?? null) as never;
  },
  async findOne(table, eq) {
    const b = new Builder();
    return ((await run(`select * from ${id(table)}${b.where({ eq } as never)} limit 1`, b.params))[0] ?? null) as never;
  },
  async insert(table, row) {
    const b = new Builder();
    const cols = Object.keys(row).filter((k) => (row as Record<string, unknown>)[k] !== undefined);
    const vals = cols.map((c) => b.p(c, (row as Record<string, unknown>)[c]));
    const text = cols.length ? `insert into ${id(table)} (${cols.map(id).join(', ')}) values (${vals.join(', ')}) returning *` : `insert into ${id(table)} default values returning *`;
    return (await run(text, b.params))[0] as never;
  },
  async update(table, where, patch) {
    const b = new Builder();
    const cols = Object.keys(patch).filter((k) => (patch as Record<string, unknown>)[k] !== undefined);
    if (!cols.length) return [];
    const set = cols.map((c) => `${id(c)} = ${b.p(c, (patch as Record<string, unknown>)[c])}`).join(', ');
    return (await run(`update ${id(table)} set ${set}${b.where(where as never)} returning *`, b.params)) as never;
  },
  async remove(table, eq) {
    const b = new Builder();
    const w = b.where({ eq } as never);
    if (!w) throw new Error('Suppression sans condition refusée.');
    return (await run(`delete from ${id(table)}${w} returning id`, b.params)).length;
  },
};
