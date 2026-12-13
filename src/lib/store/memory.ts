import type { TableName, Tables } from '../types';
import type { Query, Store } from './types';
import { buildSeed } from '../seed';

/* Adaptateur mémoire — MODE DÉMO.
   Les données vivent dans le processus Node (réinitialisées au redémarrage).
   Même API que l'adaptateur Supabase : tout le code métier est partagé. */

type DB = { [K in TableName]: Tables[K][] };
const g = globalThis as unknown as { __opalisMemoryDb?: DB };

function db(): DB {
  if (!g.__opalisMemoryDb) g.__opalisMemoryDb = buildSeed() as DB;
  // Tables ajoutées après coup : toujours présentes, même dans une base mémoire déjà créée
  for (const t of ['conversations', 'conversation_messages', 'site_issues', 'monitor_runs', 'seller_subscriptions', 'social_pages', 'user_ledger', 'security_events', 'ip_blocks', 'certificates'] as const) g.__opalisMemoryDb[t] ??= [] as never;
  return g.__opalisMemoryDb;
}

const norm = (v: unknown) => (typeof v === 'string' ? v.toLowerCase() : v);

function matches<T>(row: T, q: Query<T> = {}): boolean {
  const r = row as Record<string, unknown>;
  for (const [k, v] of Object.entries(q.eq ?? {})) if (r[k] !== v) return false;
  for (const [k, v] of Object.entries(q.neq ?? {})) if (r[k] === v) return false;
  for (const [k, list] of Object.entries(q.in ?? {})) if (!(list as unknown[]).includes(r[k])) return false;
  for (const [k, v] of Object.entries(q.gte ?? {})) if (r[k] === null || r[k] === undefined || (r[k] as never) < (v as never)) return false;
  for (const [k, v] of Object.entries(q.lte ?? {})) if (r[k] === null || r[k] === undefined || (r[k] as never) > (v as never)) return false;
  if (q.search && q.search.term.trim()) {
    const term = q.search.term.trim().toLowerCase();
    if (!q.search.columns.some((c) => String(r[c] ?? '').toLowerCase().includes(term))) return false;
  }
  return true;
}

const clone = <T>(v: T): T => structuredClone(v);

export const memoryStore: Store = {
  kind: 'memory',
  async list(table, q = {}) {
    let rows = db()[table].filter((r) => matches(r, q as never));
    if (q.order) {
      const { column, ascending = true } = q.order;
      rows = [...rows].sort((a, b) => {
        const av = norm((a as unknown as Record<string, unknown>)[column]) as never, bv = norm((b as unknown as Record<string, unknown>)[column]) as never;
        if (av === bv) return 0;
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        return (av < bv ? -1 : 1) * (ascending ? 1 : -1);
      });
    }
    const count = rows.length;
    const start = q.offset ?? 0;
    const end = q.limit !== undefined ? start + q.limit : undefined;
    return { rows: clone(rows.slice(start, end)) as never, count };
  },
  async get(table, id) {
    const row = db()[table].find((r) => (r as { id: string }).id === id);
    return row ? (clone(row) as never) : null;
  },
  async findOne(table, eq) {
    const row = db()[table].find((r) => matches(r, { eq } as never));
    return row ? (clone(row) as never) : null;
  },
  async insert(table, row) {
    const now = new Date().toISOString();
    const full = { id: crypto.randomUUID(), created_at: now, ...row } as Record<string, unknown>;
    if ('updated_at' in full || ['orders', 'products', 'payment_transactions', 'tickets', 'settings', 'progress', 'conversations', 'site_issues'].includes(table)) full.updated_at = full.updated_at ?? now;
    assertUnique(table, full);
    (db()[table] as unknown[]).push(full);
    return clone(full) as never;
  },
  async update(table, where, patch) {
    const out: unknown[] = [];
    for (const row of db()[table] as unknown as Record<string, unknown>[]) {
      if (!matches(row, where as never)) continue;
      Object.assign(row, patch);
      if ('updated_at' in row) row.updated_at = new Date().toISOString();
      out.push(clone(row));
    }
    return out as never;
  },
  async remove(table, eq) {
    const list = db()[table] as unknown[];
    const keep = list.filter((r) => !matches(r, { eq } as never));
    const n = list.length - keep.length;
    (db() as Record<string, unknown[]>)[table] = keep;
    return n;
  },
};

const UNIQUE: Partial<Record<TableName, string[][]>> = {
  users: [['email']], products: [['slug']], categories: [['slug']], coupons: [['code']], affiliates: [['code']],
  access_codes: [['code']], entitlements: [['user_id', 'product_id']], progress: [['user_id', 'product_id']],
  newsletter: [['email']], orders: [['number']], payment_transactions: [['public_id']], webhook_events: [['provider', 'event_id']],
  site_issues: [['fingerprint']], social_pages: [['user_id', 'network']], ip_blocks: [['ip']], certificates: [['code'], ['user_id', 'product_id']],
};
function assertUnique(table: TableName, row: Record<string, unknown>) {
  for (const cols of UNIQUE[table] ?? []) {
    const clash = (db()[table] as unknown as Record<string, unknown>[]).some((r) => cols.every((c) => norm(r[c]) === norm(row[c])));
    if (clash) {
      const e = new Error(`duplicate key value violates unique constraint (${table}.${cols.join(',')})`) as Error & { code: string };
      e.code = '23505';
      throw e;
    }
  }
}

/** Réinitialise la base mémoire (tests). */
export function resetMemoryStore() { g.__opalisMemoryDb = buildSeed() as DB; }
