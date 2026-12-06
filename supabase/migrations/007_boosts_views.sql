-- 007 : Boost (mise en avant payante) et compteur de vues — uniquement des ajouts
alter table products add column if not exists views integer not null default 0;
alter table products add column if not exists boosted_until timestamptz;
create index if not exists products_boosted_idx on products(boosted_until) where boosted_until is not null;
alter table orders add column if not exists kind text not null default 'products';
alter table orders add column if not exists boost_id uuid;

create table if not exists boosts (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  seller_id uuid references sellers(id) on delete set null,
  days integer not null check (days > 0 and days <= 90),
  price numeric(12,2) not null check (price >= 0),
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  paid_with text check (paid_with in ('wallet','mobile_money','admin')),
  order_id uuid references orders(id) on delete set null,
  starts_at timestamptz,
  ends_at timestamptz,
  views_at_start integer not null default 0,
  sales_at_start integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists boosts_product_idx on boosts(product_id, created_at desc);

-- Incrément atomique du compteur de vues
create or replace function increment_product_views(pid uuid) returns integer language sql as $$
  update products set views = views + 1 where id = pid and status = 'published' returning views;
$$;
