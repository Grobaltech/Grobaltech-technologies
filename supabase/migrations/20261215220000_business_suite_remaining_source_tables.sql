-- Remaining Smart ERP business-domain schema. Platform identity and billing remain in Grobaltech core.
-- Enum columns are represented as text; domain constraints are added in later domain hardening migrations.
begin;
create table if not exists public.business_suite_conversations (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null,
  subject varchar(255) not null,
  status varchar(20) default 'open' not null,
  priority varchar(20) default 'normal' not null,
  category varchar(50),
  last_message_at timestamptz default now(),
  last_message_preview text,
  unread_by_account boolean default false not null,
  unread_by_admin boolean default true not null,
  closed_at timestamptz,
  closed_by varchar(50),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
create table if not exists public.business_suite_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  sender_type varchar(20) not null,
  sender_id uuid,
  sender_name varchar(255),
  content text not null,
  metadata jsonb default '{}',
  is_system_message boolean default false not null,
  read_at timestamptz,
  created_at timestamptz default now() not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
create table if not exists public.business_suite_staff_chat_conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  type varchar(20) default 'direct' not null,
  name varchar(255),
  description text,
  avatar_color varchar(20),
  last_message_at timestamptz default now(),
  last_message_preview text,
  last_message_sender_name varchar(255),
  created_by uuid not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_staff_chat_participants (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id uuid not null,
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  unread_count integer default 0 not null,
  last_read_at timestamptz,
  is_muted boolean default false not null,
  role varchar(20) default 'member' not null,
  joined_at timestamptz default now() not null,
  left_at timestamptz
);
create table if not exists public.business_suite_staff_chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  sender_id uuid not null,
  sender_name varchar(255) not null,
  content text not null,
  message_type varchar(20) default 'text' not null,
  metadata jsonb default '{}',
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_storage_alerts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  alert_type varchar(20) not null,
  sent_at timestamptz default now() not null,
  acknowledged_at timestamptz
);
create table if not exists public.business_suite_system_settings (
  id uuid primary key default gen_random_uuid(),
  key varchar(100) not null,
  value jsonb default '{}' not null,
  description text,
  updated_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
create table if not exists public.business_suite_coupon_codes (
  id uuid primary key default gen_random_uuid(),
  code varchar(50) not null,
  description text,
  discount_type varchar(20) default 'percentage' not null,
  discount_value numeric(10,2) default '0' not null,
  applicable_tiers jsonb,
  min_billing_cycle varchar(20),
  max_uses integer,
  used_count integer default 0 not null,
  max_uses_per_account integer default 1 not null,
  valid_from timestamptz,
  valid_until timestamptz,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
alter table public.business_suite_warehouses add column if not exists name varchar(255);
alter table public.business_suite_warehouses add column if not exists code varchar(50);
alter table public.business_suite_warehouses add column if not exists address text;
alter table public.business_suite_warehouses add column if not exists phone varchar(50);
alter table public.business_suite_warehouses add column if not exists email varchar(255);
alter table public.business_suite_warehouses add column if not exists is_default boolean default false;
alter table public.business_suite_warehouses add column if not exists is_active boolean default true;
alter table public.business_suite_warehouses add column if not exists created_at timestamptz default now();
alter table public.business_suite_warehouses add column if not exists updated_at timestamptz default now();
alter table public.business_suite_user_warehouses add column if not exists user_id uuid;
alter table public.business_suite_user_warehouses add column if not exists warehouse_id uuid;
alter table public.business_suite_user_warehouses add column if not exists is_active boolean default true;
alter table public.business_suite_user_warehouses add column if not exists created_at timestamptz default now();
alter table public.business_suite_warehouse_stock add column if not exists warehouse_id uuid;
alter table public.business_suite_warehouse_stock add column if not exists item_id uuid;
alter table public.business_suite_warehouse_stock add column if not exists current_stock numeric(12,3) default '0';
alter table public.business_suite_warehouse_stock add column if not exists reserved_stock numeric(12,3) default '0';
alter table public.business_suite_warehouse_stock add column if not exists min_stock numeric(12,3) default '0';
alter table public.business_suite_warehouse_stock add column if not exists reorder_qty numeric(12,3);
alter table public.business_suite_warehouse_stock add column if not exists bin_location varchar(50);
alter table public.business_suite_warehouse_stock add column if not exists updated_at timestamptz default now();
alter table public.business_suite_stock_transfers add column if not exists transfer_no varchar(50);
alter table public.business_suite_stock_transfers add column if not exists from_warehouse_id uuid;
alter table public.business_suite_stock_transfers add column if not exists to_warehouse_id uuid;
alter table public.business_suite_stock_transfers add column if not exists status text default 'draft';
alter table public.business_suite_stock_transfers add column if not exists notes text;
alter table public.business_suite_stock_transfers add column if not exists requested_by uuid;
alter table public.business_suite_stock_transfers add column if not exists approved_by uuid;
alter table public.business_suite_stock_transfers add column if not exists approved_at timestamptz;
alter table public.business_suite_stock_transfers add column if not exists shipped_at timestamptz;
alter table public.business_suite_stock_transfers add column if not exists shipped_by uuid;
alter table public.business_suite_stock_transfers add column if not exists received_at timestamptz;
alter table public.business_suite_stock_transfers add column if not exists received_by uuid;
alter table public.business_suite_stock_transfers add column if not exists cancellation_reason text;
alter table public.business_suite_stock_transfers add column if not exists cancelled_at timestamptz;
alter table public.business_suite_stock_transfers add column if not exists rejected_at timestamptz;
alter table public.business_suite_stock_transfers add column if not exists rejected_by uuid;
alter table public.business_suite_stock_transfers add column if not exists rejection_reason text;
alter table public.business_suite_stock_transfers add column if not exists approval_notes text;
alter table public.business_suite_stock_transfers add column if not exists created_at timestamptz default now();
alter table public.business_suite_stock_transfers add column if not exists updated_at timestamptz default now();
alter table public.business_suite_stock_transfer_items add column if not exists transfer_id uuid;
alter table public.business_suite_stock_transfer_items add column if not exists item_id uuid;
alter table public.business_suite_stock_transfer_items add column if not exists quantity numeric(12,3);
alter table public.business_suite_stock_transfer_items add column if not exists received_quantity numeric(12,3);
alter table public.business_suite_stock_transfer_items add column if not exists unit_cost numeric(10,2) default '0';
alter table public.business_suite_stock_transfer_items add column if not exists total_cost numeric(10,2) default '0';
alter table public.business_suite_stock_transfer_items add column if not exists notes text;
alter table public.business_suite_stock_transfer_items add column if not exists serial_number_ids jsonb;
alter table public.business_suite_pos_profiles add column if not exists name varchar(100);
alter table public.business_suite_pos_profiles add column if not exists code varchar(20);
alter table public.business_suite_pos_profiles add column if not exists is_default boolean default false;
alter table public.business_suite_pos_profiles add column if not exists warehouse_id uuid;
alter table public.business_suite_pos_profiles add column if not exists default_customer_id uuid;
alter table public.business_suite_pos_profiles add column if not exists apply_discount_on varchar(20) default 'grand_total';
alter table public.business_suite_pos_profiles add column if not exists allow_rate_change boolean default true;
alter table public.business_suite_pos_profiles add column if not exists allow_discount_change boolean default true;
alter table public.business_suite_pos_profiles add column if not exists max_discount_percent numeric(5,2) default '100';
alter table public.business_suite_pos_profiles add column if not exists allow_negative_stock boolean default false;
alter table public.business_suite_pos_profiles add column if not exists validate_stock_on_save boolean default true;
alter table public.business_suite_pos_profiles add column if not exists hide_unavailable_items boolean default true;
alter table public.business_suite_pos_profiles add column if not exists auto_add_item_to_cart boolean default false;
alter table public.business_suite_pos_profiles add column if not exists print_receipt_on_complete boolean default false;
alter table public.business_suite_pos_profiles add column if not exists skip_print_preview boolean default false;
alter table public.business_suite_pos_profiles add column if not exists receipt_print_format varchar(20) default '80mm';
alter table public.business_suite_pos_profiles add column if not exists show_logo_on_receipt boolean default true;
alter table public.business_suite_pos_profiles add column if not exists receipt_header text;
alter table public.business_suite_pos_profiles add column if not exists receipt_footer text;
alter table public.business_suite_pos_profiles add column if not exists default_payment_method varchar(30) default 'cash';
alter table public.business_suite_pos_profiles add column if not exists allow_credit_sale boolean default true;
alter table public.business_suite_pos_profiles add column if not exists cost_center_id uuid;
alter table public.business_suite_pos_profiles add column if not exists status varchar(20) default 'active';
alter table public.business_suite_pos_profiles add column if not exists created_at timestamptz default now();
alter table public.business_suite_pos_profiles add column if not exists updated_at timestamptz default now();
create table if not exists public.business_suite_pos_profile_payment_methods (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  pos_profile_id uuid not null,
  payment_method varchar(30) not null,
  is_default boolean default false not null,
  allow_in_returns boolean default true not null,
  sort_order integer default 0 not null,
  account_id uuid
);
create table if not exists public.business_suite_pos_profile_users (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  pos_profile_id uuid not null,
  user_id uuid not null,
  is_default boolean default false not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_pos_profile_item_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  pos_profile_id uuid not null,
  category_id uuid not null
);
alter table public.business_suite_pos_opening_entries add column if not exists entry_number varchar(30);
alter table public.business_suite_pos_opening_entries add column if not exists pos_profile_id uuid;
alter table public.business_suite_pos_opening_entries add column if not exists user_id uuid;
alter table public.business_suite_pos_opening_entries add column if not exists warehouse_id uuid;
alter table public.business_suite_pos_opening_entries add column if not exists opening_time timestamptz default now();
alter table public.business_suite_pos_opening_entries add column if not exists status text default 'open';
alter table public.business_suite_pos_opening_entries add column if not exists notes text;
alter table public.business_suite_pos_opening_entries add column if not exists cancellation_reason text;
alter table public.business_suite_pos_opening_entries add column if not exists cancelled_at timestamptz;
alter table public.business_suite_pos_opening_entries add column if not exists cancelled_by uuid;
alter table public.business_suite_pos_opening_entries add column if not exists created_at timestamptz default now();
alter table public.business_suite_pos_opening_balances add column if not exists opening_entry_id uuid;
alter table public.business_suite_pos_opening_balances add column if not exists payment_method varchar(30);
alter table public.business_suite_pos_opening_balances add column if not exists opening_amount numeric(15,2) default '0';
alter table public.business_suite_pos_closing_entries add column if not exists entry_number varchar(30);
alter table public.business_suite_pos_closing_entries add column if not exists opening_entry_id uuid;
alter table public.business_suite_pos_closing_entries add column if not exists pos_profile_id uuid;
alter table public.business_suite_pos_closing_entries add column if not exists user_id uuid;
alter table public.business_suite_pos_closing_entries add column if not exists opening_time timestamptz;
alter table public.business_suite_pos_closing_entries add column if not exists closing_time timestamptz default now();
alter table public.business_suite_pos_closing_entries add column if not exists total_sales numeric(15,2) default '0';
alter table public.business_suite_pos_closing_entries add column if not exists total_returns numeric(15,2) default '0';
alter table public.business_suite_pos_closing_entries add column if not exists net_sales numeric(15,2) default '0';
alter table public.business_suite_pos_closing_entries add column if not exists total_transactions integer default 0;
alter table public.business_suite_pos_closing_entries add column if not exists status text default 'draft';
alter table public.business_suite_pos_closing_entries add column if not exists submitted_at timestamptz;
alter table public.business_suite_pos_closing_entries add column if not exists submitted_by uuid;
alter table public.business_suite_pos_closing_entries add column if not exists notes text;
alter table public.business_suite_pos_closing_entries add column if not exists cancellation_reason text;
alter table public.business_suite_pos_closing_entries add column if not exists cancelled_at timestamptz;
alter table public.business_suite_pos_closing_entries add column if not exists cancelled_by uuid;
alter table public.business_suite_pos_closing_entries add column if not exists created_at timestamptz default now();
alter table public.business_suite_pos_closing_reconciliation add column if not exists closing_entry_id uuid;
alter table public.business_suite_pos_closing_reconciliation add column if not exists payment_method varchar(30);
alter table public.business_suite_pos_closing_reconciliation add column if not exists opening_amount numeric(15,2) default '0';
alter table public.business_suite_pos_closing_reconciliation add column if not exists expected_amount numeric(15,2) default '0';
alter table public.business_suite_pos_closing_reconciliation add column if not exists actual_amount numeric(15,2) default '0';
alter table public.business_suite_loyalty_programs add column if not exists name varchar(100);
alter table public.business_suite_loyalty_programs add column if not exists collection_factor numeric(10,4) default '1';
alter table public.business_suite_loyalty_programs add column if not exists conversion_factor numeric(10,4) default '0.01';
alter table public.business_suite_loyalty_programs add column if not exists min_redemption_points integer default 100;
alter table public.business_suite_loyalty_programs add column if not exists points_expire boolean default false;
alter table public.business_suite_loyalty_programs add column if not exists expiry_days integer default 365;
alter table public.business_suite_loyalty_programs add column if not exists status varchar(20) default 'active';
alter table public.business_suite_loyalty_programs add column if not exists created_at timestamptz default now();
alter table public.business_suite_loyalty_programs add column if not exists updated_at timestamptz default now();
alter table public.business_suite_customers add column if not exists name varchar(255);
alter table public.business_suite_customers add column if not exists first_name varchar(100);
alter table public.business_suite_customers add column if not exists last_name varchar(100);
alter table public.business_suite_customers add column if not exists company_name varchar(255);
alter table public.business_suite_customers add column if not exists email varchar(255);
alter table public.business_suite_customers add column if not exists phone varchar(50);
alter table public.business_suite_customers add column if not exists mobile_phone varchar(50);
alter table public.business_suite_customers add column if not exists alternate_phone varchar(50);
alter table public.business_suite_customers add column if not exists address text;
alter table public.business_suite_customers add column if not exists address_line_1 varchar(255);
alter table public.business_suite_customers add column if not exists address_line_2 varchar(255);
alter table public.business_suite_customers add column if not exists city varchar(100);
alter table public.business_suite_customers add column if not exists state varchar(100);
alter table public.business_suite_customers add column if not exists postal_code varchar(20);
alter table public.business_suite_customers add column if not exists country varchar(100);
alter table public.business_suite_customers add column if not exists use_same_billing_address boolean default true;
alter table public.business_suite_customers add column if not exists billing_address_line_1 varchar(255);
alter table public.business_suite_customers add column if not exists billing_address_line_2 varchar(255);
alter table public.business_suite_customers add column if not exists billing_city varchar(100);
alter table public.business_suite_customers add column if not exists billing_state varchar(100);
alter table public.business_suite_customers add column if not exists billing_postal_code varchar(20);
alter table public.business_suite_customers add column if not exists billing_country varchar(100);
alter table public.business_suite_customers add column if not exists tax_id varchar(50);
alter table public.business_suite_customers add column if not exists tax_exempt boolean default false;
alter table public.business_suite_customers add column if not exists business_type text default 'individual';
alter table public.business_suite_customers add column if not exists balance numeric(12,2) default '0';
alter table public.business_suite_customers add column if not exists credit_limit numeric(12,2);
alter table public.business_suite_customers add column if not exists payment_terms varchar(50);
alter table public.business_suite_customers add column if not exists payment_terms_template_id uuid;
alter table public.business_suite_customers add column if not exists default_payment_method varchar(50);
alter table public.business_suite_customers add column if not exists customer_type text default 'retail';
alter table public.business_suite_customers add column if not exists referral_source varchar(100);
alter table public.business_suite_customers add column if not exists marketing_opt_in boolean default false;
alter table public.business_suite_customers add column if not exists birthday date;
alter table public.business_suite_customers add column if not exists notes text;
alter table public.business_suite_customers add column if not exists special_instructions text;
alter table public.business_suite_customers add column if not exists driver_license_number varchar(50);
alter table public.business_suite_customers add column if not exists loyalty_tier text default 'bronze';
alter table public.business_suite_customers add column if not exists loyalty_points integer default 0;
alter table public.business_suite_customers add column if not exists created_at timestamptz default now();
alter table public.business_suite_customers add column if not exists updated_at timestamptz default now();
alter table public.business_suite_customer_credit_transactions add column if not exists customer_id uuid;
alter table public.business_suite_customer_credit_transactions add column if not exists type varchar(20);
alter table public.business_suite_customer_credit_transactions add column if not exists amount numeric(12,2);
alter table public.business_suite_customer_credit_transactions add column if not exists balance_after numeric(12,2);
alter table public.business_suite_customer_credit_transactions add column if not exists reference_type varchar(50);
alter table public.business_suite_customer_credit_transactions add column if not exists reference_id uuid;
alter table public.business_suite_customer_credit_transactions add column if not exists notes text;
alter table public.business_suite_customer_credit_transactions add column if not exists created_by uuid;
alter table public.business_suite_customer_credit_transactions add column if not exists created_at timestamptz default now();
create table if not exists public.business_suite_vehicle_makes (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null,
  country varchar(100),
  is_active boolean default true not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
create table if not exists public.business_suite_vehicle_models (
  id uuid primary key default gen_random_uuid(),
  make_id uuid not null,
  name varchar(100) not null,
  is_active boolean default true not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
create table if not exists public.business_suite_vehicle_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  body_type text not null,
  description text,
  wheel_count integer default 4 not null,
  is_system_default boolean default false not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_vehicle_type_diagram_views (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade,
  vehicle_type_id uuid not null,
  view_name varchar(50) default 'top' not null,
  image_url text,
  image_width integer,
  image_height integer,
  sort_order integer default 0 not null
);
create table if not exists public.business_suite_vehicles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  customer_id uuid,
  vehicle_type_id uuid,
  make varchar(100) not null,
  model varchar(100) not null,
  year integer,
  vin varchar(50),
  license_plate varchar(20),
  color varchar(50),
  current_mileage integer,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_vehicle_ownership_history (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  vehicle_id uuid,
  customer_id uuid,
  previous_customer_id uuid,
  vehicle_plate varchar(20),
  vehicle_description varchar(255),
  customer_name varchar(255),
  previous_customer_name varchar(255),
  changed_at timestamptz default now() not null,
  changed_by uuid,
  changed_by_name varchar(255),
  notes text
);
create table if not exists public.business_suite_vehicle_inventory (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  vin varchar(50),
  stock_no varchar(50),
  make_id uuid,
  model_id uuid,
  year integer,
  trim varchar(100),
  exterior_color varchar(50),
  interior_color varchar(50),
  mileage integer,
  condition varchar(20) default 'new',
  body_type varchar(50),
  engine_type varchar(50),
  transmission varchar(50),
  fuel_type varchar(50),
  drivetrain varchar(50),
  purchase_price numeric(12,2),
  asking_price numeric(12,2),
  minimum_price numeric(12,2),
  status varchar(20) default 'available',
  warehouse_id uuid,
  location varchar(100),
  description text,
  features jsonb default '[]'::jsonb,
  photos jsonb default '[]'::jsonb,
  purchased_from varchar(255),
  purchase_date date,
  sold_date date,
  sold_price numeric(12,2),
  sale_id uuid,
  is_active boolean default true not null,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  source varchar(20) default 'direct',
  landed_cost numeric(14,2),
  total_expenses numeric(14,2) default '0',
  registration_no varchar(50),
  engine_capacity_cc integer,
  engine_power_kw numeric(8,2)
);
create table if not exists public.business_suite_test_drives (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  vehicle_inventory_id uuid not null,
  customer_id uuid,
  customer_name varchar(255),
  customer_phone varchar(50),
  customer_email varchar(255),
  scheduled_date date not null,
  scheduled_time varchar(10),
  duration_minutes integer default 30,
  status varchar(20) default 'scheduled',
  salesperson_id uuid,
  notes text,
  feedback text,
  cancellation_reason text,
  cancelled_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_trade_in_vehicles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  sale_id uuid,
  make varchar(100),
  model varchar(100),
  year integer,
  vin varchar(50),
  mileage integer,
  condition varchar(20),
  color varchar(50),
  appraisal_value numeric(12,2),
  trade_in_allowance numeric(12,2),
  condition_notes text,
  status varchar(20) default 'pending',
  added_to_inventory_id uuid,
  appraised_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_financing_options (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  lender_name varchar(100) not null,
  contact_info varchar(255),
  loan_type varchar(50),
  min_amount numeric(12,2),
  max_amount numeric(12,2),
  min_term_months integer,
  max_term_months integer,
  interest_rate_min numeric(5,2),
  interest_rate_max numeric(5,2),
  is_active boolean default true not null,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_vehicle_sale_details (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  sale_id uuid not null,
  vehicle_inventory_id uuid not null,
  trade_in_vehicle_id uuid,
  trade_in_allowance numeric(12,2),
  financing_option_id uuid,
  down_payment numeric(12,2),
  finance_amount numeric(12,2),
  loan_term_months integer,
  interest_rate numeric(5,2),
  monthly_payment numeric(12,2),
  warranty_type varchar(50),
  warranty_months integer,
  warranty_mileage integer,
  warranty_price numeric(12,2),
  salesperson_id uuid,
  commission_amount numeric(12,2),
  delivery_date date,
  delivery_notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_vehicle_warranties (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  sale_id uuid not null,
  vehicle_inventory_id uuid not null,
  warranty_type varchar(50),
  provider varchar(255),
  policy_number varchar(100),
  start_date date,
  end_date date,
  mileage_limit integer,
  coverage_details text,
  price numeric(12,2),
  status varchar(20) default 'active',
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_dealers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  code varchar(50) not null,
  type varchar(20) default 'authorized',
  contact_person varchar(255),
  email varchar(255),
  phone varchar(50),
  address text,
  warehouse_id uuid,
  territory varchar(255),
  commission_rate numeric(5,2),
  credit_limit numeric(14,2),
  current_balance numeric(14,2) default '0',
  payment_term_days integer default 30,
  status varchar(20) default 'active',
  contract_start_date date,
  contract_end_date date,
  notes text,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_vehicle_imports (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  vehicle_inventory_id uuid,
  import_no varchar(50) not null,
  supplier_id uuid,
  purchase_order_id uuid,
  fob_value numeric(14,2),
  freight_cost numeric(14,2),
  insurance_cost numeric(14,2),
  cif_value numeric(14,2),
  cif_currency varchar(3) default 'USD',
  exchange_rate numeric(12,6),
  cif_value_lkr numeric(14,2),
  customs_import_duty numeric(14,2),
  customs_import_duty_rate numeric(5,2),
  surcharge numeric(14,2),
  surcharge_rate numeric(5,2),
  excise_duty numeric(14,2),
  excise_duty_rate numeric(7,2),
  luxury_tax numeric(14,2),
  luxury_tax_rate numeric(5,2),
  vat_amount numeric(14,2),
  vat_rate numeric(5,2),
  pal_charge numeric(14,2),
  cess_fee numeric(14,2),
  total_taxes numeric(14,2),
  total_landed_cost numeric(14,2),
  hs_code varchar(20),
  engine_capacity_cc integer,
  engine_power_kw numeric(8,2),
  import_country varchar(100),
  year_of_manufacture integer,
  bill_of_lading_no varchar(100),
  lc_no varchar(100),
  customs_declaration_no varchar(100),
  port_of_entry varchar(100),
  arrival_date date,
  clearance_date date,
  registration_no varchar(50),
  status varchar(20) default 'pending',
  notes text,
  additional_costs numeric(14,2),
  additional_costs_breakdown jsonb default '[]'::jsonb,
  documents jsonb default '[]'::jsonb,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_dealer_allocations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  dealer_id uuid not null,
  vehicle_inventory_id uuid not null,
  allocated_at timestamptz default now() not null,
  allocated_by uuid,
  returned_at timestamptz,
  returned_by uuid,
  return_reason text,
  status varchar(20) default 'allocated',
  stock_transfer_id uuid,
  asking_price numeric(12,2),
  minimum_price numeric(12,2),
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_vehicle_expenses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  vehicle_inventory_id uuid not null,
  category varchar(50) not null,
  description varchar(255),
  amount numeric(12,2) not null,
  vendor_name varchar(255),
  supplier_id uuid,
  receipt_no varchar(100),
  expense_date date,
  is_capitalized boolean default true not null,
  gl_posted boolean default false not null,
  journal_entry_id uuid,
  notes text,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_dealership_inspections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  vehicle_inventory_id uuid,
  type varchar(20) not null,
  inspected_by uuid,
  inspection_date date,
  overall_rating varchar(20),
  checklist jsonb default '[]'::jsonb,
  photos jsonb default '[]'::jsonb,
  mileage_at_inspection integer,
  notes text,
  status varchar(20) default 'draft',
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_dealer_payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  dealer_id uuid not null,
  payment_no varchar(50) not null,
  type varchar(20) not null,
  direction varchar(10) not null,
  amount numeric(14,2) not null,
  payment_method varchar(20),
  reference_no varchar(100),
  vehicle_inventory_id uuid,
  dealer_allocation_id uuid,
  sale_id uuid,
  balance_before numeric(14,2),
  balance_after numeric(14,2),
  gl_posted boolean default false not null,
  journal_entry_id uuid,
  payment_date date,
  due_date date,
  status varchar(20) default 'pending',
  cancellation_reason text,
  cancelled_at timestamptz,
  notes text,
  created_by uuid,
  confirmed_by uuid,
  confirmed_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_vehicle_documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  vehicle_inventory_id uuid,
  vehicle_import_id uuid,
  dealer_id uuid,
  document_type varchar(50) not null,
  name varchar(255) not null,
  description text,
  file_url varchar(500),
  file_type varchar(50),
  file_size integer,
  issue_date date,
  expiry_date date,
  is_expired boolean default false not null,
  alert_before_days integer default 30,
  document_no varchar(100),
  issued_by varchar(255),
  status varchar(20) default 'valid',
  uploaded_by uuid,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
alter table public.business_suite_categories add column if not exists name varchar(255);
alter table public.business_suite_categories add column if not exists parent_id uuid;
alter table public.business_suite_categories add column if not exists is_active boolean default true;
alter table public.business_suite_categories add column if not exists created_at timestamptz default now();
alter table public.business_suite_items add column if not exists sku varchar(100);
alter table public.business_suite_items add column if not exists barcode varchar(100);
alter table public.business_suite_items add column if not exists oem_part_number varchar(100);
alter table public.business_suite_items add column if not exists alternate_part_numbers jsonb;
alter table public.business_suite_items add column if not exists name varchar(255);
alter table public.business_suite_items add column if not exists description text;
alter table public.business_suite_items add column if not exists category_id uuid;
alter table public.business_suite_items add column if not exists brand varchar(100);
alter table public.business_suite_items add column if not exists condition text default 'new';
alter table public.business_suite_items add column if not exists cost_price numeric(12,2) default '0';
alter table public.business_suite_items add column if not exists selling_price numeric(12,2) default '0';
alter table public.business_suite_items add column if not exists valuation_rate numeric(12,2) default '0';
alter table public.business_suite_items add column if not exists core_charge numeric(12,2);
alter table public.business_suite_items add column if not exists track_stock boolean default true;
alter table public.business_suite_items add column if not exists track_batches boolean default false;
alter table public.business_suite_items add column if not exists track_serial_numbers boolean default false;
alter table public.business_suite_items add column if not exists unit varchar(50) default 'pcs';
alter table public.business_suite_items add column if not exists is_weighable boolean default false;
alter table public.business_suite_items add column if not exists supplier_id uuid;
alter table public.business_suite_items add column if not exists supplier_part_number varchar(100);
alter table public.business_suite_items add column if not exists lead_time_days integer;
alter table public.business_suite_items add column if not exists weight numeric(10,3);
alter table public.business_suite_items add column if not exists dimensions varchar(50);
alter table public.business_suite_items add column if not exists warranty_months integer;
alter table public.business_suite_items add column if not exists image_url text;
alter table public.business_suite_items add column if not exists image_size integer;
alter table public.business_suite_items add column if not exists superseded_by uuid;
alter table public.business_suite_items add column if not exists preparation_time integer;
alter table public.business_suite_items add column if not exists allergens jsonb;
alter table public.business_suite_items add column if not exists calories integer;
alter table public.business_suite_items add column if not exists is_vegetarian boolean default false;
alter table public.business_suite_items add column if not exists is_vegan boolean default false;
alter table public.business_suite_items add column if not exists is_gluten_free boolean default false;
alter table public.business_suite_items add column if not exists spice_level varchar(20);
alter table public.business_suite_items add column if not exists available_from time;
alter table public.business_suite_items add column if not exists available_to time;
alter table public.business_suite_items add column if not exists plu_code varchar(20);
alter table public.business_suite_items add column if not exists shelf_life_days integer;
alter table public.business_suite_items add column if not exists storage_temp varchar(20);
alter table public.business_suite_items add column if not exists expiry_date date;
alter table public.business_suite_items add column if not exists tax_inclusive boolean default false;
alter table public.business_suite_items add column if not exists tax_template_id uuid;
alter table public.business_suite_items add column if not exists is_gift_card boolean default false;
alter table public.business_suite_items add column if not exists is_active boolean default true;
alter table public.business_suite_items add column if not exists created_at timestamptz default now();
alter table public.business_suite_items add column if not exists updated_at timestamptz default now();
alter table public.business_suite_stock_movements add column if not exists warehouse_id uuid;
alter table public.business_suite_stock_movements add column if not exists item_id uuid;
alter table public.business_suite_stock_movements add column if not exists type text;
alter table public.business_suite_stock_movements add column if not exists quantity numeric(12,3);
alter table public.business_suite_stock_movements add column if not exists reference_type varchar(50);
alter table public.business_suite_stock_movements add column if not exists reference_id uuid;
alter table public.business_suite_stock_movements add column if not exists notes text;
alter table public.business_suite_stock_movements add column if not exists created_by uuid;
alter table public.business_suite_stock_movements add column if not exists cost_center_id uuid;
alter table public.business_suite_stock_movements add column if not exists created_at timestamptz default now();
create table if not exists public.business_suite_part_compatibility (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  item_id uuid not null,
  make_id uuid,
  model_id uuid,
  year_from integer,
  year_to integer
);
create table if not exists public.business_suite_service_type_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  description text,
  is_active boolean default true not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_service_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  group_id uuid,
  name varchar(255) not null,
  description text,
  default_hours numeric(6,2),
  default_rate numeric(12,2),
  is_active boolean default true not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_labor_guides (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  service_type_id uuid not null,
  make_id uuid,
  model_id uuid,
  year_from integer,
  year_to integer,
  hours numeric(6,2) not null
);
create table if not exists public.business_suite_work_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  order_no varchar(50) not null,
  customer_id uuid,
  vehicle_id uuid,
  warehouse_id uuid,
  customer_name varchar(255),
  vehicle_plate varchar(20),
  vehicle_description varchar(255),
  status text default 'draft' not null,
  priority varchar(20) default 'normal',
  odometer_in integer,
  customer_complaint text,
  diagnosis text,
  subtotal numeric(12,2) default '0' not null,
  tax_amount numeric(12,2) default '0' not null,
  tax_breakdown jsonb,
  total numeric(12,2) default '0' not null,
  sale_id uuid,
  assigned_to uuid,
  assigned_to_name varchar(255),
  created_by uuid,
  cancellation_reason text,
  cancelled_at timestamptz,
  cost_center_id uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_work_order_services (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  work_order_id uuid not null,
  service_type_id uuid,
  description text,
  hours numeric(6,2) not null,
  rate numeric(12,2) not null,
  amount numeric(12,2) not null,
  technician_id uuid
);
create table if not exists public.business_suite_work_order_parts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  work_order_id uuid not null,
  item_id uuid not null,
  quantity numeric(12,3) not null,
  unit_price numeric(12,2) not null,
  discount numeric(12,2) default '0' not null,
  total numeric(12,2) not null,
  core_charge numeric(12,2)
);
create table if not exists public.business_suite_work_order_assignment_history (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  work_order_id uuid not null,
  assigned_to uuid,
  previous_assigned_to uuid,
  assigned_to_name varchar(255),
  previous_assigned_to_name varchar(255),
  changed_by uuid,
  changed_by_name varchar(255),
  reason text,
  changed_at timestamptz default now() not null
);
create table if not exists public.business_suite_core_returns (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  work_order_id uuid,
  item_id uuid not null,
  customer_id uuid,
  deposit_amount numeric(12,2) not null,
  status text default 'pending' not null,
  returned_at timestamptz,
  cancellation_reason text,
  cancelled_at timestamptz,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_inspection_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade,
  vehicle_type_id uuid,
  name varchar(255) not null,
  description text,
  inspection_type text default 'check_in' not null,
  is_default boolean default false not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_inspection_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade,
  template_id uuid not null,
  name varchar(255) not null,
  sort_order integer default 0 not null
);
create table if not exists public.business_suite_inspection_checklist_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade,
  category_id uuid not null,
  item_name varchar(255) not null,
  item_type text default 'checkbox' not null,
  options jsonb default '[]',
  is_required boolean default false not null,
  sort_order integer default 0 not null
);
create table if not exists public.business_suite_vehicle_inspections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  work_order_id uuid not null,
  vehicle_id uuid not null,
  template_id uuid,
  inspection_type text default 'check_in' not null,
  status text default 'draft' not null,
  fuel_level integer,
  odometer_reading integer,
  inspected_by uuid,
  started_at timestamptz default now() not null,
  completed_at timestamptz,
  customer_signature text,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_inspection_responses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  inspection_id uuid not null,
  checklist_item_id uuid not null,
  response text,
  value text,
  notes text
);
create table if not exists public.business_suite_inspection_damage_marks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  inspection_id uuid not null,
  diagram_view_id uuid,
  position_x numeric(6,2) not null,
  position_y numeric(6,2) not null,
  damage_type text not null,
  severity text default 'minor' not null,
  description text,
  is_pre_existing boolean default false not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_inspection_photos (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  inspection_id uuid not null,
  damage_mark_id uuid,
  response_id uuid,
  photo_url varchar(500) not null,
  caption text,
  file_id uuid,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_appointments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  customer_id uuid,
  vehicle_id uuid,
  service_type_id uuid,
  customer_name varchar(255),
  vehicle_plate varchar(20),
  vehicle_description varchar(255),
  service_name varchar(255),
  scheduled_date date not null,
  scheduled_time time not null,
  duration_minutes integer default 60,
  status text default 'scheduled' not null,
  notes text,
  work_order_id uuid,
  cancellation_reason text,
  cancelled_at timestamptz,
  recurrence_pattern text default 'none',
  recurrence_end_date date,
  parent_appointment_id uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_insurance_companies (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  short_name varchar(50),
  phone varchar(50),
  email varchar(255),
  claim_hotline varchar(50),
  is_partner_garage boolean default false not null,
  estimate_threshold numeric(12,2),
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_insurance_assessors (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  insurance_company_id uuid,
  name varchar(255) not null,
  phone varchar(50),
  email varchar(255),
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_insurance_estimates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  estimate_no varchar(50) not null,
  estimate_type text default 'insurance' not null,
  customer_id uuid,
  vehicle_id uuid,
  warehouse_id uuid,
  insurance_company_id uuid,
  policy_number varchar(100),
  claim_number varchar(100),
  assessor_id uuid,
  assessor_name varchar(255),
  assessor_phone varchar(50),
  assessor_email varchar(255),
  incident_date date,
  incident_description text,
  odometer_in integer,
  status text default 'draft' not null,
  revision_number integer default 1 not null,
  original_subtotal numeric(12,2) default '0' not null,
  original_tax_amount numeric(12,2) default '0' not null,
  original_total numeric(12,2) default '0' not null,
  approved_subtotal numeric(12,2) default '0' not null,
  approved_tax_amount numeric(12,2) default '0' not null,
  approved_total numeric(12,2) default '0' not null,
  tax_breakdown jsonb,
  tax_template_id uuid,
  insurance_remarks text,
  reviewed_at timestamptz,
  work_order_id uuid,
  work_order_ids text[] default '{}'::text[],
  created_by uuid,
  submitted_by uuid,
  submitted_at timestamptz,
  cancellation_reason text,
  cancelled_at timestamptz,
  hold_stock boolean default false not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_insurance_estimate_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  estimate_id uuid not null,
  item_type text not null,
  service_type_id uuid,
  description text,
  hours numeric(6,2),
  rate numeric(12,2),
  item_id uuid,
  part_name varchar(255),
  quantity numeric(12,3),
  unit_price numeric(12,2),
  original_amount numeric(12,2) not null,
  approved_amount numeric(12,2),
  status text default 'pending' not null,
  rejection_reason text,
  assessor_notes text,
  converted_to_work_order_id uuid,
  conversion_skipped_reason text,
  sort_order integer default 0 not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_insurance_estimate_revisions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  estimate_id uuid not null,
  revision_number integer not null,
  estimate_snapshot jsonb not null,
  items_snapshot jsonb not null,
  change_reason text,
  changed_by uuid,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_activity_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  user_id uuid,
  action text not null,
  entity_type varchar(50) not null,
  entity_id uuid,
  entity_name varchar(255),
  description text,
  metadata jsonb,
  ip_address varchar(45),
  user_agent text,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_document_comments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  document_type varchar(50) not null,
  document_id uuid not null,
  user_id uuid not null,
  content text not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_estimate_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  description text,
  items_template jsonb default '[]' not null,
  is_active boolean default true not null,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_insurance_estimate_attachments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  estimate_id uuid not null,
  file_name varchar(255) not null,
  file_type varchar(100) not null,
  file_size integer not null,
  file_path text not null,
  file_hash varchar(64),
  category varchar(50),
  description text,
  uploaded_by uuid,
  created_at timestamptz default now() not null
);
alter table public.business_suite_sales add column if not exists invoice_no varchar(50);
alter table public.business_suite_sales add column if not exists work_order_id uuid;
alter table public.business_suite_sales add column if not exists customer_id uuid;
alter table public.business_suite_sales add column if not exists vehicle_id uuid;
alter table public.business_suite_sales add column if not exists warehouse_id uuid;
alter table public.business_suite_sales add column if not exists pos_opening_entry_id uuid;
alter table public.business_suite_sales add column if not exists customer_name varchar(255);
alter table public.business_suite_sales add column if not exists vehicle_plate varchar(20);
alter table public.business_suite_sales add column if not exists vehicle_description varchar(255);
alter table public.business_suite_sales add column if not exists subtotal numeric(12,2) default '0';
alter table public.business_suite_sales add column if not exists discount_amount numeric(12,2) default '0';
alter table public.business_suite_sales add column if not exists discount_type text;
alter table public.business_suite_sales add column if not exists discount_reason text;
alter table public.business_suite_sales add column if not exists tax_amount numeric(12,2) default '0';
alter table public.business_suite_sales add column if not exists tax_breakdown jsonb;
alter table public.business_suite_sales add column if not exists total numeric(12,2) default '0';
alter table public.business_suite_sales add column if not exists paid_amount numeric(12,2) default '0';
alter table public.business_suite_sales add column if not exists payment_method text;
alter table public.business_suite_sales add column if not exists payment_terms_template_id uuid;
alter table public.business_suite_sales add column if not exists status text default 'pending';
alter table public.business_suite_sales add column if not exists is_return boolean default false;
alter table public.business_suite_sales add column if not exists return_against uuid;
alter table public.business_suite_sales add column if not exists notes text;
alter table public.business_suite_sales add column if not exists void_reason text;
alter table public.business_suite_sales add column if not exists voided_at timestamptz;
alter table public.business_suite_sales add column if not exists restaurant_order_id uuid;
alter table public.business_suite_sales add column if not exists sales_order_id uuid;
alter table public.business_suite_sales add column if not exists created_by uuid;
alter table public.business_suite_sales add column if not exists cost_center_id uuid;
alter table public.business_suite_sales add column if not exists created_at timestamptz default now();
alter table public.business_suite_sale_items add column if not exists sale_id uuid;
alter table public.business_suite_sale_items add column if not exists item_id uuid;
alter table public.business_suite_sale_items add column if not exists item_name varchar(255);
alter table public.business_suite_sale_items add column if not exists quantity numeric(12,3);
alter table public.business_suite_sale_items add column if not exists unit_price numeric(12,2);
alter table public.business_suite_sale_items add column if not exists discount numeric(12,2) default '0';
alter table public.business_suite_sale_items add column if not exists discount_type text;
alter table public.business_suite_sale_items add column if not exists tax numeric(12,2) default '0';
alter table public.business_suite_sale_items add column if not exists tax_amount numeric(15,2) default '0';
alter table public.business_suite_sale_items add column if not exists tax_rate numeric(5,2) default '0';
alter table public.business_suite_sale_items add column if not exists tax_template_id uuid;
alter table public.business_suite_sale_items add column if not exists tax_breakdown jsonb;
alter table public.business_suite_sale_items add column if not exists total numeric(12,2);
alter table public.business_suite_sale_items add column if not exists serial_number_ids jsonb;
alter table public.business_suite_payments add column if not exists sale_id uuid;
alter table public.business_suite_payments add column if not exists amount numeric(12,2);
alter table public.business_suite_payments add column if not exists method text;
alter table public.business_suite_payments add column if not exists reference varchar(255);
alter table public.business_suite_payments add column if not exists received_by uuid;
alter table public.business_suite_payments add column if not exists created_at timestamptz default now();
alter table public.business_suite_payments add column if not exists voided_at timestamptz;
alter table public.business_suite_payments add column if not exists voided_by uuid;
alter table public.business_suite_payments add column if not exists void_reason text;
alter table public.business_suite_refunds add column if not exists sale_id uuid;
alter table public.business_suite_refunds add column if not exists original_sale_id uuid;
alter table public.business_suite_refunds add column if not exists amount numeric(12,2);
alter table public.business_suite_refunds add column if not exists method varchar(50);
alter table public.business_suite_refunds add column if not exists processed_by uuid;
alter table public.business_suite_refunds add column if not exists reason text;
alter table public.business_suite_refunds add column if not exists created_at timestamptz default now();
alter table public.business_suite_held_sales add column if not exists hold_number varchar(20);
alter table public.business_suite_held_sales add column if not exists customer_id uuid;
alter table public.business_suite_held_sales add column if not exists vehicle_id uuid;
alter table public.business_suite_held_sales add column if not exists warehouse_id uuid;
alter table public.business_suite_held_sales add column if not exists customer_name varchar(255);
alter table public.business_suite_held_sales add column if not exists vehicle_plate varchar(20);
alter table public.business_suite_held_sales add column if not exists vehicle_description varchar(255);
alter table public.business_suite_held_sales add column if not exists cart_items jsonb;
alter table public.business_suite_held_sales add column if not exists subtotal numeric(12,2) default '0';
alter table public.business_suite_held_sales add column if not exists notes text;
alter table public.business_suite_held_sales add column if not exists held_by uuid;
alter table public.business_suite_held_sales add column if not exists created_at timestamptz default now();
alter table public.business_suite_held_sales add column if not exists expires_at timestamptz;
create table if not exists public.business_suite_table_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  combined_capacity integer default 0 not null,
  status varchar(50) default 'active' not null,
  server_id uuid,
  notes text,
  created_by uuid,
  created_at timestamptz default now() not null,
  disbanded_at timestamptz
);
create table if not exists public.business_suite_table_group_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  table_group_id uuid not null,
  table_id uuid not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(50) not null,
  area varchar(100),
  capacity integer default 4 not null,
  status text default 'available' not null,
  position_x integer,
  position_y integer,
  width integer,
  height integer,
  shape varchar(20) default 'rectangle',
  rotation integer default 0,
  is_active boolean default true not null,
  server_id uuid,
  current_order_id uuid,
  table_group_id uuid,
  occupied_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now()
);
create table if not exists public.business_suite_modifier_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  description text,
  min_selections integer default 0,
  max_selections integer,
  is_required boolean default false not null,
  is_active boolean default true not null,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create table if not exists public.business_suite_modifiers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  group_id uuid not null,
  name varchar(100) not null,
  description text,
  price numeric(12,2) default '0' not null,
  sku varchar(50),
  is_default boolean default false,
  is_active boolean default true not null,
  allergens text[],
  calories integer,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create table if not exists public.business_suite_modifier_group_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  modifier_group_id uuid not null,
  item_id uuid not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_restaurant_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  order_no varchar(50) not null,
  table_id uuid,
  customer_id uuid,
  order_type text default 'dine_in' not null,
  status varchar(50) default 'open' not null,
  customer_count integer default 1,
  subtotal numeric(12,2) default '0' not null,
  tax_amount numeric(12,2) default '0' not null,
  tax_breakdown jsonb,
  tip_amount numeric(12,2) default '0' not null,
  total numeric(12,2) default '0' not null,
  sale_id uuid,
  cancellation_reason text,
  cancelled_at timestamptz,
  delivery_address text,
  delivery_phone varchar(50),
  delivery_notes text,
  driver_name varchar(255),
  driver_phone varchar(50),
  estimated_delivery_time timestamptz,
  actual_delivery_time timestamptz,
  delivery_status text default 'pending',
  delivery_fee numeric(12,2) default '0',
  server_id uuid,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_restaurant_order_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  order_id uuid not null,
  item_id uuid,
  item_name varchar(255) not null,
  quantity integer not null,
  unit_price numeric(12,2) not null,
  modifiers jsonb default '[]',
  notes text,
  status varchar(50) default 'pending'
);
create table if not exists public.business_suite_kitchen_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  restaurant_order_id uuid not null,
  status text default 'pending' not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_kitchen_order_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  kitchen_order_id uuid not null,
  restaurant_order_item_id uuid not null,
  status text default 'pending' not null
);
create table if not exists public.business_suite_recipes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  item_id uuid,
  name varchar(255) not null,
  description text,
  yield_quantity numeric(12,2) default '1' not null,
  yield_unit varchar(50) default 'portion',
  preparation_time integer,
  instructions text,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  recipe_id uuid not null,
  ingredient_item_id uuid not null,
  quantity numeric(12,4) not null,
  unit varchar(50) default 'pcs' not null,
  waste_percentage numeric(5,2) default '0',
  notes text,
  sort_order integer default 0,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_waste_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  item_id uuid not null,
  quantity numeric(12,4) not null,
  unit varchar(50) default 'pcs' not null,
  reason varchar(100) not null,
  notes text,
  cost_amount numeric(12,2),
  recorded_by uuid,
  recorded_at timestamptz default now() not null
);
create table if not exists public.business_suite_reservations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  customer_id uuid,
  customer_name varchar(255),
  customer_phone varchar(50),
  customer_email varchar(255),
  table_id uuid,
  reservation_date date not null,
  reservation_time time not null,
  party_size integer default 2 not null,
  estimated_duration integer default 60,
  status text default 'pending' not null,
  notes text,
  special_requests text,
  source varchar(50) default 'walk_in',
  confirmation_code varchar(20),
  waitlist_position integer,
  estimated_seating_time timestamptz,
  reminder_sent_at timestamptz,
  confirmation_sent_at timestamptz,
  cancellation_reason text,
  cancelled_at timestamptz,
  restaurant_order_id uuid,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now()
);
alter table public.business_suite_layaways add column if not exists layaway_no varchar(50);
alter table public.business_suite_layaways add column if not exists customer_id uuid;
alter table public.business_suite_layaways add column if not exists subtotal numeric(12,2);
alter table public.business_suite_layaways add column if not exists tax_amount numeric(12,2) default '0';
alter table public.business_suite_layaways add column if not exists tax_breakdown jsonb;
alter table public.business_suite_layaways add column if not exists tax_template_id uuid;
alter table public.business_suite_layaways add column if not exists total numeric(12,2);
alter table public.business_suite_layaways add column if not exists deposit_amount numeric(12,2);
alter table public.business_suite_layaways add column if not exists paid_amount numeric(12,2) default '0';
alter table public.business_suite_layaways add column if not exists balance_due numeric(12,2);
alter table public.business_suite_layaways add column if not exists status text default 'active';
alter table public.business_suite_layaways add column if not exists due_date date;
alter table public.business_suite_layaways add column if not exists notes text;
alter table public.business_suite_layaways add column if not exists cancellation_reason text;
alter table public.business_suite_layaways add column if not exists cancelled_at timestamptz;
alter table public.business_suite_layaways add column if not exists created_by uuid;
alter table public.business_suite_layaways add column if not exists created_at timestamptz default now();
alter table public.business_suite_layaways add column if not exists updated_at timestamptz default now();
alter table public.business_suite_layaway_items add column if not exists layaway_id uuid;
alter table public.business_suite_layaway_items add column if not exists item_id uuid;
alter table public.business_suite_layaway_items add column if not exists item_name varchar(255);
alter table public.business_suite_layaway_items add column if not exists quantity numeric(12,3);
alter table public.business_suite_layaway_items add column if not exists unit_price numeric(12,2);
alter table public.business_suite_layaway_items add column if not exists tax_rate numeric(5,2) default '0';
alter table public.business_suite_layaway_items add column if not exists tax_amount numeric(15,2) default '0';
alter table public.business_suite_layaway_items add column if not exists tax_template_id uuid;
alter table public.business_suite_layaway_items add column if not exists tax_breakdown jsonb;
alter table public.business_suite_layaway_items add column if not exists total numeric(12,2);
alter table public.business_suite_layaway_payments add column if not exists layaway_id uuid;
alter table public.business_suite_layaway_payments add column if not exists amount numeric(12,2);
alter table public.business_suite_layaway_payments add column if not exists payment_method text;
alter table public.business_suite_layaway_payments add column if not exists reference varchar(255);
alter table public.business_suite_layaway_payments add column if not exists received_by uuid;
alter table public.business_suite_layaway_payments add column if not exists created_at timestamptz default now();
alter table public.business_suite_gift_cards add column if not exists card_number varchar(50);
alter table public.business_suite_gift_cards add column if not exists pin varchar(10);
alter table public.business_suite_gift_cards add column if not exists initial_balance numeric(12,2);
alter table public.business_suite_gift_cards add column if not exists current_balance numeric(12,2);
alter table public.business_suite_gift_cards add column if not exists status text default 'inactive';
alter table public.business_suite_gift_cards add column if not exists expiry_date date;
alter table public.business_suite_gift_cards add column if not exists issued_to uuid;
alter table public.business_suite_gift_cards add column if not exists created_by uuid;
alter table public.business_suite_gift_cards add column if not exists purchase_sale_id uuid;
alter table public.business_suite_gift_cards add column if not exists created_at timestamptz default now();
alter table public.business_suite_gift_card_transactions add column if not exists gift_card_id uuid;
alter table public.business_suite_gift_card_transactions add column if not exists type varchar(50);
alter table public.business_suite_gift_card_transactions add column if not exists amount numeric(12,2);
alter table public.business_suite_gift_card_transactions add column if not exists balance_after numeric(12,2);
alter table public.business_suite_gift_card_transactions add column if not exists sale_id uuid;
alter table public.business_suite_gift_card_transactions add column if not exists created_by uuid;
alter table public.business_suite_gift_card_transactions add column if not exists created_at timestamptz default now();
alter table public.business_suite_loyalty_tiers add column if not exists name varchar(100);
alter table public.business_suite_loyalty_tiers add column if not exists tier text;
alter table public.business_suite_loyalty_tiers add column if not exists min_points integer default 0;
alter table public.business_suite_loyalty_tiers add column if not exists earn_rate numeric(6,2);
alter table public.business_suite_loyalty_tiers add column if not exists redeem_rate numeric(6,2);
alter table public.business_suite_loyalty_tiers add column if not exists is_active boolean default true;
alter table public.business_suite_loyalty_transactions add column if not exists customer_id uuid;
alter table public.business_suite_loyalty_transactions add column if not exists type varchar(50);
alter table public.business_suite_loyalty_transactions add column if not exists points integer;
alter table public.business_suite_loyalty_transactions add column if not exists balance_after integer;
alter table public.business_suite_loyalty_transactions add column if not exists sale_id uuid;
alter table public.business_suite_loyalty_transactions add column if not exists notes text;
alter table public.business_suite_loyalty_transactions add column if not exists created_at timestamptz default now();
create table if not exists public.business_suite_commission_rates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  user_id uuid,
  service_type_id uuid,
  category_id uuid,
  rate numeric(6,2) not null,
  rate_type varchar(20) default 'percentage' not null,
  is_active boolean default true not null
);
create table if not exists public.business_suite_commissions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  user_id uuid not null,
  sale_id uuid,
  work_order_id uuid,
  item_name varchar(255),
  amount numeric(12,2) not null,
  rate numeric(6,2) not null,
  rate_type varchar(20) not null,
  commission_amount numeric(12,2) not null,
  status text default 'pending' not null,
  payout_id uuid,
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_commission_payouts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  payout_no varchar(50) not null,
  user_id uuid not null,
  period_start date,
  period_end date,
  total_amount numeric(12,2) not null,
  commissions_count integer not null,
  status text default 'draft' not null,
  payment_method varchar(50),
  payment_reference varchar(255),
  paid_at timestamptz,
  paid_by uuid,
  approved_by uuid,
  approved_at timestamptz,
  notes text,
  created_by uuid,
  created_at timestamptz default now() not null,
  salary_slip_id uuid
);
create table if not exists public.business_suite_employee_profiles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  user_id uuid not null,
  employee_code varchar(50),
  employment_type text default 'full_time' not null,
  employment_status text default 'active' not null,
  department varchar(100),
  designation varchar(100),
  hire_date date,
  confirmation_date date,
  termination_date date,
  base_salary numeric(12,2) default '0' not null,
  salary_frequency varchar(20) default 'monthly' not null,
  bank_name varchar(100),
  bank_branch varchar(100),
  bank_account_number varchar(50),
  bank_account_name varchar(100),
  bank_routing_number varchar(50),
  tax_id varchar(50),
  tax_id_type varchar(30),
  social_security_id varchar(50),
  social_security_id_type varchar(30),
  employer_contribution_id varchar(50),
  employer_contribution_id_type varchar(30),
  date_of_birth date,
  gender varchar(20),
  emergency_contact_name varchar(100),
  emergency_contact_phone varchar(50),
  address text,
  salary_structure_id uuid,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_salary_components (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  abbreviation varchar(20) not null,
  component_type text not null,
  formula_expression text,
  default_amount numeric(12,2),
  is_statutory boolean default false not null,
  is_flexible_benefit boolean default false not null,
  depends_on_payment_days boolean default true not null,
  do_not_include_in_total boolean default false not null,
  is_payable_by_employer boolean default false not null,
  expense_account_id uuid,
  payable_account_id uuid,
  description text,
  sort_order integer default 0 not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_salary_structures (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  description text,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_salary_structure_components (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  structure_id uuid not null,
  component_id uuid not null,
  override_formula text,
  override_amount numeric(12,2),
  sort_order integer default 0 not null,
  is_active boolean default true not null
);
create table if not exists public.business_suite_salary_slips (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  slip_no varchar(50) not null,
  employee_profile_id uuid not null,
  user_id uuid not null,
  employee_name varchar(255) not null,
  payroll_month integer not null,
  payroll_year integer not null,
  start_date date not null,
  end_date date not null,
  total_working_days numeric(5,1) default '30' not null,
  payment_days numeric(5,1) default '30' not null,
  base_salary numeric(12,2) not null,
  gross_pay numeric(12,2) default '0' not null,
  total_deductions numeric(12,2) default '0' not null,
  total_employer_contributions numeric(12,2) default '0' not null,
  net_pay numeric(12,2) default '0' not null,
  commission_payout_id uuid,
  commission_amount numeric(12,2) default '0' not null,
  advance_deduction numeric(12,2) default '0' not null,
  salary_structure_id uuid,
  salary_structure_name varchar(100),
  status text default 'draft' not null,
  submitted_at timestamptz,
  submitted_by uuid,
  cancelled_at timestamptz,
  cancelled_by uuid,
  cancellation_reason text,
  payment_method varchar(50),
  payment_reference varchar(255),
  paid_at timestamptz,
  journal_entry_id uuid,
  payroll_run_id uuid,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_salary_slip_components (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  salary_slip_id uuid not null,
  component_id uuid,
  component_name varchar(100) not null,
  component_type text not null,
  abbreviation varchar(20) not null,
  formula_used text,
  amount numeric(12,2) default '0' not null,
  is_statutory boolean default false not null,
  do_not_include_in_total boolean default false not null,
  is_payable_by_employer boolean default false not null,
  sort_order integer default 0 not null
);
create table if not exists public.business_suite_payroll_runs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  run_no varchar(50) not null,
  payroll_month integer not null,
  payroll_year integer not null,
  employment_types jsonb,
  departments jsonb,
  total_employees integer default 0 not null,
  total_gross_pay numeric(15,2) default '0' not null,
  total_deductions numeric(15,2) default '0' not null,
  total_employer_contributions numeric(15,2) default '0' not null,
  total_net_pay numeric(15,2) default '0' not null,
  total_commissions numeric(15,2) default '0' not null,
  status text default 'draft' not null,
  processed_at timestamptz,
  processed_by uuid,
  cancelled_at timestamptz,
  cancelled_by uuid,
  cancellation_reason text,
  journal_entry_id uuid,
  notes text,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_employee_advances (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  advance_no varchar(50) not null,
  employee_profile_id uuid not null,
  user_id uuid not null,
  employee_name varchar(255) not null,
  requested_amount numeric(12,2) not null,
  approved_amount numeric(12,2),
  disbursed_amount numeric(12,2),
  recovered_amount numeric(12,2) default '0' not null,
  balance_amount numeric(12,2) default '0' not null,
  recovery_method varchar(30) default 'salary_deduction' not null,
  recovery_installments integer,
  recovery_amount_per_installment numeric(12,2),
  purpose varchar(255),
  reason text,
  status text default 'draft' not null,
  requested_at timestamptz,
  approved_at timestamptz,
  approved_by uuid,
  approval_notes text,
  disbursed_at timestamptz,
  disbursed_by uuid,
  disbursement_method varchar(50),
  disbursement_reference varchar(255),
  cancelled_at timestamptz,
  cancelled_by uuid,
  cancellation_reason text,
  journal_entry_id uuid,
  notes text,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_advance_recovery_records (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  advance_id uuid not null,
  salary_slip_id uuid not null,
  amount numeric(12,2) not null,
  balance_after numeric(12,2) not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_module_access (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  module_key varchar(50) not null,
  role text not null,
  is_enabled boolean default true not null,
  updated_by uuid,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_custom_roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  slug varchar(50) not null,
  base_role text not null,
  description text,
  color varchar(7),
  is_active boolean default true not null,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_role_permission_overrides (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  role text,
  custom_role_id uuid,
  permission_key varchar(60) not null,
  is_granted boolean not null,
  updated_by uuid,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_day_end_sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  session_date date not null,
  opening_cash numeric(12,2) default '0' not null,
  closing_cash numeric(12,2),
  expected_cash numeric(12,2),
  difference numeric(12,2),
  total_sales numeric(12,2) default '0' not null,
  total_returns numeric(12,2) default '0' not null,
  status varchar(20) default 'open' not null,
  opened_by uuid,
  closed_by uuid,
  opened_at timestamptz default now() not null,
  closed_at timestamptz,
  notes text
);
alter table public.business_suite_suppliers add column if not exists name varchar(255);
alter table public.business_suite_suppliers add column if not exists email varchar(255);
alter table public.business_suite_suppliers add column if not exists phone varchar(50);
alter table public.business_suite_suppliers add column if not exists address text;
alter table public.business_suite_suppliers add column if not exists tax_id varchar(50);
alter table public.business_suite_suppliers add column if not exists balance numeric(12,2) default '0';
alter table public.business_suite_suppliers add column if not exists payment_terms_template_id uuid;
alter table public.business_suite_suppliers add column if not exists tax_inclusive boolean default false;
alter table public.business_suite_suppliers add column if not exists is_active boolean default true;
alter table public.business_suite_suppliers add column if not exists created_at timestamptz default now();
alter table public.business_suite_purchases add column if not exists purchase_no varchar(50);
alter table public.business_suite_purchases add column if not exists purchase_order_id uuid;
alter table public.business_suite_purchases add column if not exists supplier_id uuid;
alter table public.business_suite_purchases add column if not exists warehouse_id uuid;
alter table public.business_suite_purchases add column if not exists supplier_invoice_no varchar(100);
alter table public.business_suite_purchases add column if not exists supplier_bill_date date;
alter table public.business_suite_purchases add column if not exists payment_term varchar(20) default 'cash';
alter table public.business_suite_purchases add column if not exists payment_terms_template_id uuid;
alter table public.business_suite_purchases add column if not exists subtotal numeric(12,2) default '0';
alter table public.business_suite_purchases add column if not exists tax_amount numeric(12,2) default '0';
alter table public.business_suite_purchases add column if not exists tax_breakdown jsonb;
alter table public.business_suite_purchases add column if not exists tax_template_id uuid;
alter table public.business_suite_purchases add column if not exists total numeric(12,2) default '0';
alter table public.business_suite_purchases add column if not exists paid_amount numeric(12,2) default '0';
alter table public.business_suite_purchases add column if not exists status text default 'pending';
alter table public.business_suite_purchases add column if not exists is_return boolean default false;
alter table public.business_suite_purchases add column if not exists return_against uuid;
alter table public.business_suite_purchases add column if not exists return_reason varchar(50);
alter table public.business_suite_purchases add column if not exists notes text;
alter table public.business_suite_purchases add column if not exists tags text;
alter table public.business_suite_purchases add column if not exists cancellation_reason text;
alter table public.business_suite_purchases add column if not exists cancelled_at timestamptz;
alter table public.business_suite_purchases add column if not exists created_by uuid;
alter table public.business_suite_purchases add column if not exists cost_center_id uuid;
alter table public.business_suite_purchases add column if not exists created_at timestamptz default now();
alter table public.business_suite_purchases add column if not exists updated_at timestamptz default now();
alter table public.business_suite_purchase_items add column if not exists purchase_id uuid;
alter table public.business_suite_purchase_items add column if not exists item_id uuid;
alter table public.business_suite_purchase_items add column if not exists item_name varchar(255);
alter table public.business_suite_purchase_items add column if not exists quantity numeric(12,3);
alter table public.business_suite_purchase_items add column if not exists unit_price numeric(12,2);
alter table public.business_suite_purchase_items add column if not exists tax numeric(12,2) default '0';
alter table public.business_suite_purchase_items add column if not exists tax_rate numeric(5,2) default '0';
alter table public.business_suite_purchase_items add column if not exists tax_amount numeric(15,2) default '0';
alter table public.business_suite_purchase_items add column if not exists tax_template_id uuid;
alter table public.business_suite_purchase_items add column if not exists tax_breakdown jsonb;
alter table public.business_suite_purchase_items add column if not exists total numeric(12,2);
alter table public.business_suite_purchase_orders add column if not exists order_no varchar(50);
alter table public.business_suite_purchase_orders add column if not exists supplier_id uuid;
alter table public.business_suite_purchase_orders add column if not exists warehouse_id uuid;
alter table public.business_suite_purchase_orders add column if not exists expected_delivery_date date;
alter table public.business_suite_purchase_orders add column if not exists subtotal numeric(12,2) default '0';
alter table public.business_suite_purchase_orders add column if not exists tax_amount numeric(12,2) default '0';
alter table public.business_suite_purchase_orders add column if not exists tax_breakdown jsonb;
alter table public.business_suite_purchase_orders add column if not exists tax_template_id uuid;
alter table public.business_suite_purchase_orders add column if not exists total numeric(12,2) default '0';
alter table public.business_suite_purchase_orders add column if not exists status text default 'draft';
alter table public.business_suite_purchase_orders add column if not exists notes text;
alter table public.business_suite_purchase_orders add column if not exists tags text;
alter table public.business_suite_purchase_orders add column if not exists cancellation_reason text;
alter table public.business_suite_purchase_orders add column if not exists cancelled_at timestamptz;
alter table public.business_suite_purchase_orders add column if not exists created_by uuid;
alter table public.business_suite_purchase_orders add column if not exists approved_by uuid;
alter table public.business_suite_purchase_orders add column if not exists approved_at timestamptz;
alter table public.business_suite_purchase_orders add column if not exists created_at timestamptz default now();
alter table public.business_suite_purchase_orders add column if not exists updated_at timestamptz default now();
alter table public.business_suite_purchase_order_items add column if not exists purchase_order_id uuid;
alter table public.business_suite_purchase_order_items add column if not exists item_id uuid;
alter table public.business_suite_purchase_order_items add column if not exists item_name varchar(255);
alter table public.business_suite_purchase_order_items add column if not exists quantity numeric(12,3);
alter table public.business_suite_purchase_order_items add column if not exists received_quantity numeric(12,3) default '0';
alter table public.business_suite_purchase_order_items add column if not exists unit_price numeric(12,2);
alter table public.business_suite_purchase_order_items add column if not exists tax numeric(12,2) default '0';
alter table public.business_suite_purchase_order_items add column if not exists tax_rate numeric(5,2) default '0';
alter table public.business_suite_purchase_order_items add column if not exists tax_amount numeric(15,2) default '0';
alter table public.business_suite_purchase_order_items add column if not exists tax_template_id uuid;
alter table public.business_suite_purchase_order_items add column if not exists tax_breakdown jsonb;
alter table public.business_suite_purchase_order_items add column if not exists total numeric(12,2);
alter table public.business_suite_purchase_payments add column if not exists purchase_id uuid;
alter table public.business_suite_purchase_payments add column if not exists amount numeric(12,2);
alter table public.business_suite_purchase_payments add column if not exists payment_method text default 'cash';
alter table public.business_suite_purchase_payments add column if not exists payment_reference varchar(100);
alter table public.business_suite_purchase_payments add column if not exists notes text;
alter table public.business_suite_purchase_payments add column if not exists paid_at timestamptz default now();
alter table public.business_suite_purchase_payments add column if not exists created_by uuid;
alter table public.business_suite_purchase_payments add column if not exists created_at timestamptz default now();
create table if not exists public.business_suite_supplier_balance_audit (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  supplier_id uuid not null,
  type varchar(50) not null,
  amount numeric(12,2) not null,
  previous_balance numeric(12,2) not null,
  new_balance numeric(12,2) not null,
  reference_type varchar(50),
  reference_id uuid,
  notes text,
  created_by uuid,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_item_supplier_costs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  item_id uuid not null,
  supplier_id uuid not null,
  last_cost_price numeric(12,2) default '0' not null,
  last_purchase_date timestamptz,
  last_purchase_id uuid,
  total_purchased_qty numeric(12,3) default '0' not null,
  supplier_part_number varchar(100),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_item_cost_history (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  item_id uuid not null,
  supplier_id uuid,
  source text not null,
  previous_cost_price numeric(12,2) default '0' not null,
  new_cost_price numeric(12,2) default '0' not null,
  purchase_price numeric(12,2),
  quantity numeric(12,3),
  stock_before numeric(12,3),
  stock_after numeric(12,3),
  reference_id uuid,
  reference_no varchar(50),
  notes text,
  created_by uuid,
  created_at timestamptz default now() not null
);
alter table public.business_suite_purchase_receipts add column if not exists receipt_no varchar(50);
alter table public.business_suite_purchase_receipts add column if not exists purchase_order_id uuid;
alter table public.business_suite_purchase_receipts add column if not exists warehouse_id uuid;
alter table public.business_suite_purchase_receipts add column if not exists supplier_id uuid;
alter table public.business_suite_purchase_receipts add column if not exists receipt_date date;
alter table public.business_suite_purchase_receipts add column if not exists status text default 'draft';
alter table public.business_suite_purchase_receipts add column if not exists supplier_invoice_no varchar(100);
alter table public.business_suite_purchase_receipts add column if not exists supplier_bill_date date;
alter table public.business_suite_purchase_receipts add column if not exists notes text;
alter table public.business_suite_purchase_receipts add column if not exists received_by uuid;
alter table public.business_suite_purchase_receipts add column if not exists cancellation_reason text;
alter table public.business_suite_purchase_receipts add column if not exists cancelled_at timestamptz;
alter table public.business_suite_purchase_receipts add column if not exists created_at timestamptz default now();
alter table public.business_suite_purchase_receipts add column if not exists updated_at timestamptz default now();
alter table public.business_suite_purchase_receipt_items add column if not exists receipt_id uuid;
alter table public.business_suite_purchase_receipt_items add column if not exists purchase_order_item_id uuid;
alter table public.business_suite_purchase_receipt_items add column if not exists item_id uuid;
alter table public.business_suite_purchase_receipt_items add column if not exists item_name varchar(255);
alter table public.business_suite_purchase_receipt_items add column if not exists quantity_received numeric(12,3);
alter table public.business_suite_purchase_receipt_items add column if not exists quantity_accepted numeric(12,3);
alter table public.business_suite_purchase_receipt_items add column if not exists quantity_rejected numeric(12,3) default '0';
alter table public.business_suite_purchase_receipt_items add column if not exists rejection_reason text;
alter table public.business_suite_purchase_receipt_items add column if not exists notes text;
create table if not exists public.business_suite_stock_takes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  count_no varchar(50) not null,
  warehouse_id uuid not null,
  status text default 'draft' not null,
  count_type varchar(20) default 'full' not null,
  category_id uuid,
  notes text,
  created_by uuid,
  approved_by uuid,
  approved_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  total_items integer default 0 not null,
  items_counted integer default 0 not null,
  variance_count integer default 0 not null,
  total_variance_value numeric(12,2) default '0' not null,
  cancellation_reason text,
  cancelled_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_stock_take_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  stock_take_id uuid not null,
  item_id uuid not null,
  item_name varchar(255) not null,
  item_sku varchar(100),
  bin_location varchar(50),
  expected_quantity numeric(12,3) not null,
  counted_quantity numeric(12,3),
  variance numeric(12,3),
  variance_value numeric(12,2),
  cost_price numeric(12,2) default '0' not null,
  counted_by uuid,
  counted_at timestamptz,
  notes text
);
create table if not exists public.business_suite_item_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  item_id uuid not null,
  batch_number varchar(100) not null,
  warehouse_id uuid,
  manufacturing_date date,
  expiry_date date,
  initial_quantity numeric(12,3) not null,
  current_quantity numeric(12,3) not null,
  supplier_batch_number varchar(100),
  purchase_receipt_id uuid,
  supplier_id uuid,
  status text default 'active' not null,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
alter table public.business_suite_item_serial_numbers add column if not exists item_id uuid;
alter table public.business_suite_item_serial_numbers add column if not exists warehouse_id uuid;
alter table public.business_suite_item_serial_numbers add column if not exists serial_number varchar(255);
alter table public.business_suite_item_serial_numbers add column if not exists status text default 'available';
alter table public.business_suite_item_serial_numbers add column if not exists warranty_start_date date;
alter table public.business_suite_item_serial_numbers add column if not exists warranty_end_date date;
alter table public.business_suite_item_serial_numbers add column if not exists warranty_notes text;
alter table public.business_suite_item_serial_numbers add column if not exists notes text;
alter table public.business_suite_item_serial_numbers add column if not exists created_by uuid;
alter table public.business_suite_item_serial_numbers add column if not exists created_at timestamptz default now();
alter table public.business_suite_item_serial_numbers add column if not exists updated_at timestamptz default now();
alter table public.business_suite_serial_number_movements add column if not exists serial_number_id uuid;
alter table public.business_suite_serial_number_movements add column if not exists from_status text;
alter table public.business_suite_serial_number_movements add column if not exists to_status text;
alter table public.business_suite_serial_number_movements add column if not exists from_warehouse_id uuid;
alter table public.business_suite_serial_number_movements add column if not exists to_warehouse_id uuid;
alter table public.business_suite_serial_number_movements add column if not exists reference_type varchar(50);
alter table public.business_suite_serial_number_movements add column if not exists reference_id uuid;
alter table public.business_suite_serial_number_movements add column if not exists changed_by uuid;
alter table public.business_suite_serial_number_movements add column if not exists notes text;
alter table public.business_suite_serial_number_movements add column if not exists created_at timestamptz default now();
create table if not exists public.business_suite_purchase_requisitions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  requisition_no varchar(50) not null,
  status text default 'draft' not null,
  requested_by uuid,
  department varchar(100),
  cost_center_id uuid,
  required_by_date date,
  purpose text,
  notes text,
  estimated_total numeric(12,2) default '0' not null,
  approved_by uuid,
  approved_at timestamptz,
  approval_notes text,
  rejected_by uuid,
  rejected_at timestamptz,
  rejection_reason text,
  cancellation_reason text,
  cancelled_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_purchase_requisition_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  requisition_id uuid not null,
  item_id uuid,
  item_name varchar(255) not null,
  quantity numeric(12,3) not null,
  ordered_quantity numeric(12,3) default '0' not null,
  estimated_unit_price numeric(12,2) default '0' not null,
  estimated_total numeric(12,2) default '0' not null,
  preferred_supplier_id uuid,
  warehouse_id uuid,
  notes text
);
create table if not exists public.business_suite_supplier_quotations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  quotation_no varchar(50) not null,
  supplier_id uuid not null,
  requisition_id uuid,
  status text default 'draft' not null,
  valid_until date,
  delivery_days integer,
  payment_terms varchar(255),
  subtotal numeric(12,2) default '0' not null,
  tax_amount numeric(12,2) default '0' not null,
  tax_breakdown jsonb,
  tax_template_id uuid,
  total numeric(12,2) default '0' not null,
  supplier_reference varchar(100),
  notes text,
  converted_to_po_id uuid,
  cancellation_reason text,
  cancelled_at timestamptz,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_supplier_quotation_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  quotation_id uuid not null,
  item_id uuid,
  item_name varchar(255) not null,
  quantity numeric(12,3) not null,
  unit_price numeric(12,2) default '0' not null,
  tax numeric(12,2) default '0' not null,
  tax_rate numeric(5,2) default '0' not null,
  tax_amount numeric(15,2) default '0' not null,
  tax_template_id uuid,
  tax_breakdown jsonb,
  total numeric(12,2) default '0' not null,
  delivery_days integer,
  notes text
);
create table if not exists public.business_suite_settings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade,
  key varchar(100) not null,
  value text,
  type varchar(20) default 'string',
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_files (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  file_name varchar(255) not null,
  file_url text not null,
  file_size integer,
  file_type varchar(100),
  content_hash varchar(64),
  is_private boolean default false not null,
  is_folder boolean default false not null,
  folder_id uuid,
  attached_to_type varchar(50),
  attached_to_id uuid,
  attached_to_field varchar(50),
  thumbnail_url text,
  image_width integer,
  image_height integer,
  description text,
  category varchar(50),
  uploaded_by uuid,
  metadata jsonb,
  tags text[],
  processing_status varchar(20) default 'none',
  preview_url text,
  version_number integer default 1,
  latest_version_id uuid,
  original_file_id uuid,
  search_content text,
  is_starred boolean default false,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_file_versions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  file_id uuid not null,
  version_number integer not null,
  file_url text not null,
  file_size integer,
  content_hash varchar(64),
  change_description text,
  uploaded_by uuid,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_collections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  description text,
  color varchar(7),
  icon varchar(50),
  is_smart_collection boolean default false,
  filter_rules jsonb,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_collection_files (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null,
  file_id uuid not null,
  added_by uuid,
  added_at timestamptz default now() not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
alter table public.business_suite_file_audit_logs add column if not exists file_id uuid;
alter table public.business_suite_file_audit_logs add column if not exists user_id uuid;
alter table public.business_suite_file_audit_logs add column if not exists action varchar(50);
alter table public.business_suite_file_audit_logs add column if not exists file_name varchar(255);
alter table public.business_suite_file_audit_logs add column if not exists ip_address varchar(45);
alter table public.business_suite_file_audit_logs add column if not exists user_agent text;
alter table public.business_suite_file_audit_logs add column if not exists details jsonb;
alter table public.business_suite_file_audit_logs add column if not exists created_at timestamptz default now();
alter table public.business_suite_sms_settings add column if not exists provider varchar(50) default 'none';
alter table public.business_suite_sms_settings add column if not exists is_enabled boolean default false;
alter table public.business_suite_sms_settings add column if not exists websms_api_key varchar(255);
alter table public.business_suite_sms_settings add column if not exists websms_api_token varchar(255);
alter table public.business_suite_sms_settings add column if not exists websms_sender_id varchar(20);
alter table public.business_suite_sms_settings add column if not exists twilio_account_sid varchar(100);
alter table public.business_suite_sms_settings add column if not exists twilio_auth_token varchar(255);
alter table public.business_suite_sms_settings add column if not exists twilio_phone_number varchar(20);
alter table public.business_suite_sms_settings add column if not exists generic_api_url varchar(500);
alter table public.business_suite_sms_settings add column if not exists generic_method varchar(10) default 'POST';
alter table public.business_suite_sms_settings add column if not exists generic_headers jsonb default '{}';
alter table public.business_suite_sms_settings add column if not exists generic_body_template text;
alter table public.business_suite_sms_settings add column if not exists generic_auth_type varchar(20);
alter table public.business_suite_sms_settings add column if not exists generic_auth_value varchar(255);
alter table public.business_suite_sms_settings add column if not exists generic_message_param varchar(50) default 'text';
alter table public.business_suite_sms_settings add column if not exists generic_recipient_param varchar(50) default 'to';
alter table public.business_suite_sms_settings add column if not exists generic_static_params jsonb default '[]';
alter table public.business_suite_sms_settings add column if not exists daily_limit integer default 500;
alter table public.business_suite_sms_settings add column if not exists monthly_limit integer default 10000;
alter table public.business_suite_sms_settings add column if not exists created_at timestamptz default now();
alter table public.business_suite_sms_settings add column if not exists updated_at timestamptz default now();
create table if not exists public.business_suite_email_settings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  provider varchar(50) default 'none' not null,
  is_enabled boolean default false not null,
  from_name varchar(100),
  from_email varchar(255),
  reply_to_email varchar(255),
  smtp_host varchar(255),
  smtp_port integer default 587,
  smtp_secure boolean default true,
  smtp_user varchar(255),
  smtp_password varchar(255),
  sendgrid_api_key varchar(255),
  resend_api_key varchar(255),
  daily_limit integer default 500,
  monthly_limit integer default 10000,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
alter table public.business_suite_notification_templates add column if not exists name varchar(100);
alter table public.business_suite_notification_templates add column if not exists channel varchar(20);
alter table public.business_suite_notification_templates add column if not exists trigger_event varchar(100);
alter table public.business_suite_notification_templates add column if not exists is_auto_trigger boolean default false;
alter table public.business_suite_notification_templates add column if not exists sms_content text;
alter table public.business_suite_notification_templates add column if not exists email_subject varchar(255);
alter table public.business_suite_notification_templates add column if not exists email_body text;
alter table public.business_suite_notification_templates add column if not exists is_active boolean default true;
alter table public.business_suite_notification_templates add column if not exists created_by uuid;
alter table public.business_suite_notification_templates add column if not exists created_at timestamptz default now();
alter table public.business_suite_notification_templates add column if not exists updated_at timestamptz default now();
alter table public.business_suite_notification_logs add column if not exists channel varchar(20);
alter table public.business_suite_notification_logs add column if not exists status varchar(20) default 'pending';
alter table public.business_suite_notification_logs add column if not exists recipient_type varchar(50);
alter table public.business_suite_notification_logs add column if not exists recipient_id uuid;
alter table public.business_suite_notification_logs add column if not exists recipient_name varchar(255);
alter table public.business_suite_notification_logs add column if not exists recipient_contact varchar(255);
alter table public.business_suite_notification_logs add column if not exists template_id uuid;
alter table public.business_suite_notification_logs add column if not exists subject varchar(255);
alter table public.business_suite_notification_logs add column if not exists content text;
alter table public.business_suite_notification_logs add column if not exists entity_type varchar(50);
alter table public.business_suite_notification_logs add column if not exists entity_id uuid;
alter table public.business_suite_notification_logs add column if not exists entity_reference varchar(50);
alter table public.business_suite_notification_logs add column if not exists provider varchar(50);
alter table public.business_suite_notification_logs add column if not exists provider_message_id varchar(255);
alter table public.business_suite_notification_logs add column if not exists provider_response jsonb;
alter table public.business_suite_notification_logs add column if not exists error_message text;
alter table public.business_suite_notification_logs add column if not exists cost numeric(10,4) default '0';
alter table public.business_suite_notification_logs add column if not exists segments integer default 1;
alter table public.business_suite_notification_logs add column if not exists sent_by uuid;
alter table public.business_suite_notification_logs add column if not exists sent_at timestamptz;
alter table public.business_suite_notification_logs add column if not exists delivered_at timestamptz;
alter table public.business_suite_notification_logs add column if not exists created_at timestamptz default now();
alter table public.business_suite_notification_usage add column if not exists channel varchar(20);
alter table public.business_suite_notification_usage add column if not exists period_month date;
alter table public.business_suite_notification_usage add column if not exists sent_count integer default 0;
alter table public.business_suite_notification_usage add column if not exists failed_count integer default 0;
alter table public.business_suite_notification_usage add column if not exists total_cost numeric(10,2) default '0';
create table if not exists public.business_suite_workspace_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  user_id uuid not null,
  workspace_key varchar(50) not null,
  blocks jsonb not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_sales_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  order_no varchar(50) not null,
  customer_id uuid,
  vehicle_id uuid,
  warehouse_id uuid not null,
  customer_name varchar(255),
  vehicle_plate varchar(20),
  vehicle_description varchar(255),
  expected_delivery_date date,
  delivery_address text,
  subtotal numeric(12,2) default '0' not null,
  discount_amount numeric(12,2) default '0' not null,
  discount_type text,
  tax_amount numeric(12,2) default '0' not null,
  tax_breakdown jsonb,
  tax_template_id uuid,
  total numeric(12,2) default '0' not null,
  status text default 'draft' not null,
  notes text,
  cancellation_reason text,
  cancelled_at timestamptz,
  confirmed_at timestamptz,
  created_by uuid,
  confirmed_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_sales_order_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  sales_order_id uuid not null,
  item_id uuid,
  item_name varchar(255) not null,
  quantity numeric(12,3) not null,
  fulfilled_quantity numeric(12,3) default '0' not null,
  unit_price numeric(12,2) not null,
  discount numeric(12,2) default '0' not null,
  discount_type text,
  tax numeric(12,2) default '0' not null,
  tax_amount numeric(15,2) default '0' not null,
  tax_rate numeric(5,2) default '0' not null,
  tax_template_id uuid,
  tax_breakdown jsonb,
  total numeric(12,2) not null
);
create table if not exists public.business_suite_payhere_transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null,
  subscription_id uuid,
  pending_company_id uuid,
  order_id varchar(100) not null,
  payhere_payment_id varchar(100),
  amount numeric(12,2) not null,
  currency varchar(3) default 'LKR' not null,
  status text default 'pending' not null,
  payment_method varchar(50),
  description text,
  period_months integer default 1 not null,
  billing_cycle varchar(20) default 'monthly',
  status_code varchar(10),
  status_message text,
  md5sig varchar(100),
  card_holder_name varchar(255),
  card_no varchar(20),
  new_tier_id uuid,
  wallet_credit_applied numeric(12,2) default '0',
  paid_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
create table if not exists public.business_suite_exchange_rate_cache (
  id uuid primary key default gen_random_uuid(),
  base_currency varchar(3) default 'USD' not null,
  rates jsonb default '{}' not null,
  source varchar(50),
  fetched_at timestamptz default now() not null,
  expires_at timestamptz not null,
  tenant_id uuid references public.grobaltech_tenants(id) on delete cascade
);
alter table public.business_suite_fiscal_years add column if not exists name varchar(50);
alter table public.business_suite_fiscal_years add column if not exists start_date date;
alter table public.business_suite_fiscal_years add column if not exists end_date date;
alter table public.business_suite_fiscal_years add column if not exists is_closed boolean default false;
alter table public.business_suite_fiscal_years add column if not exists closed_at timestamptz;
alter table public.business_suite_fiscal_years add column if not exists closed_by uuid;
alter table public.business_suite_fiscal_years add column if not exists created_at timestamptz default now();
alter table public.business_suite_chart_of_accounts add column if not exists name varchar(255);
alter table public.business_suite_chart_of_accounts add column if not exists account_number varchar(20);
alter table public.business_suite_chart_of_accounts add column if not exists parent_id uuid;
alter table public.business_suite_chart_of_accounts add column if not exists root_type text;
alter table public.business_suite_chart_of_accounts add column if not exists account_type text;
alter table public.business_suite_chart_of_accounts add column if not exists is_group boolean default false;
alter table public.business_suite_chart_of_accounts add column if not exists currency varchar(3) default 'LKR';
alter table public.business_suite_chart_of_accounts add column if not exists balance numeric(15,2) default '0';
alter table public.business_suite_chart_of_accounts add column if not exists is_system_account boolean default false;
alter table public.business_suite_chart_of_accounts add column if not exists is_active boolean default true;
alter table public.business_suite_chart_of_accounts add column if not exists description text;
alter table public.business_suite_chart_of_accounts add column if not exists created_at timestamptz default now();
alter table public.business_suite_chart_of_accounts add column if not exists updated_at timestamptz default now();
alter table public.business_suite_gl_entries add column if not exists posting_date date;
alter table public.business_suite_gl_entries add column if not exists account_id uuid;
alter table public.business_suite_gl_entries add column if not exists debit numeric(15,2) default '0';
alter table public.business_suite_gl_entries add column if not exists credit numeric(15,2) default '0';
alter table public.business_suite_gl_entries add column if not exists party_type text;
alter table public.business_suite_gl_entries add column if not exists party_id uuid;
alter table public.business_suite_gl_entries add column if not exists cost_center_id uuid;
alter table public.business_suite_gl_entries add column if not exists voucher_type varchar(50);
alter table public.business_suite_gl_entries add column if not exists voucher_id uuid;
alter table public.business_suite_gl_entries add column if not exists voucher_number varchar(100);
alter table public.business_suite_gl_entries add column if not exists against_voucher_type varchar(50);
alter table public.business_suite_gl_entries add column if not exists against_voucher_id uuid;
alter table public.business_suite_gl_entries add column if not exists remarks text;
alter table public.business_suite_gl_entries add column if not exists is_opening boolean default false;
alter table public.business_suite_gl_entries add column if not exists fiscal_year_id uuid;
alter table public.business_suite_gl_entries add column if not exists created_at timestamptz default now();
alter table public.business_suite_accounting_settings add column if not exists default_receivable_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_payable_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_income_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_expense_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_cash_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_bank_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_tax_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_cogs_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_round_off_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_stock_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_write_off_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_advance_received_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_advance_paid_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists current_fiscal_year_id uuid;
alter table public.business_suite_accounting_settings add column if not exists auto_post_sales boolean default true;
alter table public.business_suite_accounting_settings add column if not exists auto_post_purchases boolean default true;
alter table public.business_suite_accounting_settings add column if not exists default_salary_payable_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_statutory_payable_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_salary_expense_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_employer_contribution_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_employee_advance_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_cost_center_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_stock_adjustment_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_wip_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_gift_card_liability_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_cash_over_short_account_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_tax_template_id uuid;
alter table public.business_suite_accounting_settings add column if not exists default_purchase_tax_template_id uuid;
alter table public.business_suite_accounting_settings add column if not exists created_at timestamptz default now();
alter table public.business_suite_accounting_settings add column if not exists updated_at timestamptz default now();
create table if not exists public.business_suite_journal_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  entry_number varchar(50) not null,
  entry_type text default 'journal' not null,
  posting_date date not null,
  total_debit numeric(15,2) default '0' not null,
  total_credit numeric(15,2) default '0' not null,
  status text default 'draft' not null,
  remarks text,
  fiscal_year_id uuid,
  cancelled_at timestamptz,
  cancelled_by uuid,
  cancellation_reason text,
  submitted_at timestamptz,
  submitted_by uuid,
  created_by uuid not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_journal_entry_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  journal_entry_id uuid not null,
  account_id uuid not null,
  debit numeric(15,2) default '0' not null,
  credit numeric(15,2) default '0' not null,
  party_type text,
  party_id uuid,
  cost_center_id uuid,
  remarks text
);
create table if not exists public.business_suite_recurring_journal_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  is_active boolean default true not null,
  entry_type varchar(50) default 'journal' not null,
  remarks text,
  recurrence_pattern varchar(20) default 'monthly' not null,
  start_date varchar(10) not null,
  end_date varchar(10),
  next_run_date varchar(10),
  items jsonb default '[]'::jsonb not null,
  last_generated_at timestamptz,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_payment_allocations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  payment_id uuid not null,
  payment_type varchar(50) not null,
  invoice_id uuid not null,
  invoice_type varchar(50) not null,
  allocated_amount numeric(15,2) not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_cost_centers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  parent_id uuid,
  is_group boolean default false not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_bank_accounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  account_name varchar(255) not null,
  bank_name varchar(255),
  account_number varchar(100),
  branch_code varchar(50),
  iban varchar(50),
  swift_code varchar(20),
  account_id uuid,
  is_default boolean default false not null,
  current_balance numeric(15,2) default '0' not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_bank_transactions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  bank_account_id uuid not null,
  transaction_date date not null,
  description text,
  reference_number varchar(255),
  debit numeric(15,2) default '0' not null,
  credit numeric(15,2) default '0' not null,
  status text default 'unmatched' not null,
  matched_voucher_type varchar(50),
  matched_voucher_id uuid,
  import_batch varchar(100),
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_budgets (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  fiscal_year_id uuid,
  cost_center_id uuid,
  status text default 'draft' not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_budget_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  budget_id uuid not null,
  account_id uuid not null,
  monthly_amount numeric(15,2) default '0' not null,
  annual_amount numeric(15,2) default '0' not null,
  control_action text default 'warn' not null
);
create table if not exists public.business_suite_tax_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(255) not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_tax_template_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  tax_template_id uuid not null,
  tax_name varchar(100) not null,
  rate numeric(5,2) not null,
  account_id uuid,
  included_in_price boolean default false not null
);
create table if not exists public.business_suite_period_closing_vouchers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  fiscal_year_id uuid not null,
  closing_date date not null,
  closing_account_id uuid not null,
  net_profit_loss numeric(15,2) default '0' not null,
  status text default 'draft' not null,
  submitted_at timestamptz,
  submitted_by uuid,
  created_at timestamptz default now() not null
);
alter table public.business_suite_modes_of_payment add column if not exists name varchar(100);
alter table public.business_suite_modes_of_payment add column if not exists type text default 'general';
alter table public.business_suite_modes_of_payment add column if not exists method_key varchar(30);
alter table public.business_suite_modes_of_payment add column if not exists default_account_id uuid;
alter table public.business_suite_modes_of_payment add column if not exists is_enabled boolean default true;
alter table public.business_suite_modes_of_payment add column if not exists sort_order integer default 0;
alter table public.business_suite_modes_of_payment add column if not exists created_at timestamptz default now();
alter table public.business_suite_modes_of_payment add column if not exists updated_at timestamptz default now();
create table if not exists public.business_suite_payment_terms (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  invoice_portion numeric(5,2) not null,
  due_date_based_on text default 'days_after_invoice' not null,
  credit_days integer default 0 not null,
  discount_type varchar(20),
  discount numeric(5,2),
  discount_validity_days integer,
  description text,
  is_active boolean default true not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_payment_terms_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_payment_terms_template_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  template_id uuid not null,
  payment_term_id uuid not null,
  sort_order integer default 0 not null
);
alter table public.business_suite_payment_schedules add column if not exists invoice_type varchar(20);
alter table public.business_suite_payment_schedules add column if not exists invoice_id uuid;
alter table public.business_suite_payment_schedules add column if not exists payment_term_id uuid;
alter table public.business_suite_payment_schedules add column if not exists due_date date;
alter table public.business_suite_payment_schedules add column if not exists invoice_portion numeric(5,2);
alter table public.business_suite_payment_schedules add column if not exists payment_amount numeric(15,2);
alter table public.business_suite_payment_schedules add column if not exists paid_amount numeric(15,2) default '0';
alter table public.business_suite_payment_schedules add column if not exists outstanding numeric(15,2);
alter table public.business_suite_payment_schedules add column if not exists discount_type varchar(20);
alter table public.business_suite_payment_schedules add column if not exists discount numeric(5,2);
alter table public.business_suite_payment_schedules add column if not exists discount_date date;
alter table public.business_suite_payment_schedules add column if not exists status text default 'unpaid';
alter table public.business_suite_payment_schedules add column if not exists created_at timestamptz default now();
alter table public.business_suite_payment_entries add column if not exists entry_number varchar(50);
alter table public.business_suite_payment_entries add column if not exists payment_type text;
alter table public.business_suite_payment_entries add column if not exists posting_date date;
alter table public.business_suite_payment_entries add column if not exists party_type text;
alter table public.business_suite_payment_entries add column if not exists party_id uuid;
alter table public.business_suite_payment_entries add column if not exists party_name varchar(255);
alter table public.business_suite_payment_entries add column if not exists paid_from_account_id uuid;
alter table public.business_suite_payment_entries add column if not exists paid_to_account_id uuid;
alter table public.business_suite_payment_entries add column if not exists mode_of_payment_id uuid;
alter table public.business_suite_payment_entries add column if not exists paid_amount numeric(15,2) default '0';
alter table public.business_suite_payment_entries add column if not exists received_amount numeric(15,2) default '0';
alter table public.business_suite_payment_entries add column if not exists total_allocated_amount numeric(15,2) default '0';
alter table public.business_suite_payment_entries add column if not exists unallocated_amount numeric(15,2) default '0';
alter table public.business_suite_payment_entries add column if not exists write_off_amount numeric(15,2) default '0';
alter table public.business_suite_payment_entries add column if not exists reference_no varchar(255);
alter table public.business_suite_payment_entries add column if not exists reference_date date;
alter table public.business_suite_payment_entries add column if not exists bank_account_id uuid;
alter table public.business_suite_payment_entries add column if not exists clearance_date date;
alter table public.business_suite_payment_entries add column if not exists status text default 'draft';
alter table public.business_suite_payment_entries add column if not exists remarks text;
alter table public.business_suite_payment_entries add column if not exists submitted_at timestamptz;
alter table public.business_suite_payment_entries add column if not exists submitted_by uuid;
alter table public.business_suite_payment_entries add column if not exists cancelled_at timestamptz;
alter table public.business_suite_payment_entries add column if not exists cancelled_by uuid;
alter table public.business_suite_payment_entries add column if not exists cancellation_reason text;
alter table public.business_suite_payment_entries add column if not exists created_by uuid;
alter table public.business_suite_payment_entries add column if not exists created_at timestamptz default now();
alter table public.business_suite_payment_entries add column if not exists updated_at timestamptz default now();
create table if not exists public.business_suite_payment_entry_references (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  payment_entry_id uuid,
  source_je_item_id uuid,
  reference_type varchar(50) not null,
  reference_id uuid not null,
  reference_number varchar(100),
  total_amount numeric(15,2) not null,
  outstanding_amount numeric(15,2) not null,
  allocated_amount numeric(15,2) not null,
  payment_schedule_id uuid,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_payment_entry_deductions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  payment_entry_id uuid not null,
  account_id uuid not null,
  cost_center_id uuid,
  amount numeric(15,2) not null,
  description text
);
alter table public.business_suite_payment_ledger add column if not exists posting_date date;
alter table public.business_suite_payment_ledger add column if not exists account_type text;
alter table public.business_suite_payment_ledger add column if not exists account_id uuid;
alter table public.business_suite_payment_ledger add column if not exists party_type text;
alter table public.business_suite_payment_ledger add column if not exists party_id uuid;
alter table public.business_suite_payment_ledger add column if not exists voucher_type varchar(50);
alter table public.business_suite_payment_ledger add column if not exists voucher_id uuid;
alter table public.business_suite_payment_ledger add column if not exists against_voucher_type varchar(50);
alter table public.business_suite_payment_ledger add column if not exists against_voucher_id uuid;
alter table public.business_suite_payment_ledger add column if not exists amount numeric(15,2);
alter table public.business_suite_payment_ledger add column if not exists due_date date;
alter table public.business_suite_payment_ledger add column if not exists created_at timestamptz default now();
create table if not exists public.business_suite_payment_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  request_number varchar(50) not null,
  request_type text not null,
  reference_type varchar(50) not null,
  reference_id uuid not null,
  party_type text not null,
  party_id uuid not null,
  amount numeric(15,2) not null,
  currency varchar(3) default 'LKR' not null,
  email_to varchar(255),
  subject varchar(255),
  message text,
  payment_url text,
  status text default 'draft' not null,
  mode_of_payment_id uuid,
  paid_at timestamptz,
  payment_entry_id uuid,
  created_by uuid not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_dunning_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  start_day integer not null,
  end_day integer not null,
  dunning_fee numeric(12,2) default '0' not null,
  interest_rate numeric(5,2) default '0' not null,
  body_text text,
  is_active boolean default true not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_dunnings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  dunning_number varchar(50) not null,
  dunning_type_id uuid not null,
  customer_id uuid not null,
  sale_id uuid not null,
  outstanding_amount numeric(15,2) not null,
  dunning_fee numeric(12,2) default '0' not null,
  dunning_interest numeric(12,2) default '0' not null,
  grand_total numeric(15,2) not null,
  status text default 'draft' not null,
  sent_at timestamptz,
  resolved_at timestamptz,
  created_by uuid not null,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_cancellation_reasons (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  document_type varchar(30) not null,
  reason text not null,
  is_active boolean default true not null,
  sort_order integer default 0,
  created_at timestamptz default now() not null
);
alter table public.business_suite_ai_error_logs add column if not exists level text default 'error';
alter table public.business_suite_ai_error_logs add column if not exists source varchar(255);
alter table public.business_suite_ai_error_logs add column if not exists message text;
alter table public.business_suite_ai_error_logs add column if not exists stack text;
alter table public.business_suite_ai_error_logs add column if not exists context jsonb;
alter table public.business_suite_ai_error_logs add column if not exists ai_analysis text;
alter table public.business_suite_ai_error_logs add column if not exists ai_suggestion text;
alter table public.business_suite_ai_error_logs add column if not exists group_hash varchar(64);
alter table public.business_suite_ai_error_logs add column if not exists resolved_at timestamptz;
alter table public.business_suite_ai_error_logs add column if not exists created_at timestamptz default now();
alter table public.business_suite_ai_error_logs add column if not exists reported_by_user_id uuid;
alter table public.business_suite_ai_error_logs add column if not exists user_description text;
alter table public.business_suite_ai_error_logs add column if not exists reported_url text;
alter table public.business_suite_ai_error_logs add column if not exists error_source varchar(20) default 'system';
alter table public.business_suite_ai_error_logs add column if not exists resolution_status varchar(20) default 'open';
alter table public.business_suite_ai_error_logs add column if not exists resolution_notes text;
alter table public.business_suite_ai_error_logs add column if not exists error_fingerprint varchar(64);
alter table public.business_suite_ai_error_logs add column if not exists occurrence_count integer default 1;
alter table public.business_suite_ai_error_logs add column if not exists last_occurred_at timestamptz;
alter table public.business_suite_ai_error_logs add column if not exists user_agent text;
alter table public.business_suite_ai_error_logs add column if not exists browser_info jsonb;
alter table public.business_suite_ai_alerts add column if not exists type text;
alter table public.business_suite_ai_alerts add column if not exists severity text default 'medium';
alter table public.business_suite_ai_alerts add column if not exists title varchar(255);
alter table public.business_suite_ai_alerts add column if not exists message text;
alter table public.business_suite_ai_alerts add column if not exists entity_type varchar(50);
alter table public.business_suite_ai_alerts add column if not exists entity_id uuid;
alter table public.business_suite_ai_alerts add column if not exists metadata jsonb;
alter table public.business_suite_ai_alerts add column if not exists read_at timestamptz;
alter table public.business_suite_ai_alerts add column if not exists dismissed_at timestamptz;
alter table public.business_suite_ai_alerts add column if not exists created_at timestamptz default now();
create table if not exists public.business_suite_ai_chat_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  user_id uuid not null,
  role varchar(20) not null,
  content text not null,
  tools_used jsonb,
  metadata jsonb,
  created_at timestamptz default now() not null
);
create table if not exists public.business_suite_letter_heads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  is_default boolean default false not null,
  header_html text,
  footer_html text,
  header_image text,
  footer_image text,
  header_height integer default 60 not null,
  footer_height integer default 30 not null,
  alignment text default 'center' not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_print_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  document_type varchar(50) not null,
  letter_head_id uuid,
  paper_size varchar(20) default 'a4' not null,
  orientation varchar(10) default 'portrait' not null,
  margins jsonb,
  show_logo boolean default true not null,
  show_header boolean default true not null,
  show_footer boolean default true not null,
  custom_css text,
  header_fields jsonb,
  body_fields jsonb,
  footer_fields jsonb,
  is_default boolean default false not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_label_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  description text,
  width_mm numeric(6,2) not null,
  height_mm numeric(6,2) not null,
  label_shape varchar(30) default 'rectangle' not null,
  corner_radius real,
  elements jsonb default '[]'::jsonb not null,
  is_default boolean default false not null,
  is_active boolean default true not null,
  created_by uuid,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_saved_reports (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name varchar(100) not null,
  report_type varchar(50) not null,
  filters jsonb not null,
  columns jsonb,
  created_by uuid,
  is_public boolean default false not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.business_suite_setup_progress (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  step_index integer default 0 not null,
  data jsonb default '{}' not null,
  completed_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
do $$ declare t text; begin
 foreach t in array array[
 'business_suite_conversations','business_suite_messages','business_suite_staff_chat_conversations','business_suite_staff_chat_participants','business_suite_staff_chat_messages','business_suite_storage_alerts','business_suite_system_settings','business_suite_coupon_codes','business_suite_pos_profile_payment_methods','business_suite_pos_profile_users','business_suite_pos_profile_item_groups','business_suite_vehicle_makes','business_suite_vehicle_models','business_suite_vehicle_types','business_suite_vehicle_type_diagram_views','business_suite_vehicles','business_suite_vehicle_ownership_history','business_suite_vehicle_inventory','business_suite_test_drives','business_suite_trade_in_vehicles','business_suite_financing_options','business_suite_vehicle_sale_details','business_suite_vehicle_warranties','business_suite_dealers','business_suite_vehicle_imports','business_suite_dealer_allocations','business_suite_vehicle_expenses','business_suite_dealership_inspections','business_suite_dealer_payments','business_suite_vehicle_documents','business_suite_part_compatibility','business_suite_service_type_groups','business_suite_service_types','business_suite_labor_guides','business_suite_work_orders','business_suite_work_order_services','business_suite_work_order_parts','business_suite_work_order_assignment_history','business_suite_core_returns','business_suite_inspection_templates','business_suite_inspection_categories','business_suite_inspection_checklist_items','business_suite_vehicle_inspections','business_suite_inspection_responses','business_suite_inspection_damage_marks','business_suite_inspection_photos','business_suite_appointments','business_suite_insurance_companies','business_suite_insurance_assessors','business_suite_insurance_estimates','business_suite_insurance_estimate_items','business_suite_insurance_estimate_revisions','business_suite_activity_logs','business_suite_document_comments','business_suite_estimate_templates','business_suite_insurance_estimate_attachments','business_suite_table_groups','business_suite_table_group_members','business_suite_restaurant_tables','business_suite_modifier_groups','business_suite_modifiers','business_suite_modifier_group_items','business_suite_restaurant_orders','business_suite_restaurant_order_items','business_suite_kitchen_orders','business_suite_kitchen_order_items','business_suite_recipes','business_suite_recipe_ingredients','business_suite_waste_log','business_suite_reservations','business_suite_commission_rates','business_suite_commissions','business_suite_commission_payouts','business_suite_employee_profiles','business_suite_salary_components','business_suite_salary_structures','business_suite_salary_structure_components','business_suite_salary_slips','business_suite_salary_slip_components','business_suite_payroll_runs','business_suite_employee_advances','business_suite_advance_recovery_records','business_suite_module_access','business_suite_custom_roles','business_suite_role_permission_overrides','business_suite_day_end_sessions','business_suite_supplier_balance_audit','business_suite_item_supplier_costs','business_suite_item_cost_history','business_suite_stock_takes','business_suite_stock_take_items','business_suite_item_batches','business_suite_purchase_requisitions','business_suite_purchase_requisition_items','business_suite_supplier_quotations','business_suite_supplier_quotation_items','business_suite_settings','business_suite_files','business_suite_file_versions','business_suite_collections','business_suite_collection_files','business_suite_email_settings','business_suite_workspace_configs','business_suite_sales_orders','business_suite_sales_order_items','business_suite_payhere_transactions','business_suite_exchange_rate_cache','business_suite_journal_entries','business_suite_journal_entry_items','business_suite_recurring_journal_templates','business_suite_payment_allocations','business_suite_cost_centers','business_suite_bank_accounts','business_suite_bank_transactions','business_suite_budgets','business_suite_budget_items','business_suite_tax_templates','business_suite_tax_template_items','business_suite_period_closing_vouchers','business_suite_payment_terms','business_suite_payment_terms_templates','business_suite_payment_terms_template_items','business_suite_payment_entry_references','business_suite_payment_entry_deductions','business_suite_payment_requests','business_suite_dunning_types','business_suite_dunnings','business_suite_cancellation_reasons','business_suite_ai_chat_messages','business_suite_letter_heads','business_suite_print_templates','business_suite_label_templates','business_suite_saved_reports','business_suite_setup_progress'
 ] loop
   execute format('alter table public.%I enable row level security',t);
   if t in ('business_suite_employee_profiles','business_suite_salary_components','business_suite_salary_structures','business_suite_salary_structure_components','business_suite_salary_slips','business_suite_salary_slip_components','business_suite_payroll_runs','business_suite_employee_advances','business_suite_advance_recovery_records') then
     execute format('create policy %I on public.%I for select to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''accountant'']))',t||'_tenant_read',t);
     execute format('create policy %I on public.%I for insert to authenticated with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''accountant'']))',t||'_tenant_insert',t);
     execute format('create policy %I on public.%I for update to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''accountant''])) with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''accountant'']))',t||'_tenant_update',t);
     execute format('create policy %I on public.%I for delete to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'']))',t||'_tenant_delete',t);
   elsif t in ('business_suite_module_access','business_suite_custom_roles','business_suite_role_permission_overrides') then
     execute format('create policy %I on public.%I for select to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'']))',t||'_tenant_read',t);
     execute format('create policy %I on public.%I for insert to authenticated with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'']))',t||'_tenant_insert',t);
     execute format('create policy %I on public.%I for update to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin''])) with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'']))',t||'_tenant_update',t);
     execute format('create policy %I on public.%I for delete to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'']))',t||'_tenant_delete',t);
   else
     execute format('create policy %I on public.%I for select to authenticated using ((tenant_id is null) or private.has_business_suite_access(tenant_id))',t||'_tenant_read',t);
     execute format('create policy %I on public.%I for insert to authenticated with check (tenant_id is not null and private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''manager'',''supervisor'',''cashier'',''accountant'',''inventory_manager'']))',t||'_tenant_insert',t);
     execute format('create policy %I on public.%I for update to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''manager'',''supervisor'',''accountant'',''inventory_manager''])) with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''manager'',''supervisor'',''accountant'',''inventory_manager'']))',t||'_tenant_update',t);
     execute format('create policy %I on public.%I for delete to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'']))',t||'_tenant_delete',t);
   end if;
   execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 end loop;
end $$;
commit;