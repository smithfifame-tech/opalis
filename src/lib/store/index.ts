import type { Store } from './types';
import { memoryStore } from './memory';
import { supabaseStore } from './supabase';
import { postgresStore } from './postgres';

/** Supabase Storage (bucket privé) disponible : nécessite l'URL et la clé service_role. */
export const isSupabaseConfigured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const isPostgresConfigured = () => Boolean(process.env.DATABASE_URL);

/** Point d'accès unique aux données :
 *  1. DATABASE_URL → PostgreSQL Supabase via le pooler (rôle dédié, schéma isolé) ;
 *  2. sinon clé service_role → API REST Supabase ;
 *  3. sinon base mémoire de démonstration. */
export function store(): Store {
  if (isPostgresConfigured()) return postgresStore;
  if (isSupabaseConfigured()) return supabaseStore;
  return memoryStore;
}

export const isDemoMode = () => !isPostgresConfigured() && !isSupabaseConfigured();
export type { Store, Query } from './types';
