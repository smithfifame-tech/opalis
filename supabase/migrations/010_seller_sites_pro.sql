-- 010 : mini-site gratuit des vendeurs (apparence, contenus) et offre Pro (assistant IA). Uniquement des ajouts.
alter table sellers add column if not exists site jsonb;
alter table sellers add column if not exists plan text not null default 'free';
alter table sellers add column if not exists pro_until timestamptz;
do $$ begin
  alter table sellers add constraint sellers_plan_chk check (plan in ('free','pro'));
exception when duplicate_object then null; end $$;

create table if not exists seller_subscriptions (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers(id) on delete cascade,
  plan text not null default 'pro' check (plan in ('pro')),
  months integer not null default 1 check (months between 1 and 12),
  price numeric(12,2) not null default 0 check (price >= 0),
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  paid_with text check (paid_with in ('wallet','mobile_money','admin')),
  order_id uuid references orders(id) on delete set null,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists seller_subscriptions_seller_idx on seller_subscriptions(seller_id, created_at desc);
alter table orders add column if not exists subscription_id uuid;
alter table seller_subscriptions enable row level security;
