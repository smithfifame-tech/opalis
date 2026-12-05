-- ════════════════════════════════════════════════════════════════════
-- OPALIS — schéma PostgreSQL (Supabase)
-- À exécuter dans Supabase > SQL Editor, ou via `npm run db:migrate`.
-- Sécurité : RLS activée sur TOUTES les tables, sans politique publique.
-- Seul le serveur Next.js (clé service_role) lit et écrit les données.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  phone text,
  password_hash text not null,
  role text not null default 'customer' check (role in ('customer','admin','superadmin')),
  status text not null default 'active' check (status in ('active','blocked')),
  newsletter boolean not null default false,
  avatar_seed int not null default 0,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  kind text not null check (kind in ('ebook','course','document','service')),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  type text not null check (type in ('ebook','course','document','service')),
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  category_id uuid references categories(id) on delete set null,
  price integer not null check (price >= 0),
  compare_at_price integer,
  currency text not null default 'XOF',
  cover_variant int not null default 0,
  badge text,
  featured boolean not null default false,
  bestseller boolean not null default false,
  status text not null default 'draft' check (status in ('published','draft')),
  format text, pages int, duration text, level text, language text not null default 'Français',
  features jsonb not null default '[]', includes jsonb not null default '[]',
  curriculum jsonb not null default '[]', faq jsonb not null default '[]',
  file_path text, file_name text, video_chapters jsonb not null default '[]',
  delivery_days int,
  rating numeric(2,1) not null default 5.0,
  reviews_count int not null default 0,
  sales_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_type_idx on products(type, status);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  author text not null, rating int not null check (rating between 1 and 5),
  title text not null default '', body text not null default '',
  verified boolean not null default false,
  status text not null default 'pending' check (status in ('published','pending','hidden')),
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  user_id uuid references users(id) on delete set null,
  email text not null, name text not null, phone text not null default '',
  status text not null default 'pending_payment' check (status in ('pending_payment','paid','failed','refunded','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  subtotal integer not null, discount integer not null default 0, total integer not null,
  currency text not null default 'XOF',
  coupon_code text, affiliate_code text,
  access_token text not null,
  is_test boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_email_idx on orders(email);
create index if not exists orders_created_idx on orders(created_at desc);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id) on delete restrict,
  title text not null, type text not null,
  unit_price integer not null, quantity int not null default 1
);

create table if not exists payment_transactions (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  order_id uuid not null references orders(id) on delete cascade,
  provider text not null check (provider in ('saspay','test')),
  provider_tx_id text, checkout_url text,
  status text not null default 'created' check (status in ('created','pending','succeeded','failed','cancelled')),
  amount integer not null, currency text not null,
  failure_reason text, raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists access_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  order_id uuid references orders(id) on delete set null,
  product_id uuid not null references products(id) on delete cascade,
  email text not null,
  user_id uuid references users(id) on delete set null,
  status text not null default 'active' check (status in ('active','redeemed','revoked')),
  redeemed_at timestamptz, note text,
  created_at timestamptz not null default now()
);

create table if not exists entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  order_id uuid references orders(id) on delete set null,
  source text not null check (source in ('purchase','code','admin')),
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  position numeric not null default 0, percent int not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type text not null check (type in ('percent','fixed')),
  value integer not null, min_total integer not null default 0,
  max_uses int, uses int not null default 0,
  expires_at timestamptz, active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null, percent int not null check (percent between 1 and 90),
  product_ids jsonb not null default '[]',
  starts_at timestamptz, ends_at timestamptz, active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists affiliates (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null, code text not null unique,
  commission_percent int not null default 10,
  clicks int not null default 0, conversions int not null default 0, earnings integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists service_requests (
  id uuid primary key default gen_random_uuid(),
  service_id uuid references products(id) on delete set null,
  name text not null, email text not null, phone text, message text not null, budget text,
  status text not null default 'new' check (status in ('new','in_progress','done','archived')),
  created_at timestamptz not null default now()
);

create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  email text not null, subject text not null,
  status text not null default 'open' check (status in ('open','answered','closed')),
  priority text not null default 'normal' check (priority in ('low','normal','high')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references tickets(id) on delete cascade,
  author text not null check (author in ('customer','admin')),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null, body text not null, link text, read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists email_logs (
  id uuid primary key default gen_random_uuid(),
  to_email text not null, subject text not null, template text not null,
  status text not null check (status in ('sent','simulated','failed')), error text,
  created_at timestamptz not null default now()
);

create table if not exists newsletter (
  id uuid primary key default gen_random_uuid(),
  email text not null unique, consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null, subject text not null, message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null, role text not null default '', body text not null,
  rating int not null default 5, photo text, featured boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null, answer text not null,
  scope text not null default 'general' check (scope in ('general','services','contact','payment')),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists settings (
  id uuid primary key,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null, event_id text not null, payload jsonb, processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- updated_at automatique
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['products','orders','payment_transactions','tickets'] loop
    execute format('drop trigger if exists trg_%1$s_updated on %1$s; create trigger trg_%1$s_updated before update on %1$s for each row execute function set_updated_at();', t);
  end loop;
end $$;

-- RLS : tout fermé côté client (anon / authenticated). Le serveur utilise service_role.
do $$ declare t text; begin
  foreach t in array array['users','categories','products','reviews','orders','order_items','payment_transactions','access_codes',
    'entitlements','progress','coupons','promotions','affiliates','service_requests','tickets','ticket_messages','notifications',
    'email_logs','newsletter','contact_messages','testimonials','faqs','settings','webhook_events'] loop
    execute format('alter table %I enable row level security;', t);
  end loop;
end $$;

-- Storage : bucket PRIVÉ pour les contenus vendus (aucune politique publique)
insert into storage.buckets (id, name, public, file_size_limit)
values ('private-content', 'private-content', false, 2147483648)
on conflict (id) do update set public = false;
