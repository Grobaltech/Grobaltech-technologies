-- Business Suite operational schema: inventory, customers and suppliers.
-- Ported from the original Smart ERP Drizzle schema into the shared Grobaltech tenant model.
-- Identity references use auth.users; tenant isolation uses grobaltech_tenants + RLS.

begin;

create table if not exists public.business_suite_warehouses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  code varchar(50) not null,
  address text,
  phone varchar(50),
  email varchar(255),
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, code)
);
create unique index if not exists business_suite_one_default_warehouse_idx
  on public.business_suite_warehouses(tenant_id) where is_default = true;

create table if not exists public.business_suite_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  parent_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, name),
  foreign key (tenant_id, parent_id)
    references public.business_suite_categories(tenant_id, id) on delete restrict
);

create table if not exists public.business_suite_suppliers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  email varchar(255),
  phone varchar(50),
  address text,
  tax_id varchar(50),
  balance numeric(12,2) not null default 0,
  payment_terms_template_id uuid,
  tax_inclusive boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, id)
);
create index if not exists business_suite_suppliers_search_idx
  on public.business_suite_suppliers(tenant_id, is_active, name);

create table if not exists public.business_suite_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  sku varchar(100),
  barcode varchar(100),
  oem_part_number varchar(100),
  alternate_part_numbers jsonb,
  name varchar(255) not null,
  description text,
  category_id uuid,
  brand varchar(100),
  condition text default 'new' check (condition in ('new','refurbished','used')),
  cost_price numeric(12,2) not null default 0,
  selling_price numeric(12,2) not null default 0,
  valuation_rate numeric(12,2) not null default 0,
  core_charge numeric(12,2),
  track_stock boolean not null default true,
  track_batches boolean not null default false,
  track_serial_numbers boolean not null default false,
  unit varchar(50) default 'pcs',
  is_weighable boolean not null default false,
  supplier_id uuid,
  supplier_part_number varchar(100),
  lead_time_days integer,
  weight numeric(10,3),
  dimensions varchar(50),
  warranty_months integer,
  image_url text,
  image_size integer,
  superseded_by uuid,
  preparation_time integer,
  allergens jsonb,
  calories integer,
  is_vegetarian boolean not null default false,
  is_vegan boolean not null default false,
  is_gluten_free boolean not null default false,
  spice_level varchar(20),
  available_from time,
  available_to time,
  plu_code varchar(20),
  shelf_life_days integer,
  storage_temp varchar(20),
  expiry_date date,
  tax_inclusive boolean not null default false,
  tax_template_id uuid,
  is_gift_card boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  foreign key (tenant_id, category_id)
    references public.business_suite_categories(tenant_id, id) on delete set null,
  foreign key (tenant_id, supplier_id)
    references public.business_suite_suppliers(tenant_id, id) on delete set null,
  foreign key (tenant_id, superseded_by)
    references public.business_suite_items(tenant_id, id) on delete set null,
  check (cost_price >= 0 and selling_price >= 0 and valuation_rate >= 0),
  check (weight is null or weight >= 0),
  check (lead_time_days is null or lead_time_days >= 0),
  check (warranty_months is null or warranty_months >= 0),
  check (image_size is null or image_size >= 0)
);
create unique index if not exists business_suite_items_sku_unique
  on public.business_suite_items(tenant_id, sku) where sku is not null;
create unique index if not exists business_suite_items_barcode_unique
  on public.business_suite_items(tenant_id, barcode) where barcode is not null;
create index if not exists business_suite_items_search_idx
  on public.business_suite_items(tenant_id, is_active, name);
create index if not exists business_suite_items_category_idx
  on public.business_suite_items(tenant_id, category_id);

