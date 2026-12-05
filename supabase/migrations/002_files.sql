-- Fichiers protégés conservés en base quand le bucket Storage n'est pas configuré (≤ 4 Mo par fichier).
create table if not exists files (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete cascade,
  name text not null, mime text not null, size integer not null, data bytea not null,
  created_at timestamptz not null default now()
);
alter table files enable row level security;
