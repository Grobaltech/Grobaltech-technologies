-- Harden the multi-school platform authorization surface.
-- Internal SECURITY DEFINER helpers live in a non-exposed schema.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.my_school_ids()
returns setof uuid
language sql stable security definer
set search_path = ''
as $$
  select sm.school_id
  from public.school_members sm
  where sm.user_id = (select auth.uid()) and sm.active = true
$$;

create or replace function private.has_school_role(sid uuid, roles public.member_role[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.school_members sm
    where sm.user_id = (select auth.uid())
      and sm.school_id = sid
      and sm.active = true
      and sm.role = any(roles)
  )
$$;

create or replace function private.is_platform_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins pa
    where pa.user_id = (select auth.uid()) and pa.active = true
  )
$$;

revoke all on function private.my_school_ids() from public, anon;
revoke all on function private.has_school_role(uuid, public.member_role[]) from public, anon;
revoke all on function private.is_platform_admin() from public, anon;
grant execute on function private.my_school_ids() to authenticated;
grant execute on function private.has_school_role(uuid, public.member_role[]) to authenticated;
grant execute on function private.is_platform_admin() to authenticated;

-- Move the school profile update policy off the old public helper before dropping it.
drop policy if exists "school owners update school profile" on public.schools;
create policy "school owners update school profile" on public.schools
  for update to authenticated
  using (private.has_school_role(id, array['owner','admin']::public.member_role[]))
  with check (private.has_school_role(id, array['owner','admin']::public.member_role[]));

-- Consolidate read policies and keep write policies separate so SELECT does not overlap.
drop policy if exists "applicants read own applications" on public.school_applications;
drop policy if exists "platform admins read applications" on public.school_applications;
create policy "applicants and platform admins read applications"
  on public.school_applications for select to authenticated
  using (applicant_user_id = (select auth.uid()) or private.is_platform_admin());

drop policy if exists "school members read their school" on public.schools;
drop policy if exists "platform admins read all schools" on public.schools;
create policy "school members and platform admins read schools"
  on public.schools for select to authenticated
  using (id in (select private.my_school_ids()) or private.is_platform_admin());

drop policy if exists "school members read their domains" on public.school_domains;
drop policy if exists "platform admins manage domains" on public.school_domains;
create policy "school members and platform admins read domains"
  on public.school_domains for select to authenticated
  using (school_id in (select private.my_school_ids()) or private.is_platform_admin());
create policy "platform admins insert domains"
  on public.school_domains for insert to authenticated
  with check (private.is_platform_admin());
create policy "platform admins update domains"
  on public.school_domains for update to authenticated
  using (private.is_platform_admin()) with check (private.is_platform_admin());
create policy "platform admins delete domains"
  on public.school_domains for delete to authenticated
  using (private.is_platform_admin());

drop policy if exists "school members read colleagues" on public.school_members;
drop policy if exists "platform admins read all school members" on public.school_members;
create policy "school members and platform admins read memberships"
  on public.school_members for select to authenticated
  using (school_id in (select private.my_school_ids()) or private.is_platform_admin());

do $$
declare t text;
begin
  foreach t in array array['school_levels','academic_years','terms','classes','streams'] loop
    execute format('drop policy if exists "school members read" on public.%I', t);
    execute format('drop policy if exists "school admins manage" on public.%I', t);
    execute format('create policy "school members read" on public.%I for select to authenticated using (school_id in (select private.my_school_ids()))', t);
    execute format('create policy "school admins insert" on public.%I for insert to authenticated with check (private.has_school_role(school_id, array[''owner'',''admin'']::public.member_role[]))', t);
    execute format('create policy "school admins update" on public.%I for update to authenticated using (private.has_school_role(school_id, array[''owner'',''admin'']::public.member_role[])) with check (private.has_school_role(school_id, array[''owner'',''admin'']::public.member_role[]))', t);
    execute format('create policy "school admins delete" on public.%I for delete to authenticated using (private.has_school_role(school_id, array[''owner'',''admin'']::public.member_role[]))', t);
  end loop;

  foreach t in array array['persons','students','guardians','student_guardians','enrollments','completions'] loop
    execute format('drop policy if exists "school members read" on public.%I', t);
    execute format('drop policy if exists "school staff manage" on public.%I', t);
    execute format('create policy "school members read" on public.%I for select to authenticated using (school_id in (select private.my_school_ids()))', t);
    execute format('create policy "school staff insert" on public.%I for insert to authenticated with check (private.has_school_role(school_id, array[''owner'',''admin'',''registrar'']::public.member_role[]))', t);
    execute format('create policy "school staff update" on public.%I for update to authenticated using (private.has_school_role(school_id, array[''owner'',''admin'',''registrar'']::public.member_role[])) with check (private.has_school_role(school_id, array[''owner'',''admin'',''registrar'']::public.member_role[]))', t);
    execute format('create policy "school staff delete" on public.%I for delete to authenticated using (private.has_school_role(school_id, array[''owner'',''admin'',''registrar'']::public.member_role[]))', t);
  end loop;
