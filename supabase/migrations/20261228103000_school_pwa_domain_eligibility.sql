-- Public, minimal eligibility check for a school PWA on its active custom domain.
-- Does not expose domain records, tenant data, or private school settings.
create or replace function public.is_school_pwa_domain(p_hostname text, p_school_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.school_domains d
    join public.schools s on s.id = d.school_id
    where d.domain_type = 'custom'
      and d.status = 'active'
      and lower(d.hostname) = lower(trim(trailing '.' from trim(coalesce(p_hostname, ''))))
      and s.slug = p_school_slug
      and s.status = 'active'
      and s.deleted_at is null
  );
$$;
revoke all on function public.is_school_pwa_domain(text, text) from public;
grant execute on function public.is_school_pwa_domain(text, text) to anon, authenticated;
comment on function public.is_school_pwa_domain(text, text) is
  'Returns only whether the supplied active school custom domain is eligible for its branded PWA; exposes no tenant records.';
