-- Smart ERP sales, POS, purchasing, receivables and customer-retention domain.
-- Extends the existing Grobaltech Business Suite foundation without duplicating platform identity.
begin;

-- Compatibility columns: retain current foundation fields and add source-equivalent fields.
alter table public.business_suite_sales
  add column if not exists invoice_no varchar(50),
  add column if not exists work_order_id uuid,
  add column if not exists vehicle_id uuid,
  add column if not exists warehouse_id uuid,
  add column if not exists pos_opening_entry_id uuid,
  add column if not exists discount_amount numeric(12,2) not null default 0,
  add column if not exists discount_type text,
  add column if not exists tax_amount numeric(12,2) not null default 0,
  add column if not exists tax_breakdown jsonb,
  add column if not exists total numeric(12,2),
  add column if not exists payment_method text,
  add column if not exists payment_terms_template_id uuid,
  add column if not exists is_return boolean not null default false,
  add column if not exists return_against uuid,
  add column if not exists void_reason text,
  add column if not exists voided_at timestamptz,
  add column if not exists cost_center_id uuid;

create unique index if not exists business_suite_sales_invoice_no_uq
  on public.business_suite_sales(tenant_id, invoice_no) where invoice_no is not null;

alter table public.business_suite_sale_items
  add column if not exists item_id uuid,
  add column if not exists discount numeric(12,2) not null default 0,
  add column if not exists discount_type text,
  add column if not exists tax numeric(12,2) not null default 0,
  add column if not exists total numeric(12,2);

alter table public.business_suite_purchases
  add column if not exists purchase_no varchar(50),
  add column if not exists purchase_order_id uuid,
  add column if not exists warehouse_id uuid,
  add column if not exists supplier_invoice_no varchar(100),
  add column if not exists supplier_bill_date date,
  add column if not exists payment_term varchar(20) default 'cash',
  add column if not exists payment_terms_template_id uuid,
  add column if not exists tax_amount numeric(12,2) not null default 0,
  add column if not exists tax_breakdown jsonb,
  add column if not exists tax_template_id uuid,
  add column if not exists total numeric(12,2),
  add column if not exists is_return boolean not null default false,
  add column if not exists return_against uuid,
  add column if not exists return_reason varchar(50),
  add column if not exists notes text,
  add column if not exists tags text,
  add column if not exists cancellation_reason text,
  add column if not exists cancelled_at timestamptz,
  add column if not exists created_by uuid references auth.users(id),
  add column if not exists cost_center_id uuid;
create unique index if not exists business_suite_purchases_purchase_no_uq
  on public.business_suite_purchases(tenant_id,purchase_no) where purchase_no is not null;

create table if not exists public.business_suite_payments (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 sale_id uuid not null, amount numeric(12,2) not null check(amount>0), method text not null,
 reference varchar(255), received_by uuid references auth.users(id), voided_at timestamptz,
 voided_by uuid references auth.users(id), void_reason text, created_at timestamptz not null default now(),
 foreign key(tenant_id,sale_id) references public.business_suite_sales(tenant_id,id) on delete restrict
);
create index if not exists bs_payments_sale_idx on public.business_suite_payments(tenant_id,sale_id,created_at desc);

create table if not exists public.business_suite_refunds (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 sale_id uuid not null, original_sale_id uuid, amount numeric(12,2) not null check(amount>0),
 method varchar(50) not null, processed_by uuid references auth.users(id), reason text,
 created_at timestamptz not null default now(),
 foreign key(tenant_id,sale_id) references public.business_suite_sales(tenant_id,id) on delete restrict,
 foreign key(tenant_id,original_sale_id) references public.business_suite_sales(tenant_id,id) on delete restrict
);

create table if not exists public.business_suite_held_sales (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 hold_number varchar(20) not null, customer_id uuid, vehicle_id uuid, warehouse_id uuid,
 customer_name varchar(255), vehicle_plate varchar(20), vehicle_description varchar(255),
 cart_items jsonb not null, subtotal numeric(12,2) not null default 0, notes text,
 held_by uuid references auth.users(id), created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '24 hours'),
 unique(tenant_id,hold_number),
 foreign key(tenant_id,customer_id) references public.business_suite_customers(tenant_id,id) on delete restrict,
 foreign key(tenant_id,warehouse_id) references public.business_suite_warehouses(tenant_id,id) on delete restrict
);

