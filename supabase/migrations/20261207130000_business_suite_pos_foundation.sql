-- Grobaltech Business Suite: POS foundation
-- Targets the existing central Supabase project and grobaltech_tenants.
-- This migration is committed for review; do not apply to production until approved.

begin;

create table if not exists public.business_suite_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in (
    'owner', 'admin', 'manager', 'supervisor', 'cashier',
    'inventory_manager', 'accountant'
  )),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create index if not exists business_suite_members_user_active_idx
  on public.business_suite_members(user_id, tenant_id) where active = true;

create table if not exists public.business_suite_branches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name text not null,
  code text,
  address text,
  phone text,
  is_default boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, code)
);

create unique index if not exists business_suite_one_default_branch_idx
  on public.business_suite_branches(tenant_id) where is_default = true;

create table if not exists public.business_suite_registers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  branch_id uuid not null,
  name text not null,
  code text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, code),
  foreign key (tenant_id, branch_id)
    references public.business_suite_branches(tenant_id, id) on delete restrict
);

create table if not exists public.business_suite_product_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name text not null,
  description text,
  parent_category_id uuid,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, name),
  foreign key (tenant_id, parent_category_id)
    references public.business_suite_product_categories(tenant_id, id) on delete restrict
);

create table if not exists public.business_suite_products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  category_id uuid,
  item_type text not null default 'product'
    check (item_type in ('product', 'service', 'vehicle', 'menu_item', 'part')),
  name text not null,
  description text,
  sku text,
  barcode text,
  unit_name text not null default 'each',
  cost_price numeric(14,2) not null default 0 check (cost_price >= 0),
  selling_price numeric(14,2) not null default 0 check (selling_price >= 0),
  tax_rate numeric(7,4) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  track_stock boolean not null default true,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  foreign key (tenant_id, category_id)
    references public.business_suite_product_categories(tenant_id, id) on delete set null
);

create unique index if not exists business_suite_products_sku_unique
  on public.business_suite_products(tenant_id, sku) where sku is not null;
create unique index if not exists business_suite_products_barcode_unique
  on public.business_suite_products(tenant_id, barcode) where barcode is not null;
create index if not exists business_suite_products_search_idx
  on public.business_suite_products(tenant_id, active, name);

create table if not exists public.business_suite_cashier_shifts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  branch_id uuid not null,
  register_id uuid not null,
  cashier_user_id uuid not null references auth.users(id) on delete restrict,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  opening_float numeric(14,2) not null default 0 check (opening_float >= 0),
  expected_cash numeric(14,2),
  counted_cash numeric(14,2),
  variance numeric(14,2),
  status text not null default 'open' check (status in ('open', 'closed', 'reconciled', 'void')),
  notes text,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  foreign key (tenant_id, branch_id)
    references public.business_suite_branches(tenant_id, id) on delete restrict,
  foreign key (tenant_id, register_id)
    references public.business_suite_registers(tenant_id, id) on delete restrict,
  check ((status = 'open' and closed_at is null) or status <> 'open')
);

create unique index if not exists business_suite_one_open_shift_per_register_idx
  on public.business_suite_cashier_shifts(tenant_id, register_id)
  where status = 'open';

create table if not exists public.business_suite_sales (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  branch_id uuid not null,
  register_id uuid,
  cashier_shift_id uuid,
  receipt_number text not null,
  customer_name text,
  customer_phone text,
  sale_channel text not null default 'counter'
    check (sale_channel in ('counter', 'table', 'online', 'service_order', 'vehicle')),
  status text not null default 'draft'
    check (status in ('draft', 'completed', 'void', 'refunded')),
  currency_code text not null default 'UGX'
    check (currency_code ~ '^[A-Z]{3}$'),
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  discount_total numeric(14,2) not null default 0 check (discount_total >= 0),
  tax_total numeric(14,2) not null default 0 check (tax_total >= 0),
  grand_total numeric(14,2) not null default 0 check (grand_total >= 0),
  notes text,
  sold_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, receipt_number),
  foreign key (tenant_id, branch_id)
    references public.business_suite_branches(tenant_id, id) on delete restrict,
  foreign key (tenant_id, register_id)
    references public.business_suite_registers(tenant_id, id) on delete restrict,
  foreign key (tenant_id, cashier_shift_id)
    references public.business_suite_cashier_shifts(tenant_id, id) on delete restrict
);

create index if not exists business_suite_sales_tenant_date_idx
  on public.business_suite_sales(tenant_id, created_at desc);
create index if not exists business_suite_sales_tenant_status_idx
  on public.business_suite_sales(tenant_id, status, created_at desc);