end $$;

-- Internal privileged implementations are hidden from the public Data API.
drop function if exists public.approve_school_application(uuid);
drop function if exists public.reject_school_application(uuid, text);

create or replace function private.approve_school_application(p_application_id uuid)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  app public.school_applications%rowtype;
  new_school_id uuid;
begin
  if not private.is_platform_admin() then
    raise exception 'Only Grobaltech platform administrators can approve school applications';
  end if;

  select * into app
  from public.school_applications
  where id = p_application_id
  for update;

  if not found then raise exception 'Application not found'; end if;
  if app.status <> 'pending' then raise exception 'Only pending applications can be approved'; end if;

  insert into public.schools (
    name, slug, country, district, address, contact_phone, contact_email, status
  ) values (
    app.school_name, app.school_slug, app.country, app.district, app.address,
    app.contact_phone, app.contact_email, 'pending_setup'
  ) returning id into new_school_id;

  insert into public.school_members (school_id, user_id, role, active)
  values (new_school_id, app.applicant_user_id, 'owner', true);

  if app.domain_type = 'subdomain' then
    insert into public.school_domains (school_id, domain_type, subdomain_label, status)
    values (new_school_id, 'subdomain', app.desired_subdomain, 'pending_configuration');
  else
    insert into public.school_domains (school_id, domain_type, hostname, status)
    values (new_school_id, 'custom', lower(app.custom_domain), 'awaiting_dns');
  end if;

  update public.school_applications
  set status = 'approved',
      reviewed_by = (select auth.uid()),
      reviewed_at = now(),
      school_id = new_school_id
  where id = p_application_id;

  return new_school_id;
end;
$$;

create or replace function private.reject_school_application(p_application_id uuid, p_reason text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.is_platform_admin() then
    raise exception 'Only Grobaltech platform administrators can reject school applications';
  end if;
  update public.school_applications
  set status = 'rejected',
      review_notes = nullif(trim(p_reason), ''),
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = p_application_id and status = 'pending';
  if not found then raise exception 'Pending application not found'; end if;
end;
$$;

revoke all on function private.approve_school_application(uuid) from public, anon;
revoke all on function private.reject_school_application(uuid, text) from public, anon;
grant execute on function private.approve_school_application(uuid) to authenticated;
grant execute on function private.reject_school_application(uuid, text) to authenticated;

-- Public RPCs are invoker wrappers; the internal functions perform their own admin check.
create or replace function public.approve_school_application(p_application_id uuid)
returns uuid
language sql security invoker
set search_path = ''
as $$
  select private.approve_school_application(p_application_id)
$$;

create or replace function public.reject_school_application(p_application_id uuid, p_reason text)
returns void
language sql security invoker
set search_path = ''
as $$
  select private.reject_school_application(p_application_id, p_reason)
$$;

revoke all on function public.approve_school_application(uuid) from public, anon;
revoke all on function public.reject_school_application(uuid, text) from public, anon;
grant execute on function public.approve_school_application(uuid) to authenticated;
grant execute on function public.reject_school_application(uuid, text) to authenticated;

-- Remove the old public helper endpoints after every policy has moved to private helpers.
drop function if exists public.my_school_ids();
drop function if exists public.has_school_role(uuid, public.member_role[]);
drop function if exists public.is_platform_admin();
