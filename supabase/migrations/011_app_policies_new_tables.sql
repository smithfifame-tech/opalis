-- 011 : le rôle applicatif (opalis_app) est soumis à la RLS ; on lui ouvre les tables ajoutées en 009 et 010,
-- comme pour toutes les autres tables (aucun accès public n'est créé).
do $$
declare t text;
begin
  if exists (select 1 from pg_roles where rolname = 'opalis_app') then
    foreach t in array array['conversations','conversation_messages','site_issues','monitor_runs','seller_subscriptions'] loop
      if not exists (select 1 from pg_policies where tablename = t and policyname = 'opalis_app_all') then
        execute format('create policy opalis_app_all on %I for all to opalis_app using (true) with check (true)', t);
      end if;
    end loop;
  end if;
end $$;
