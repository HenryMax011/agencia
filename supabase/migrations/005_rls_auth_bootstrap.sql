-- AgencyOS — RLS por organização + bootstrap de agência no signup

create or replace function public.user_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id
  from public.profiles
  where id = auth.uid()
  limit 1
$$;

revoke all on function public.user_org_id() from public;
grant execute on function public.user_org_id() to authenticated;

create or replace function public.slugify_org(raw text)
returns text
language sql
immutable
as $$
  select trim(both '-' from regexp_replace(lower(coalesce(raw, 'agencia')), '[^a-z0-9]+', '-', 'g'))
$$;

-- Cria organização + profile para o usuário autenticado (uma vez).
create or replace function public.bootstrap_agency(org_name text default 'Minha Agência')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  existing uuid;
  org_id uuid;
  base_slug text;
  final_slug text;
  attempt int := 0;
  user_email text;
  user_name text;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select organization_id into existing
  from public.profiles
  where id = uid;

  if existing is not null then
    return existing;
  end if;

  select
    coalesce(nullif(u.email, ''), uid::text),
    coalesce(nullif(u.raw_user_meta_data->>'full_name', ''), split_part(coalesce(u.email, 'owner'), '@', 1))
  into user_email, user_name
  from auth.users u
  where u.id = uid;

  base_slug := public.slugify_org(org_name);
  if base_slug = '' then
    base_slug := 'agencia';
  end if;
  final_slug := base_slug;

  loop
    begin
      insert into public.organizations (name, slug)
      values (coalesce(nullif(trim(org_name), ''), 'Minha Agência'), final_slug)
      returning id into org_id;
      exit;
    exception
      when unique_violation then
        attempt := attempt + 1;
        final_slug := base_slug || '-' || attempt::text;
        if attempt > 50 then
          raise;
        end if;
    end;
  end loop;

  insert into public.profiles (id, organization_id, full_name, email, role)
  values (uid, org_id, user_name, user_email, 'owner');

  return org_id;
end;
$$;

revoke all on function public.bootstrap_agency(text) from public;
grant execute on function public.bootstrap_agency(text) to authenticated;

-- Limpa policies antigas (idempotente)
do $$
declare
  r record;
begin
  for r in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- organizations
create policy org_select on public.organizations
  for select to authenticated
  using (id = public.user_org_id());

create policy org_update on public.organizations
  for update to authenticated
  using (id = public.user_org_id())
  with check (id = public.user_org_id());

-- profiles
create policy profiles_select on public.profiles
  for select to authenticated
  using (organization_id = public.user_org_id());

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- leads
create policy leads_all on public.leads
  for all to authenticated
  using (organization_id = public.user_org_id())
  with check (organization_id = public.user_org_id());

-- lead_contacts
create policy lead_contacts_all on public.lead_contacts
  for all to authenticated
  using (
    exists (
      select 1 from public.leads l
      where l.id = lead_id and l.organization_id = public.user_org_id()
    )
  )
  with check (
    exists (
      select 1 from public.leads l
      where l.id = lead_id and l.organization_id = public.user_org_id()
    )
  );

-- sales_deals
create policy deals_all on public.sales_deals
  for all to authenticated
  using (organization_id = public.user_org_id())
  with check (organization_id = public.user_org_id());

-- clients
create policy clients_all on public.clients
  for all to authenticated
  using (organization_id = public.user_org_id())
  with check (organization_id = public.user_org_id());

-- briefings
create policy briefings_all on public.briefings
  for all to authenticated
  using (organization_id = public.user_org_id())
  with check (organization_id = public.user_org_id());

-- briefing_answers
create policy briefing_answers_all on public.briefing_answers
  for all to authenticated
  using (
    exists (
      select 1 from public.briefings b
      where b.id = briefing_id and b.organization_id = public.user_org_id()
    )
  )
  with check (
    exists (
      select 1 from public.briefings b
      where b.id = briefing_id and b.organization_id = public.user_org_id()
    )
  );

-- projects
create policy projects_all on public.projects
  for all to authenticated
  using (organization_id = public.user_org_id())
  with check (organization_id = public.user_org_id());