create table if not exists public.business_suite_customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  first_name varchar(100),
  last_name varchar(100),
  company_name varchar(255),
  email varchar(255),
  phone varchar(50),
  mobile_phone varchar(50),
  alternate_phone varchar(50),
  address text,
  address_line_1 varchar(255),
  address_line_2 varchar(255),
  city varchar(100),
  state varchar(100),
  postal_code varchar(20),
  country varchar(100),
  use_same_billing_address boolean default true,
  billing_address_line_1 varchar(255),
  billing_address_line_2 varchar(255),
  billing_city varchar(100),
  billing_state varchar(100),
  billing_postal_code varchar(20),
  billing_country varchar(100),
  tax_id varchar(50),
  tax_exempt boolean default false,
  business_type text default 'individual' check (business_type in ('individual','company')),
  balance numeric(12,2) not null default 0,
  credit_limit numeric(12,2),
  payment_terms varchar(50),
  payment_terms_template_id uuid,
  default_payment_method varchar(50),
  customer_type text default 'retail' check (customer_type in ('retail','wholesale','vip')),
  referral_source varchar(100),
  marketing_opt_in boolean default false,
  birthday date,
  notes text,
  special_instructions text,
  driver_license_number varchar(50),
  loyalty_tier text default 'bronze' check (loyalty_tier in ('bronze','silver','gold','platinum')),
  loyalty_points integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  check (credit_limit is null or credit_limit >= 0),
  check (loyalty_points >= 0)
);
create index if not exists business_suite_customers_search_idx
  on public.business_suite_customers(tenant_id, name);
create index if not exists business_suite_customers_phone_idx
  on public.business_suite_customers(tenant_id, phone) where phone is not null;

create table if not exists public.business_suite_user_warehouses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  warehouse_id uuid not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, user_id, warehouse_id),
  foreign key (tenant_id, warehouse_id)
    references public.business_suite_warehouses(tenant_id, id) on delete cascade
);

create table if not exists public.business_suite_warehouse_stock (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  warehouse_id uuid not null,
  item_id uuid not null,
  current_stock numeric(12,3) not null default 0,
  reserved_stock numeric(12,3) not null default 0,
  min_stock numeric(12,3) not null default 0,
  reorder_qty numeric(12,3),
  bin_location varchar(50),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, warehouse_id, item_id),
  foreign key (tenant_id, warehouse_id)
    references public.business_suite_warehouses(tenant_id, id) on delete cascade,
  foreign key (tenant_id, item_id)
    references public.business_suite_items(tenant_id, id) on delete cascade,
  check (current_stock >= 0 and reserved_stock >= 0 and min_stock >= 0),
  check (reorder_qty is null or reorder_qty >= 0)
);
create index if not exists business_suite_warehouse_stock_item_idx
  on public.business_suite_warehouse_stock(tenant_id, item_id);

create table if not exists public.business_suite_stock_movements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  warehouse_id uuid,
  item_id uuid not null,
  movement_type text not null check (movement_type in ('in','out','adjustment')),
  quantity numeric(12,3) not null,
  reference_type varchar(50),
  reference_id uuid,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  cost_center_id uuid,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, warehouse_id)
    references public.business_suite_warehouses(tenant_id, id) on delete restrict,
  foreign key (tenant_id, item_id)
    references public.business_suite_items(tenant_id, id) on delete restrict
);
create index if not exists business_suite_stock_movements_item_date_idx
  on public.business_suite_stock_movements(tenant_id, item_id, created_at desc);
create index if not exists business_suite_stock_movements_reference_idx
  on public.business_suite_stock_movements(tenant_id, reference_type, reference_id);

create table if not exists public.business_suite_stock_transfers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  transfer_no varchar(50) not null,
  from_warehouse_id uuid not null,
  to_warehouse_id uuid not null,
  status text not null default 'draft'
    check (status in ('draft','pending_approval','approved','in_transit','completed','cancelled','rejected')),
  notes text,
  requested_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  shipped_at timestamptz,
  shipped_by uuid references auth.users(id) on delete set null,
  received_at timestamptz,
  received_by uuid references auth.users(id) on delete set null,
  cancellation_reason text,
  cancelled_at timestamptz,
  rejected_at timestamptz,
  rejected_by uuid references auth.users(id) on delete set null,
  rejection_reason text,
  approval_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, transfer_no),
  foreign key (tenant_id, from_warehouse_id)
    references public.business_suite_warehouses(tenant_id, id) on delete restrict,
  foreign key (tenant_id, to_warehouse_id)
    references public.business_suite_warehouses(tenant_id, id) on delete restrict,
  check (from_warehouse_id <> to_warehouse_id)
);
create index if not exists business_suite_stock_transfers_status_idx
  on public.business_suite_stock_transfers(tenant_id, status, created_at desc);

