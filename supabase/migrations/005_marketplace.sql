-- Place de marché : vendeurs certifiés, commission plateforme, portefeuille et retraits Mobile Money
create table if not exists sellers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  shop_name text not null,
  slug text not null unique,
  bio text not null default '',
  specialty text not null default '',
  logo text,
  legal_name text not null,
  phone text not null,
  network text not null default 'mtn_bj',
  country text not null default 'BJ',
  id_document text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  review_note text,
  commission_percent numeric(5,2),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sellers_status_idx on sellers(status);

alter table products add column if not exists seller_id uuid references sellers(id) on delete set null;
create index if not exists products_seller_idx on products(seller_id);

alter table order_items add column if not exists seller_id uuid references sellers(id) on delete set null;
alter table order_items add column if not exists commission numeric(12,2) not null default 0;
alter table order_items add column if not exists seller_amount numeric(12,2) not null default 0;

-- Grand livre du vendeur : crédits (ventes) et débits (retraits, remboursements). Solde = somme des montants.
create table if not exists seller_ledger (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers(id) on delete cascade,
  kind text not null check (kind in ('sale','refund','withdrawal','withdrawal_reversal','adjustment')),
  amount numeric(12,2) not null,
  order_id uuid references orders(id) on delete set null,
  order_item_id uuid references order_items(id) on delete set null,
  withdrawal_id uuid,
  available_at timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists seller_ledger_seller_idx on seller_ledger(seller_id, created_at desc);
-- Une vente ou un remboursement n'est enregistré qu'une seule fois par ligne de commande
create unique index if not exists seller_ledger_item_kind_uniq on seller_ledger(order_item_id, kind) where order_item_id is not null;

create table if not exists withdrawals (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  phone text not null,
  network text not null,
  status text not null default 'requested' check (status in ('requested','processing','paid','rejected','failed')),
  provider_payout_id text,
  idempotency_key text not null unique,
  reference text,
  note text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists withdrawals_seller_idx on withdrawals(seller_id, created_at desc);
create index if not exists withdrawals_status_idx on withdrawals(status);

alter table sellers enable row level security;
alter table seller_ledger enable row level security;
alter table withdrawals enable row level security;
-- Une seule demande de retrait en cours par vendeur (évite les doubles demandes simultanées)
create unique index if not exists withdrawals_one_open_uniq on withdrawals(seller_id) where status in ('requested','processing');
