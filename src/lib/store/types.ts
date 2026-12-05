import type { TableName, Tables } from '../types';

/** Filtres communs aux deux adaptateurs (mémoire / Supabase). */
export interface Query<T> {
  eq?: Partial<Record<keyof T & string, unknown>>;
  neq?: Partial<Record<keyof T & string, unknown>>;
  in?: Partial<Record<keyof T & string, unknown[]>>;
  /** Recherche insensible à la casse : correspondance sur au moins une colonne */
  search?: { columns: (keyof T & string)[]; term: string };
  gte?: Partial<Record<keyof T & string, string | number>>;
  lte?: Partial<Record<keyof T & string, string | number>>;
  order?: { column: keyof T & string; ascending?: boolean };
  limit?: number;
  offset?: number;
}

export interface Store {
  readonly kind: 'memory' | 'supabase';
  list<K extends TableName>(table: K, q?: Query<Tables[K]>): Promise<{ rows: Tables[K][]; count: number }>;
  get<K extends TableName>(table: K, id: string): Promise<Tables[K] | null>;
  findOne<K extends TableName>(table: K, eq: Query<Tables[K]>['eq']): Promise<Tables[K] | null>;
  insert<K extends TableName>(table: K, row: Partial<Tables[K]>): Promise<Tables[K]>;
  /** Met à jour les lignes correspondant à `where` (eq + neq). Renvoie les lignes modifiées : idéal pour les transitions idempotentes. */
  update<K extends TableName>(table: K, where: Pick<Query<Tables[K]>, 'eq' | 'neq' | 'in'>, patch: Partial<Tables[K]>): Promise<Tables[K][]>;
  remove<K extends TableName>(table: K, eq: Query<Tables[K]>['eq']): Promise<number>;
}
