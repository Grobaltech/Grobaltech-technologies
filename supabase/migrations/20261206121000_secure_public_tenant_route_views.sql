-- Public tenant routing views expose only the fields required by the website.
drop policy if exists "Public can resolve active Grobaltech tenants" on public.grobaltech_tenants;
drop policy if exists "Public can resolve active tenant domains" on public.grobaltech_tenant_domains;
revoke select on public.grobaltech_tenants, public.grobaltech_tenant_domains from anon;
create or replace view public.grobaltech_public_tenants with (security_barrier = true) as
 select id, company_name, slug, feature_key, status from public.grobaltech_tenants where status='active';
create or replace view public.grobaltech_public_tenant_routes with (security_barrier = true) as
 select d.hostname, t.slug, t.status from public.grobaltech_tenant_domains d
 join public.grobaltech_tenants t on t.id=d.tenant_id
 where d.status='active' and t.status='active';
grant select on public.grobaltech_public_tenants, public.grobaltech_public_tenant_routes to anon, authenticated;
