-- 013 : ambassadeurs (commissions sur les ventes apportées), portefeuille utilisateur, retraits pour tous,
-- numéro WhatsApp des vendeurs, protection des fichiers (filigrane + compteur de téléchargements). Uniquement des ajouts.

-- Ambassadeurs : un compte utilisateur = au plus un code
alter table affiliates add column if not exists user_id uuid references users(id) on delete cascade;
create unique index if not exists affiliates_user_uniq on affiliates (user_id) where user_id is not null;

-- Réglages vendeur : part reversée aux ambassadeurs (null = taux par défaut du site) et WhatsApp public
alter table sellers add column if not exists ambassador_percent int check (ambassador_percent between 0 and 50);
alter table sellers add column if not exists whatsapp text;

-- Portefeuille utilisateur (commissions d'ambassadeur ; plus tard dépôts) — même principe que seller_ledger
create table if not exists user_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('commission','commission_reversal','withdrawal','withdrawal_reversal','adjustment')),
  amount numeric not null,
  order_id uuid references orders(id) on delete set null,
  order_item_id uuid references order_items(id) on delete set null,
  withdrawal_id uuid,
  available_at timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists user_ledger_user_idx on user_ledger (user_id, created_at desc);
-- Une commission (et une annulation) au plus par ligne de commande : rejouer un paiement ne crédite jamais deux fois
create unique index if not exists user_ledger_item_kind_uniq on user_ledger (order_item_id, kind) where order_item_id is not null;
alter table user_ledger enable row level security;

-- Retraits : vendeurs (seller_id) ou utilisateurs (user_id)
alter table withdrawals alter column seller_id drop not null;
alter table withdrawals add column if not exists user_id uuid references users(id) on delete set null;
alter table withdrawals add column if not exists country text not null default 'BJ';
do $$ begin
  alter table withdrawals add constraint withdrawals_owner_chk check (seller_id is not null or user_id is not null);
exception when duplicate_object then null; end $$;
create unique index if not exists withdrawals_user_open_uniq on withdrawals (user_id) where seller_id is null and status in ('requested','processing');

-- Protection des fichiers achetés
alter table entitlements add column if not exists downloads int not null default 0;
alter table entitlements add column if not exists watermarked_path text;

do $$
declare t text;
begin
  if exists (select 1 from pg_roles where rolname = 'opalis_app') then
    foreach t in array array['user_ledger'] loop
      if not exists (select 1 from pg_policies where tablename = t and policyname = 'opalis_app_all') then
        execute format('create policy opalis_app_all on %I for all to opalis_app using (true) with check (true)', t);
      end if;
      execute format('grant select, insert, update, delete on %I to opalis_app', t);
    end loop;
  end if;
end $$;
