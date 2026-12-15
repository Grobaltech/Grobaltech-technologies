-- Business Suite inventory serial tracking foundation.
-- Item/warehouse foreign keys are intentionally deferred until their canonical
-- Business Suite table names and key types are confirmed.
create table if not exists public.business_suite_item_serial_numbers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete restrict,
  item_id uuid not null,
  warehouse_id uuid,
  serial_number text not null,
  status text not null default 'available'
    check (status in ('available','reserved','sold','returned','defective','scrapped','lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_suite_item_serial_numbers_tenant_item_serial_key unique (tenant_id,item_id,serial_number)
);
create index if not exists business_suite_item_serial_numbers_tenant_status_idx
  on public.business_suite_item_serial_numbers(tenant_id,status);
create index if not exists business_suite_item_serial_numbers_tenant_warehouse_idx
  on public.business_suite_item_serial_numbers(tenant_id,warehouse_id);
create table if not exists public.business_suite_serial_number_movements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete restrict,
  serial_number_id uuid not null references public.business_suite_item_serial_numbers(id) on delete restrict,
  from_status text,
  to_status text not null,
  from_warehouse_id uuid,
  to_warehouse_id uuid,
  reference_type text,
  reference_id uuid,
  changed_by uuid,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists business_suite_serial_movements_tenant_serial_created_idx
  on public.business_suite_serial_number_movements(tenant_id,serial_number_id,created_at desc);
alter table public.business_suite_item_serial_numbers enable row level security;
alter table public.business_suite_serial_number_movements enable row level security;
drop policy if exists business_suite_serial_numbers_read on public.business_suite_item_serial_numbers;
create policy business_suite_serial_numbers_read on public.business_suite_item_serial_numbers
  for select to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','supervisor','cashier','inventory_manager']));
drop policy if exists business_suite_serial_movements_read on public.business_suite_serial_number_movements;
create policy business_suite_serial_movements_read on public.business_suite_serial_number_movements
  for select to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','supervisor','cashier','inventory_manager']));
-- No direct browser INSERT/UPDATE/DELETE policies: mutations are backend-only.