create table if not exists public.business_suite_stock_transfer_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  transfer_id uuid not null,
  item_id uuid not null,
  quantity numeric(12,3) not null,
  received_quantity numeric(12,3),
  unit_cost numeric(10,2) default 0,
  total_cost numeric(10,2) default 0,
  notes text,
  serial_number_ids jsonb,
  unique (tenant_id, id),
  foreign key (tenant_id, transfer_id)
    references public.business_suite_stock_transfers(tenant_id, id) on delete cascade,
  foreign key (tenant_id, item_id)
    references public.business_suite_items(tenant_id, id) on delete restrict,
  check (quantity > 0),
  check (received_quantity is null or (received_quantity >= 0 and received_quantity <= quantity)),
  check (unit_cost is null or unit_cost >= 0),
  check (total_cost is null or total_cost >= 0)
);

create table if not exists public.business_suite_customer_credit_transactions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  customer_id uuid not null,
  transaction_type varchar(20) not null check (transaction_type in ('add','use','refund','adjustment')),
  amount numeric(12,2) not null,
  balance_after numeric(12,2) not null,
  reference_type varchar(50),
  reference_id uuid,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, customer_id)
    references public.business_suite_customers(tenant_id, id) on delete restrict,
  check (amount > 0),
  check (balance_after >= 0)
);
create index if not exists business_suite_customer_credit_customer_idx
  on public.business_suite_customer_credit_transactions(tenant_id, customer_id, created_at desc);

-- Every table is tenant-scoped and guarded by the central membership helper.
alter table public.business_suite_warehouses enable row level security;
alter table public.business_suite_categories enable row level security;
alter table public.business_suite_suppliers enable row level security;
alter table public.business_suite_items enable row level security;
alter table public.business_suite_customers enable row level security;
alter table public.business_suite_user_warehouses enable row level security;
alter table public.business_suite_warehouse_stock enable row level security;
alter table public.business_suite_stock_movements enable row level security;
alter table public.business_suite_stock_transfers enable row level security;
alter table public.business_suite_stock_transfer_items enable row level security;
alter table public.business_suite_customer_credit_transactions enable row level security;

create policy bs_warehouses_read on public.business_suite_warehouses
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_warehouses_manage on public.business_suite_warehouses
  for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));

create policy bs_categories_read on public.business_suite_categories
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_categories_manage on public.business_suite_categories
  for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));

create policy bs_suppliers_read on public.business_suite_suppliers
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_suppliers_manage on public.business_suite_suppliers
  for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant','inventory_manager']));

create policy bs_items_read on public.business_suite_items
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_items_manage on public.business_suite_items
  for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));

create policy bs_customers_read on public.business_suite_customers
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_customers_insert on public.business_suite_customers
  for insert to authenticated with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','supervisor','cashier','accountant']));
create policy bs_customers_update on public.business_suite_customers
  for update to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','supervisor','accountant']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','supervisor','accountant']));
create policy bs_customers_delete on public.business_suite_customers
  for delete to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager']));

create policy bs_user_warehouses_read on public.business_suite_user_warehouses
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_user_warehouses_manage on public.business_suite_user_warehouses
  for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager']));

create policy bs_warehouse_stock_read on public.business_suite_warehouse_stock
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_warehouse_stock_manage on public.business_suite_warehouse_stock
  for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));

create policy bs_stock_movements_read on public.business_suite_stock_movements
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_stock_movements_insert on public.business_suite_stock_movements
  for insert to authenticated with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));

create policy bs_stock_transfers_read on public.business_suite_stock_transfers
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_stock_transfers_insert on public.business_suite_stock_transfers
  for insert to authenticated with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));
create policy bs_stock_transfers_update on public.business_suite_stock_transfers
  for update to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));

create policy bs_stock_transfer_items_read on public.business_suite_stock_transfer_items
  for select to authenticated using (private.has_business_suite_access(tenant_id));
create policy bs_stock_transfer_items_insert on public.business_suite_stock_transfer_items
  for insert to authenticated with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));
create policy bs_stock_transfer_items_update on public.business_suite_stock_transfer_items
  for update to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','inventory_manager']));

create policy bs_customer_credit_read on public.business_suite_customer_credit_transactions
  for select to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy bs_customer_credit_insert on public.business_suite_customer_credit_transactions
  for insert to authenticated with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','cashier','accountant']));

grant select, insert, update, delete on
  public.business_suite_warehouses,
  public.business_suite_categories,
  public.business_suite_suppliers,
  public.business_suite_items,
  public.business_suite_customers,
  public.business_suite_user_warehouses,
  public.business_suite_warehouse_stock,
  public.business_suite_stock_movements,
  public.business_suite_stock_transfers,
  public.business_suite_stock_transfer_items,
  public.business_suite_customer_credit_transactions
to authenticated;

commit;
