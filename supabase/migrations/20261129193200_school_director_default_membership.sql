
-- New school approvals assign the requested School Director title.
create or replace function private.approve_school_application(p_application_id uuid)
returns uuid
language plpgsql
security definer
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
  values (new_school_id, app.applicant_user_id, 'school_director', true);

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

-- Preserve director-level administration in school profile, structure and academic records.
drop policy if exists "school owners update school profile" on public.schools;
create policy "school directors update school profile" on public.schools
  for update to authenticated
  using (private.has_school_role(id, array['owner','admin','school_director']::public.member_role[]))
  with check (private.has_school_role(id, array['owner','admin','school_director']::public.member_role[]));

do $$
declare t text;
begin
  foreach t in array array['school_levels','academic_years','terms','classes','streams'] loop
    execute format('drop policy if exists "school admins insert" on public.%I', t);
    execute format('drop policy if exists "school admins update" on public.%I', t);
    execute format('drop policy if exists "school admins delete" on public.%I', t);
    execute format('create policy "school admins insert" on public.%I for insert to authenticated with check (private.has_school_role(school_id, array[''owner'',''admin'',''school_director'']::public.member_role[]))', t);
    execute format('create policy "school admins update" on public.%I for update to authenticated using (private.has_school_role(school_id, array[''owner'',''admin'',''school_director'']::public.member_role[])) with check (private.has_school_role(school_id, array[''owner'',''admin'',''school_director'']::public.member_role[]))', t);
    execute format('create policy "school admins delete" on public.%I for delete to authenticated using (private.has_school_role(school_id, array[''owner'',''admin'',''school_director'']::public.member_role[]))', t);
  end loop;

  foreach t in array array['persons','students','guardians','student_guardians','enrollments','completions'] loop
    execute format('drop policy if exists "school staff insert" on public.%I', t);
    execute format('drop policy if exists "school staff update" on public.%I', t);
    execute format('drop policy if exists "school staff delete" on public.%I', t);
    execute format('create policy "school staff insert" on public.%I for insert to authenticated with check (private.has_school_role(school_id, array[''owner'',''admin'',''registrar'',''school_director'']::public.member_role[]))', t);
    execute format('create policy "school staff update" on public.%I for update to authenticated using (private.has_school_role(school_id, array[''owner'',''admin'',''registrar'',''school_director'']::public.member_role[])) with check (private.has_school_role(school_id, array[''owner'',''admin'',''registrar'',''school_director'']::public.member_role[]))', t);
    execute format('create policy "school staff delete" on public.%I for delete to authenticated using (private.has_school_role(school_id, array[''owner'',''admin'',''registrar'',''school_director'']::public.member_role[]))', t);
  end loop;
end
$$;
