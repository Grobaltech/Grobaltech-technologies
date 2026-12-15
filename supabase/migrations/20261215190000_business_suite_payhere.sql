create table if not exists public.business_suite_payhere_payments (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.grobaltech_tenants(id) on delete restrict,
 order_id text not null,
 amount numeric(14,2) not null check(amount>0),
 currency text not null default 'LKR',
 item_description text not null,
 customer_name text not null,
 customer_email text not null,
 customer_phone text not null,
 status text not null default 'pending' check(status in ('pending','success','cancelled','failed','charged_back')),
 payhere_payment_id text,
 payhere_method text,
 payhere_status_code text,
 payhere_status_message text,
 payhere_amount text,
 payhere_currency text,
 notification_payload jsonb,
 notified_at timestamptz,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(tenant_id,order_id)
);
create index if not exists bs_payhere_tenant_created_idx on public.business_suite_payhere_payments(tenant_id,created_at desc);
create index if not exists bs_payhere_status_idx on public.business_suite_payhere_payments(tenant_id,status);
alter table public.business_suite_payhere_payments enable row level security;
drop policy if exists "Business Suite PayHere payments read" on public.business_suite_payhere_payments;
create policy "Business Suite PayHere payments read" on public.business_suite_payhere_payments for select to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant','cashier']));
