create policy "platform admins review hospital applications"
on public.hospital_applications
for select
to authenticated
using (
  exists (
    select 1 from public.platform_admins pa
    where pa.user_id = (select auth.uid()) and pa.active = true
  )
);

create or replace function public.review_hospital_application(
  p_application_id uuid,
  p_decision text,
  p_review_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_app public.hospital_applications%rowtype;
  v_hospital_id uuid;
begin
  if v_actor is null or not exists (
    select 1 from public.platform_admins pa
    where pa.user_id = v_actor and pa.active = true
  ) then
    raise exception 'Active platform administrator access required';
  end if;

  if p_decision not in ('under_review', 'approved', 'rejected') then
    raise exception 'Unsupported application decision';
  end if;

  select * into v_app
  from public.hospital_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Hospital application not found';
  end if;
  if v_app.status in ('approved', 'rejected') then
    raise exception 'This application has already been decided';
  end if;

  if p_decision = 'approved' then
    if exists (select 1 from public.hospitals h where h.slug = v_app.requested_slug) then
      raise exception 'Requested hospital URL is already in use';
    end if;

    insert into public.hospitals (
      name, slug, country, district, address, contact_phone, contact_email, status
    ) values (
      v_app.institution_name, v_app.requested_slug, v_app.country,
      v_app.district, v_app.address, v_app.contact_phone, v_app.contact_email, 'active'
    ) returning id into v_hospital_id;

    insert into public.hospital_memberships (hospital_id, user_id, role, active)
    values (v_hospital_id, v_app.submitted_by, 'hospital_owner', true);
  end if;

  update public.hospital_applications
  set status = p_decision,
      reviewed_by = v_actor,
      reviewed_at = now(),
      review_notes = nullif(trim(coalesce(p_review_notes, '')), '')
  where id = p_application_id;

  return v_hospital_id;
end;
$$;

revoke all on function public.review_hospital_application(uuid, text, text) from public, anon;
grant execute on function public.review_hospital_application(uuid, text, text) to authenticated;