create table if not exists public.business_suite_sale_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  sale_id uuid not null,
  product_id uuid,
  item_name text not null,
  item_sku text,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  tax_rate numeric(7,4) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  tax_amount numeric(14,2) not null default 0 check (tax_amount >= 0),
  line_total numeric(14,2) not null check (line_total >= 0),
  created_at timestamptz not null default now(),
  foreign key (tenant_id, sale_id)
    references public.business_suite_sales(tenant_id, id) on delete cascade,
  foreign key (tenant_id, product_id)
    references public.business_suite_products(tenant_id, id) on delete restrict
);

create index if not exists business_suite_sale_items_sale_idx
  on public.business_suite_sale_items(tenant_id, sale_id);

create table if not exists public.business_suite_sale_payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  sale_id uuid not null,
  payment_method text not null
    check (payment_method in ('cash', 'mobile_money', 'card', 'bank_transfer', 'other')),
  amount numeric(14,2) not null check (amount > 0),
  currency_code text not null default 'UGX'
    check (currency_code ~ '^[A-Z]{3}$'),
  payment_reference text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'failed', 'refunded')),
  received_by uuid references auth.users(id) on delete set null,
  received_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, sale_id)
    references public.business_suite_sales(tenant_id, id) on delete cascade
);

create index if not exists business_suite_sale_payments_sale_idx
  on public.business_suite_sale_payments(tenant_id, sale_id);

-- Private helper prevents client-supplied tenant IDs from crossing tenant boundaries.
create or replace function private.has_business_suite_access(
  p_tenant_id uuid,
  p_roles text[] default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.grobaltech_tenants t
    where t.id = p_tenant_id
      and t.feature_key = 'business_suite'
      and t.status = 'active'
      and (
        t.owner_user_id = (select auth.uid())
        or exists (
          select 1
          from public.business_suite_members m
          where m.tenant_id = t.id
            and m.user_id = (select auth.uid())
            and m.active = true
            and (p_roles is null or m.role = any(p_roles))
        )
      )
  );
$$;

revoke all on function private.has_business_suite_access(uuid, text[]) from public;
grant execute on function private.has_business_suite_access(uuid, text[]) to authenticated;

alter table public.business_suite_members enable row level security;
alter table public.business_suite_branches enable row level security;
alter table public.business_suite_registers enable row level security;
alter table public.business_suite_product_categories enable row level security;
alter table public.business_suite_products enable row level security;
alter table public.business_suite_cashier_shifts enable row level security;
alter table public.business_suite_sales enable row level security;
alter table public.business_suite_sale_items enable row level security;
alter table public.business_suite_sale_payments enable row level security;

create policy "Business Suite members read tenant memberships"
  on public.business_suite_members for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite owners and admins manage memberships"
  on public.business_suite_members for all to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin']))
  with check (private.has_business_suite_access(tenant_id, array['owner','admin']));

create policy "Business Suite members read branches"
  on public.business_suite_branches for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite managers manage branches"
  on public.business_suite_branches for all to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin','manager']))
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager']));

create policy "Business Suite members read registers"
  on public.business_suite_registers for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite managers manage registers"
  on public.business_suite_registers for all to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin','manager']))
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager']));

create policy "Business Suite members read product categories"
  on public.business_suite_product_categories for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite inventory roles manage product categories"
  on public.business_suite_product_categories for all to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin','manager','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager','inventory_manager']));

create policy "Business Suite members read products"
  on public.business_suite_products for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite inventory roles manage products"
  on public.business_suite_products for all to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin','manager','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager','inventory_manager']));

create policy "Business Suite members read cashier shifts"
  on public.business_suite_cashier_shifts for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite cashiers manage own shifts"
  on public.business_suite_cashier_shifts for all to authenticated
  using (
    private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor'])
    or (cashier_user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id, array['cashier']))
  )
  with check (
    private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor'])
    or (cashier_user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id, array['cashier']))
  );

create policy "Business Suite members read sales"
  on public.business_suite_sales for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite sales staff create sales"
  on public.business_suite_sales for insert to authenticated
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor','cashier']));

create policy "Business Suite managers update sales"
  on public.business_suite_sales for update to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor']))
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor']));

create policy "Business Suite members read sale items"
  on public.business_suite_sale_items for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite sales staff add sale items"
  on public.business_suite_sale_items for insert to authenticated
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor','cashier']));

create policy "Business Suite managers update sale items"
  on public.business_suite_sale_items for update to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor']))
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor']));

create policy "Business Suite members read sale payments"
  on public.business_suite_sale_payments for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite sales staff record payments"
  on public.business_suite_sale_payments for insert to authenticated
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor','cashier']));

create policy "Business Suite managers update sale payments"
  on public.business_suite_sale_payments for update to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor']))
  with check (private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor']));

commit;
