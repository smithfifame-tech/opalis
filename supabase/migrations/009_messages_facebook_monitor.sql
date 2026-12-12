-- 009 : page Facebook des vendeurs (+ boost), messagerie clients ↔ vendeurs, assistant IA de surveillance.
-- Uniquement des ajouts : aucune donnée existante n'est modifiée.

-- ── Page Facebook du vendeur (adresse publique seulement : aucun identifiant n'est stocké) ──
alter table sellers add column if not exists facebook_page_url text;
alter table sellers add column if not exists facebook_page_name text;
alter table sellers add column if not exists facebook_boosted_until timestamptz;
create index if not exists sellers_fb_boost_idx on sellers(facebook_boosted_until) where facebook_boosted_until is not null;

-- Un boost peut désormais viser un produit OU la page Facebook du vendeur
alter table boosts add column if not exists target text not null default 'product';
alter table boosts alter column product_id drop not null;
do $$ begin
  alter table boosts add constraint boosts_target_chk check (target in ('product','facebook') and (target = 'facebook' or product_id is not null));
exception when duplicate_object then null; end $$;

-- ── Messagerie ──
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers(id) on delete cascade,
  customer_id uuid not null references users(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  subject text not null default '',
  last_message text not null default '',
  last_sender text not null default 'customer' check (last_sender in ('customer','seller')),
  last_message_at timestamptz not null default now(),
  customer_unread integer not null default 0,
  seller_unread integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists conversations_seller_idx on conversations(seller_id, last_message_at desc);
create index if not exists conversations_customer_idx on conversations(customer_id, last_message_at desc);

create table if not exists conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender text not null check (sender in ('customer','seller')),
  sender_user_id uuid not null references users(id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists conversation_messages_conv_idx on conversation_messages(conversation_id, created_at);

-- ── Assistant IA de surveillance ──
create table if not exists site_issues (
  id uuid primary key default gen_random_uuid(),
  fingerprint text not null unique,
  kind text not null,
  severity text not null default 'medium' check (severity in ('critical','high','medium','low','info')),
  source text not null default 'scan' check (source in ('client','server','scan','ai')),
  title text not null,
  message text not null default '',
  path text,
  detail jsonb,
  occurrences integer not null default 1,
  status text not null default 'open' check (status in ('open','auto_fixed','fixed','ignored')),
  resolution text,
  ai_diagnosis text,
  ai_fix text,
  notified boolean not null default false,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists site_issues_status_idx on site_issues(status, last_seen desc);

create table if not exists monitor_runs (
  id uuid primary key default gen_random_uuid(),
  trigger text not null default 'admin',
  pages_checked integer not null default 0,
  issues_found integer not null default 0,
  auto_fixed integer not null default 0,
  health_score integer not null default 100,
  summary text not null default '',
  ai_used boolean not null default false,
  duration_ms integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists monitor_runs_created_idx on monitor_runs(created_at desc);

-- Même politique que le reste du schéma : RLS activée, aucun accès public (le serveur passe par le rôle applicatif)
alter table conversations enable row level security;
alter table conversation_messages enable row level security;
alter table site_issues enable row level security;
alter table monitor_runs enable row level security;
