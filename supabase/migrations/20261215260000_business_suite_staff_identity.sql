-- Tenant staff identity/profile bridge. Supabase Auth remains the sole credential provider.
begin;
create table if not exists public.business_suite_users (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  email varchar(255) not null,
  full_name varchar(255) not null,
  role text not null default 'cashier'
    check (role in (
      'owner','manager','cashier','technician','chef','waiter','system_manager',
      'accounts_manager','sales_manager','purchase_manager','hr_manager','stock_manager',
      'pos_user','report_user','dealer_sales'
    )),
  is_active boolean not null default true,
  last_login_at timestamptz,
  last_active_at timestamptz not null default now(),
  dealer_id uuid,
  custom_role_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id,id),
  unique (tenant_id,email),
  foreign key (tenant_id,dealer_id)
    references public.business_suite_dealers(tenant_id,id) on delete restrict,
  foreign key (tenant_id,custom_role_id)
    references public.business_suite_custom_roles(tenant_id,id) on delete restrict
);
create index if not exists business_suite_users_role_active_idx
  on public.business_suite_users(tenant_id,role,is_active);
create index if not exists business_suite_users_email_idx
  on public.business_suite_users(tenant_id,email);

alter table public.business_suite_users enable row level security;
create policy business_suite_users_read on public.business_suite_users
  for select to authenticated using (
    id = (select auth.uid())
    or private.has_business_suite_access(tenant_id,array['owner','admin','manager'])
  );
create policy business_suite_users_insert on public.business_suite_users
  for insert to authenticated with check (
    private.has_business_suite_access(tenant_id,array['owner','admin','manager'])
  );
create policy business_suite_users_update on public.business_suite_users
  for update to authenticated using (
    id = (select auth.uid())
    or private.has_business_suite_access(tenant_id,array['owner','admin','manager'])
  ) with check (
    id = (select auth.uid())
    or private.has_business_suite_access(tenant_id,array['owner','admin','manager'])
  );
create policy business_suite_users_delete on public.business_suite_users
  for delete to authenticated using (
    private.has_business_suite_access(tenant_id,array['owner','admin'])
  );
grant select,insert,update,delete on public.business_suite_users to authenticated;
commit;
