-- Configurable Grobaltech school subdomain routing and host-based website resolution.
-- Schools begin on a platform subdomain. A custom domain can be added later without
-- moving website content or changing the school's tenant identity.

insert into public.platform_settings (key, value, description, is_secret)
values (
  'school_subdomain_root',
  'null'::jsonb,
  'Root domain used for automatically provisioned school subdomains (example: schools.example.com). Configure after the Grobaltech domain is active in Cloudflare.',
  false
)
on conflict (key) do nothing;

create or replace function public.resolve_school_website(p_hostname text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  requested_host text;
  subdomain_root text;
  school_slug text;
begin
  requested_host := lower(regexp_replace(trim(coalesce(p_hostname, '')), '\\.$', ''));

  if requested_host = '' then
    return null;
  end if;

  select nullif(lower(trim(coalesce(ps.value #>> '{}', ''))), '')
    into subdomain_root
  from public.platform_settings ps
  where ps.key = 'school_subdomain_root';

  select s.slug
    into school_slug
  from public.school_domains d
  join public.schools s on s.id = d.school_id
  where d.status = 'active'
    and s.status = 'active'
    and s.deleted_at is null
    and (
      (d.domain_type = 'custom' and lower(d.hostname) = requested_host)
      or
      (d.domain_type = 'subdomain'
        and subdomain_root is not null
        and requested_host = lower(d.subdomain_label || '.' || subdomain_root))
    )
  order by d.is_primary desc, d.created_at asc
  limit 1;

  return school_slug;
end;
$$;

revoke all on function public.resolve_school_website(text) from public;
grant execute on function public.resolve_school_website(text) to anon, authenticated;

comment on function public.resolve_school_website(text) is
  'Resolves an active school website by its request hostname. Returns only the public school slug; domain records remain protected by RLS.';