create table if not exists public.business_suite_purchase_items (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 purchase_id uuid not null, item_id uuid, item_name varchar(255) not null,
 quantity numeric(12,3) not null check(quantity>0), unit_price numeric(12,2) not null,
 tax numeric(12,2) not null default 0, tax_rate numeric(5,2) not null default 0,
 tax_amount numeric(15,2) not null default 0, tax_template_id uuid, tax_breakdown jsonb,
 total numeric(12,2) not null,
 foreign key(tenant_id,purchase_id) references public.business_suite_purchases(tenant_id,id) on delete cascade,
 foreign key(tenant_id,item_id) references public.business_suite_items(tenant_id,id) on delete restrict
);
create unique index if not exists business_suite_purchases_tenant_id_id_uq on public.business_suite_purchases(tenant_id,id);

create table if not exists public.business_suite_purchase_orders (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 order_no varchar(50) not null, supplier_id uuid not null, warehouse_id uuid not null,
 expected_delivery_date date, subtotal numeric(12,2) not null default 0, tax_amount numeric(12,2) not null default 0,
 tax_breakdown jsonb, tax_template_id uuid, total numeric(12,2) not null default 0,
 status text not null default 'draft' check(status in ('draft','submitted','confirmed','invoice_created','cancelled')),
 notes text, tags text, cancellation_reason text, cancelled_at timestamptz,
 created_by uuid references auth.users(id), approved_by uuid references auth.users(id), approved_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(tenant_id,id), unique(tenant_id,order_no),
 foreign key(tenant_id,supplier_id) references public.business_suite_suppliers(tenant_id,id) on delete restrict,
 foreign key(tenant_id,warehouse_id) references public.business_suite_warehouses(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_purchase_order_items (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 purchase_order_id uuid not null, item_id uuid, item_name varchar(255) not null,
 quantity numeric(12,3) not null check(quantity>0), received_quantity numeric(12,3) not null default 0,
 unit_price numeric(12,2) not null, tax numeric(12,2) not null default 0, tax_rate numeric(5,2) not null default 0,
 tax_amount numeric(15,2) not null default 0, tax_template_id uuid, tax_breakdown jsonb, total numeric(12,2) not null,
 foreign key(tenant_id,purchase_order_id) references public.business_suite_purchase_orders(tenant_id,id) on delete cascade,
 foreign key(tenant_id,item_id) references public.business_suite_items(tenant_id,id) on delete restrict,
 check(received_quantity>=0 and received_quantity<=quantity)
);
create table if not exists public.business_suite_purchase_payments (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 purchase_id uuid not null, amount numeric(12,2) not null check(amount>0), payment_method text not null default 'cash',
 payment_reference varchar(100), notes text, paid_at timestamptz not null default now(),
 created_by uuid references auth.users(id), created_at timestamptz not null default now(),
 foreign key(tenant_id,purchase_id) references public.business_suite_purchases(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_purchase_receipts (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 receipt_no varchar(50) not null, purchase_order_id uuid, warehouse_id uuid, supplier_id uuid,
 receipt_date date not null, status text not null default 'draft' check(status in ('draft','received','cancelled')),
 supplier_invoice_no varchar(100), supplier_bill_date date, notes text,
 received_by uuid references auth.users(id), cancellation_reason text, cancelled_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(tenant_id,id), unique(tenant_id,receipt_no),
 foreign key(tenant_id,purchase_order_id) references public.business_suite_purchase_orders(tenant_id,id) on delete restrict,
 foreign key(tenant_id,warehouse_id) references public.business_suite_warehouses(tenant_id,id) on delete restrict,
 foreign key(tenant_id,supplier_id) references public.business_suite_suppliers(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_purchase_receipt_items (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 receipt_id uuid not null, purchase_order_item_id uuid, item_id uuid, item_name varchar(255) not null,
 quantity_received numeric(12,3) not null, quantity_accepted numeric(12,3) not null,
 quantity_rejected numeric(12,3) not null default 0, rejection_reason text, notes text,
 foreign key(tenant_id,receipt_id) references public.business_suite_purchase_receipts(tenant_id,id) on delete cascade,
 foreign key(tenant_id,item_id) references public.business_suite_items(tenant_id,id) on delete restrict,
 check(quantity_received>=0 and quantity_accepted>=0 and quantity_rejected>=0 and quantity_accepted+quantity_rejected<=quantity_received)
);

create table if not exists public.business_suite_layaways (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 layaway_no varchar(50) not null, customer_id uuid not null, subtotal numeric(12,2) not null,
 tax_amount numeric(12,2) not null default 0, tax_breakdown jsonb, tax_template_id uuid,
 total numeric(12,2) not null, deposit_amount numeric(12,2) not null, paid_amount numeric(12,2) not null default 0,
 balance_due numeric(12,2) not null, status text not null default 'active' check(status in ('active','completed','cancelled','expired')),
 due_date date, notes text, cancellation_reason text, cancelled_at timestamptz,
 created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(tenant_id,id), unique(tenant_id,layaway_no),
 foreign key(tenant_id,customer_id) references public.business_suite_customers(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_layaway_items (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 layaway_id uuid not null, item_id uuid, item_name varchar(255) not null, quantity numeric(12,3) not null,
 unit_price numeric(12,2) not null, tax_rate numeric(5,2) not null default 0, tax_amount numeric(15,2) not null default 0,
 tax_template_id uuid, tax_breakdown jsonb, total numeric(12,2) not null,
 foreign key(tenant_id,layaway_id) references public.business_suite_layaways(tenant_id,id) on delete cascade,
 foreign key(tenant_id,item_id) references public.business_suite_items(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_layaway_payments (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 layaway_id uuid not null, amount numeric(12,2) not null check(amount>0), payment_method text not null,
 reference varchar(255), received_by uuid references auth.users(id), created_at timestamptz not null default now(),
 foreign key(tenant_id,layaway_id) references public.business_suite_layaways(tenant_id,id) on delete restrict
);

create table if not exists public.business_suite_gift_cards (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 card_number varchar(50) not null, pin_hash text, initial_balance numeric(12,2) not null,
 current_balance numeric(12,2) not null, status text not null default 'inactive' check(status in ('inactive','active','redeemed','expired','cancelled')),
 expiry_date date, issued_to uuid, created_by uuid references auth.users(id), purchase_sale_id uuid,
 created_at timestamptz not null default now(), unique(tenant_id,id), unique(tenant_id,card_number),
 foreign key(tenant_id,issued_to) references public.business_suite_customers(tenant_id,id) on delete restrict,
 foreign key(tenant_id,purchase_sale_id) references public.business_suite_sales(tenant_id,id) on delete restrict,
 check(initial_balance>=0 and current_balance>=0 and current_balance<=initial_balance)
);
create table if not exists public.business_suite_gift_card_transactions (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 gift_card_id uuid not null, type varchar(50) not null, amount numeric(12,2) not null,
 balance_after numeric(12,2) not null, sale_id uuid, created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 foreign key(tenant_id,gift_card_id) references public.business_suite_gift_cards(tenant_id,id) on delete restrict,
 foreign key(tenant_id,sale_id) references public.business_suite_sales(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_loyalty_programs (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 name varchar(100) not null, collection_factor numeric(10,4) not null default 1,
 conversion_factor numeric(10,4) not null default 0.01, min_redemption_points integer not null default 100,
 points_expire boolean not null default false, expiry_days integer not null default 365,
 status varchar(20) not null default 'active', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.business_suite_loyalty_tiers (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 name varchar(100) not null, tier text not null, min_points integer not null default 0,
 earn_rate numeric(6,2) not null, redeem_rate numeric(6,2) not null, is_active boolean not null default true,
 unique(tenant_id,tier)
);
create table if not exists public.business_suite_loyalty_transactions (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 customer_id uuid not null, type varchar(50) not null, points integer not null,
 balance_after integer not null, sale_id uuid, notes text, created_at timestamptz not null default now(),
 foreign key(tenant_id,customer_id) references public.business_suite_customers(tenant_id,id) on delete restrict,
 foreign key(tenant_id,sale_id) references public.business_suite_sales(tenant_id,id) on delete restrict
);

-- POS profiles and shift opening/closing records.
create table if not exists public.business_suite_pos_profiles (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 name varchar(100) not null, code varchar(20), is_default boolean not null default false,
 warehouse_id uuid, default_customer_id uuid, apply_discount_on varchar(20) not null default 'grand_total',
 allow_rate_change boolean not null default true, allow_discount_change boolean not null default true,
 max_discount_percent numeric(5,2) not null default 100, allow_negative_stock boolean not null default false,
 validate_stock_on_save boolean not null default true, hide_unavailable_items boolean not null default true,
 auto_add_item_to_cart boolean not null default false, print_receipt_on_complete boolean not null default false,
 skip_print_preview boolean not null default false, receipt_print_format varchar(20) not null default '80mm',
 show_logo_on_receipt boolean not null default true, receipt_header text, receipt_footer text,
 default_payment_method varchar(30) not null default 'cash', allow_credit_sale boolean not null default true,
 cost_center_id uuid, status varchar(20) not null default 'active',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(tenant_id,id),
 foreign key(tenant_id,warehouse_id) references public.business_suite_warehouses(tenant_id,id) on delete restrict,
 foreign key(tenant_id,default_customer_id) references public.business_suite_customers(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_pos_opening_entries (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 entry_number varchar(30) not null, pos_profile_id uuid not null, user_id uuid not null references auth.users(id),
 warehouse_id uuid not null, opening_time timestamptz not null default now(), status text not null default 'open',
 notes text, cancellation_reason text, cancelled_at timestamptz, cancelled_by uuid references auth.users(id),
 created_at timestamptz not null default now(), unique(tenant_id,id), unique(tenant_id,entry_number),
 foreign key(tenant_id,pos_profile_id) references public.business_suite_pos_profiles(tenant_id,id) on delete restrict,
 foreign key(tenant_id,warehouse_id) references public.business_suite_warehouses(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_pos_opening_balances (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 opening_entry_id uuid not null, payment_method varchar(30) not null, opening_amount numeric(15,2) not null default 0,
 foreign key(tenant_id,opening_entry_id) references public.business_suite_pos_opening_entries(tenant_id,id) on delete cascade
);
create table if not exists public.business_suite_pos_closing_entries (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 entry_number varchar(30) not null, opening_entry_id uuid not null, pos_profile_id uuid not null,
 user_id uuid not null references auth.users(id), opening_time timestamptz not null, closing_time timestamptz not null default now(),
 total_sales numeric(15,2) not null default 0, total_returns numeric(15,2) not null default 0,
 net_sales numeric(15,2) not null default 0, total_transactions integer not null default 0,
 status text not null default 'draft', submitted_at timestamptz, submitted_by uuid references auth.users(id),
 notes text, cancellation_reason text, cancelled_at timestamptz, cancelled_by uuid references auth.users(id),
 created_at timestamptz not null default now(), unique(tenant_id,id), unique(tenant_id,entry_number),
 foreign key(tenant_id,opening_entry_id) references public.business_suite_pos_opening_entries(tenant_id,id) on delete restrict,
 foreign key(tenant_id,pos_profile_id) references public.business_suite_pos_profiles(tenant_id,id) on delete restrict
);
create table if not exists public.business_suite_pos_closing_reconciliation (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 closing_entry_id uuid not null, payment_method varchar(30) not null,
 opening_amount numeric(15,2) not null default 0, expected_amount numeric(15,2) not null default 0,
 actual_amount numeric(15,2) not null default 0,
 foreign key(tenant_id,closing_entry_id) references public.business_suite_pos_closing_entries(tenant_id,id) on delete cascade
);

-- Common RLS: membership is checked in the same tenant for every record.
do $$
declare t text;
begin
 foreach t in array array[
 'business_suite_payments','business_suite_refunds','business_suite_held_sales',
 'business_suite_purchase_items','business_suite_purchase_orders','business_suite_purchase_order_items',
 'business_suite_purchase_payments','business_suite_purchase_receipts','business_suite_purchase_receipt_items',
 'business_suite_layaways','business_suite_layaway_items','business_suite_layaway_payments',
 'business_suite_gift_cards','business_suite_gift_card_transactions','business_suite_loyalty_programs',
 'business_suite_loyalty_tiers','business_suite_loyalty_transactions','business_suite_pos_profiles',
 'business_suite_pos_opening_entries','business_suite_pos_opening_balances',
 'business_suite_pos_closing_entries','business_suite_pos_closing_reconciliation'
 ] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('create policy %I on public.%I for select to authenticated using (private.has_business_suite_access(tenant_id))',t||'_tenant_read',t);
   execute format('create policy %I on public.%I for insert to authenticated with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''manager'',''supervisor'',''cashier'',''accountant'',''inventory_manager'']))',t||'_tenant_insert',t);
   execute format('create policy %I on public.%I for update to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''manager'',''accountant'',''inventory_manager''])) with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''manager'',''accountant'',''inventory_manager'']))',t||'_tenant_update',t);
   execute format('create policy %I on public.%I for delete to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'']))',t||'_tenant_delete',t);
   execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 end loop;
end $$;

grant select,insert,update on public.business_suite_sales, public.business_suite_sale_items, public.business_suite_purchases to authenticated;
commit;
