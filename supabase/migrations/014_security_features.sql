-- Sécurité renforcée + nouvelles fonctionnalités (2FA, ventes flash vendeurs, certificats)
set search_path to opalis, public;

-- Journal des événements de sécurité (connexions, échecs, blocages, alertes)
create table if not exists security_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  ip text,
  email text,
  user_id uuid,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists security_events_kind_created on security_events (kind, created_at desc);
create index if not exists security_events_ip_created on security_events (ip, created_at desc);
create index if not exists security_events_email_created on security_events (email, created_at desc);

-- Adresses IP bloquées (temporairement ou définitivement)
create table if not exists ip_blocks (
  id uuid primary key default gen_random_uuid(),
  ip text not null unique,
  reason text not null,
  until timestamptz,
  created_by text not null default 'auto',
  created_at timestamptz not null default now()
);

-- Comptes : révocation des sessions, verrouillage temporaire, double authentification
alter table users add column if not exists session_version integer not null default 0;
alter table users add column if not exists locked_until timestamptz;
alter table users add column if not exists totp_secret text;
alter table users add column if not exists totp_enabled boolean not null default false;
alter table users add column if not exists recovery_codes jsonb;

-- Retraits retenus par la sécurité (jamais payés tant qu'ils sont retenus)
alter table withdrawals add column if not exists held_reason text;

-- Ventes flash créées par les vendeurs
alter table promotions add column if not exists seller_id uuid references sellers(id) on delete cascade;
create index if not exists promotions_seller on promotions (seller_id);

-- Certificats de réussite des formations
create table if not exists certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  holder_name text not null,
  course_title text not null,
  seller_name text,
  issued_at timestamptz not null default now(),
  unique (user_id, product_id)
);

alter table security_events enable row level security;
alter table ip_blocks enable row level security;
alter table certificates enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'opalis' and tablename = 'security_events' and policyname = 'opalis_app_all') then
    create policy opalis_app_all on security_events for all to opalis_app using (true) with check (true); end if;
  if not exists (select 1 from pg_policies where schemaname = 'opalis' and tablename = 'ip_blocks' and policyname = 'opalis_app_all') then
    create policy opalis_app_all on ip_blocks for all to opalis_app using (true) with check (true); end if;
  if not exists (select 1 from pg_policies where schemaname = 'opalis' and tablename = 'certificates' and policyname = 'opalis_app_all') then
    create policy opalis_app_all on certificates for all to opalis_app using (true) with check (true); end if;
end $$;
grant select, insert, update, delete on security_events, ip_blocks, certificates to opalis_app;
