-- 012 : pages de réseaux sociaux des utilisateurs (lien public uniquement) et boost de ces pages sur OPALIS.
-- Uniquement des ajouts ; les pages Facebook déjà liées par les vendeurs sont reprises.
create table if not exists social_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  seller_id uuid references sellers(id) on delete set null,
  network text not null check (network in ('facebook','instagram','tiktok','youtube','google','linkedin','x','snapchat','pinterest')),
  url text not null check (url ~ '^https://' and length(url) <= 300),
  handle text not null default '',
  display_name text,
  boosted_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, network)
);
create index if not exists social_pages_boosted_idx on social_pages (boosted_until desc) where boosted_until is not null;
alter table social_pages enable row level security;

alter table boosts add column if not exists social_page_id uuid references social_pages(id) on delete set null;
alter table boosts add column if not exists user_id uuid references users(id) on delete set null;
alter table boosts drop constraint if exists boosts_target_chk;
alter table boosts add constraint boosts_target_chk check (
  target in ('product','facebook','social')
  and (target <> 'product' or product_id is not null)
  and (target <> 'social' or social_page_id is not null)
);

-- Reprise des pages Facebook déjà liées (avec leur boost en cours)
insert into social_pages (user_id, seller_id, network, url, handle, display_name, boosted_until)
select s.user_id, s.id, 'facebook', s.facebook_page_url, coalesce(nullif(regexp_replace(s.facebook_page_url, '^.*/', ''), ''), 'Page Facebook'),
       s.facebook_page_name, s.facebook_boosted_until
from sellers s
where s.facebook_page_url is not null and s.facebook_page_url ~ '^https://' and s.user_id is not null
on conflict (user_id, network) do nothing;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'opalis_app') then
    if not exists (select 1 from pg_policies where tablename = 'social_pages' and policyname = 'opalis_app_all') then
      create policy opalis_app_all on social_pages for all to opalis_app using (true) with check (true);
    end if;
    grant select, insert, update, delete on social_pages to opalis_app;
  end if;
end $$;
