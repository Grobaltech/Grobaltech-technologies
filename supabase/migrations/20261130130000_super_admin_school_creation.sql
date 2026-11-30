-- Super-admin direct school provisioning with an automatically reserved development URL.
alter table public.school_domains
  add column if not exists development_path text;

update public.school_domains d
set development_path = '/school/' || s.slug
from public.schools s
where d.school_id = s.id
  and d.domain_type = 'subdomain'
  and d.development_path is null;

create unique index if not exists school_domains_development_path_idx
  on public.school_domains (development_path)
  where development_path is not null;

create or replace function public.create_school_tenant(
  p_school_name text,
  p_country text default 'Uganda',
  p_district text default null,
  p_address text default null,
  p_contact_phone text default null,
  p_contact_email text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  clean_name text := nullif(trim(p_school_name), '');
  base_slug text;
  candidate_slug text;
  suffix integer := 1;
  new_school_id uuid;
  new_path text;
begin
  if actor is null or not exists (
    select 1 from public.platform_admins pa
    where pa.user_id = actor
      and pa.active = true
      and pa.role = 'super_admin'::public.platform_role
  ) then
    raise exception 'Only the Grobaltech Super Administrator can create school tenants'
      using errcode = '42501';
  end if;

  if clean_name is null then
    raise exception 'School name is required' using errcode = '22023';
  end if;

  base_slug := trim(both '-' from regexp_replace(lower(clean_name), '[^a-z0-9]+', '-', 'g'));
  if base_slug = '' then base_slug := 'school'; end if;
  candidate_slug := base_slug;

  while exists (select 1 from public.schools s where s.slug = candidate_slug)
     or exists (select 1 from public.school_domains d where lower(d.subdomain_label) = candidate_slug) loop
    suffix := suffix + 1;
    candidate_slug := base_slug || '-' || suffix::text;
  end loop;

  new_path := '/school/' || candidate_slug;

  insert into public.schools (
    name, slug, country, district, address, contact_phone, contact_email, status
  ) values (
    clean_name,
    candidate_slug,
    coalesce(nullif(trim(p_country), ''), 'Uganda'),
    nullif(trim(p_district), ''),
    nullif(trim(p_address), ''),
    nullif(trim(p_contact_phone), ''),
    nullif(trim(p_contact_email), ''),
    'pending_setup'::public.school_status
  ) returning id into new_school_id;

  insert into public.school_domains (
    school_id, domain_type, subdomain_label, development_path, is_primary, status
  ) values (
    new_school_id, 'subdomain'::public.school_domain_type,
    candidate_slug, new_path, true,
    'pending_configuration'::public.school_domain_status
  );

  insert into public.school_branding (school_id)
  values (new_school_id);

  insert into public.school_website_settings (school_id)
  values (new_school_id);

  insert into public.platform_audit_logs (
    actor_user_id, action, entity_type, entity_id, school_id, new_values
  ) values (
    actor, 'school.created', 'school', new_school_id::text, new_school_id,
    jsonb_build_object(
      'name', clean_name,
      'slug', candidate_slug,
      'development_path', new_path,
      'status', 'pending_setup'
    )
  );

  return jsonb_build_object(
    'school_id', new_school_id,
    'school_name', clean_name,
    'slug', candidate_slug,
    'development_path', new_path,
    'status', 'pending_setup'
  );
end;
$$;

revoke all on function public.create_school_tenant(text, text, text, text, text, text) from public, anon;
grant execute on function public.create_school_tenant(text, text, text, text, text, text) to authenticated;
