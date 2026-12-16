begin;
create table if not exists public.business_suite_tax_obligations (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 tax_type text not null,
 period_label text not null,
 period_start date not null,
 period_end date not null,
 due_date date not null,
 estimated_amount numeric(14,2) not null default 0,
 filed_amount numeric(14,2),
 paid_amount numeric(14,2) not null default 0,
 currency_code text not null default 'UGX',
 filing_status text not null default 'not_started',
 payment_status text not null default 'unpaid',
 filing_reference text,
 payment_reference text,
 notes text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint business_suite_tax_obligations_type_check check(tax_type in ('vat','income_tax','paye','withholding_tax','nssf','local_service_tax','other')),
 constraint business_suite_tax_obligations_period_check check(period_start<=period_end),
 constraint business_suite_tax_obligations_amounts_check check(estimated_amount>=0 and (filed_amount is null or filed_amount>=0) and paid_amount>=0),
 constraint business_suite_tax_obligations_filing_check check(filing_status in ('not_started','prepared','filed','overdue')),
 constraint business_suite_tax_obligations_payment_check check(payment_status in ('unpaid','partially_paid','paid'))
);
create unique index if not exists business_suite_tax_obligations_period_uq on public.business_suite_tax_obligations(tenant_id,tax_type,period_start,period_end);
create index if not exists business_suite_tax_obligations_due_idx on public.business_suite_tax_obligations(tenant_id,due_date,filing_status);
create table if not exists public.business_suite_tax_reserve_entries (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 reserve_date date not null,
 tax_type text not null,
 amount numeric(14,2) not null,
 currency_code text not null default 'UGX',
 reference text,
 notes text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 constraint business_suite_tax_reserves_type_check check(tax_type in ('vat','income_tax','paye','withholding_tax','nssf','other')),
 constraint business_suite_tax_reserves_amount_check check(amount>0)
);
create index if not exists business_suite_tax_reserves_tenant_date_idx on public.business_suite_tax_reserve_entries(tenant_id,reserve_date desc);
alter table public.business_suite_tax_obligations enable row level security;
alter table public.business_suite_tax_reserve_entries enable row level security;
drop policy if exists business_suite_tax_obligations_read on public.business_suite_tax_obligations;
drop policy if exists business_suite_tax_obligations_write on public.business_suite_tax_obligations;
drop policy if exists business_suite_tax_reserves_read on public.business_suite_tax_reserve_entries;
drop policy if exists business_suite_tax_reserves_write on public.business_suite_tax_reserve_entries;
create policy business_suite_tax_obligations_read on public.business_suite_tax_obligations for select to authenticated using(private.has_business_suite_access(tenant_id));
create policy business_suite_tax_obligations_write on public.business_suite_tax_obligations for all to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']::text[])) with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']::text[]));
create policy business_suite_tax_reserves_read on public.business_suite_tax_reserve_entries for select to authenticated using(private.has_business_suite_access(tenant_id));
create policy business_suite_tax_reserves_write on public.business_suite_tax_reserve_entries for all to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']::text[])) with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']::text[]));
grant select,insert,update,delete on public.business_suite_tax_obligations to authenticated;
grant select,insert,update,delete on public.business_suite_tax_reserve_entries to authenticated;
commit;