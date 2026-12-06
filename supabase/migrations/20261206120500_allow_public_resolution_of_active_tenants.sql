-- Active tenant identity and active domain mappings are public routing metadata.
-- No owner email, application details, records, or credentials are exposed here.
drop policy if exists "Public can resolve active Grobaltech tenants" on public.grobaltech_tenants;
create policy "Public can resolve active Grobaltech tenants" on public.grobaltech_tenants
 for select to anon, authenticated using (status = 'active');
drop policy if exists "Public can resolve active tenant domains" on public.grobaltech_tenant_domains;
create policy "Public can resolve active tenant domains" on public.grobaltech_tenant_domains
 for select to anon, authenticated using (status = 'active');
grant select on public.grobaltech_tenants, public.grobaltech_tenant_domains to anon, authenticated;
