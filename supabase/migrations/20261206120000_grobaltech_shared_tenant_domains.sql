-- Shared tenant identity and domain registry for every Grobaltech feature.
alter table public.grobaltech_applications
  add column if not exists approved_at timestamptz,
  add column if not exists provisioning_status text not null default 'not_started',
  add column if not exists tenant_id uuid,
  add column if not exists tenant_slug text,
  add column if not exists access_url text,
  add column if not exists github_folder_path text,
  add column if not exists provisioned_at timestamptz,
  add column if not exists provisioning_error text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='grobaltech_applications_provisioning_status_check') then
    alter table public.grobaltech_applications add constraint grobaltech_applications_provisioning_status_check
      check (provisioning_status in ('not_started','pending','provisioning','provisioned','failed'));
  end if;
end $$;

create table if not exists public.grobaltech_tenants (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.grobaltech_applications(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  feature_key text not null,
  company_name text not null,
  slug text not null unique,
  status text not null default 'active' check (status in ('pending','active','suspended','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists grobaltech_tenants_owner_idx on public.grobaltech_tenants(owner_user_id);
create index if not exists grobaltech_tenants_feature_idx on public.grobaltech_tenants(feature_key,status);

create table if not exists public.grobaltech_tenant_domains (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  hostname text not null unique,
  domain_type text not null default 'custom' check (domain_type in ('platform_path','custom')),
  status text not null default 'pending_verification' check (status in ('pending_verification','verified','active','disabled')),
  verification_token text,
  verified_at timestamptz,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint grobaltech_tenant_domains_hostname_lower check (hostname = lower(hostname))
);
create index if not exists grobaltech_tenant_domains_tenant_idx on public.grobaltech_tenant_domains(tenant_id);

alter table public.grobaltech_tenants enable row level security;
alter table public.grobaltech_tenant_domains enable row level security;

drop policy if exists "Tenant owners can view their Grobaltech tenants" on public.grobaltech_tenants;
create policy "Tenant owners can view their Grobaltech tenants" on public.grobaltech_tenants
 for select to authenticated using (owner_user_id = (select auth.uid()));
drop policy if exists "Platform admins manage Grobaltech tenants" on public.grobaltech_tenants;
create policy "Platform admins manage Grobaltech tenants" on public.grobaltech_tenants
 for all to authenticated using (exists(select 1 from public.platform_admins p where p.user_id=(select auth.uid()) and p.active))
 with check (exists(select 1 from public.platform_admins p where p.user_id=(select auth.uid()) and p.active));

drop policy if exists "Tenant owners can view their domains" on public.grobaltech_tenant_domains;
create policy "Tenant owners can view their domains" on public.grobaltech_tenant_domains
 for select to authenticated using (exists(select 1 from public.grobaltech_tenants t where t.id=tenant_id and t.owner_user_id=(select auth.uid())));
drop policy if exists "Platform admins manage tenant domains" on public.grobaltech_tenant_domains;
create policy "Platform admins manage tenant domains" on public.grobaltech_tenant_domains
 for all to authenticated using (exists(select 1 from public.platform_admins p where p.user_id=(select auth.uid()) and p.active))
 with check (exists(select 1 from public.platform_admins p where p.user_id=(select auth.uid()) and p.active));

grant select on public.grobaltech_tenants, public.grobaltech_tenant_domains to authenticated;
grant insert,update,delete on public.grobaltech_tenants, public.grobaltech_tenant_domains to authenticated;
grant select,update on public.grobaltech_applications to authenticated;
