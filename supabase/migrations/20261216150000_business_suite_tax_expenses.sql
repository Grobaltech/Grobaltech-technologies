-- Documented tax expense register: tax treatment is reviewed, never assumed.
begin;
create table if not exists public.business_suite_tax_expenses (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 expense_date date not null,
 category_code text not null,
 description text not null,
 supplier_name text,
 supplier_tin text,
 currency_code text not null default 'UGX',
 gross_amount numeric(14,2) not null,
 vat_amount numeric(14,2) not null default 0,
 paye_amount numeric(14,2) not null default 0,
 nssf_amount numeric(14,2) not null default 0,
 withholding_tax_amount numeric(14,2) not null default 0,
 income_tax_treatment text not null default 'pending_review',
 deductible_amount numeric(14,2),
 input_vat_status text not null default 'pending_review',
 supporting_document_reference text,
 payment_status text not null default 'unpaid',
 created_by uuid references auth.users(id) on delete set null,
 approved_by uuid references auth.users(id) on delete set null,
 approved_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint business_suite_tax_expenses_category_check check(category_code in ('stock_purchases','rent','electricity','water','internet','payroll','transport','packaging','repairs','security','licenses','equipment','bank_charges','mobile_money_charges','bad_debts','stock_loss','other')),
 constraint business_suite_tax_expenses_income_treatment_check check(income_tax_treatment in ('pending_review','deductible','partially_deductible','non_deductible','capital_asset')),
 constraint business_suite_tax_expenses_input_vat_check check(input_vat_status in ('not_applicable','pending_review','eligible','ineligible','claimed','reversed')),
 constraint business_suite_tax_expenses_payment_check check(payment_status in ('unpaid','partially_paid','paid','void')),
 constraint business_suite_tax_expenses_amounts_check check(gross_amount>0 and vat_amount>=0 and vat_amount<=gross_amount and paye_amount>=0 and nssf_amount>=0 and withholding_tax_amount>=0 and (deductible_amount is null or deductible_amount>=0))
);
create index if not exists business_suite_tax_expenses_tenant_date_idx on public.business_suite_tax_expenses(tenant_id,expense_date desc);
alter table public.business_suite_tax_expenses enable row level security;
drop policy if exists business_suite_tax_expenses_read on public.business_suite_tax_expenses;
drop policy if exists business_suite_tax_expenses_insert on public.business_suite_tax_expenses;
drop policy if exists business_suite_tax_expenses_update on public.business_suite_tax_expenses;
drop policy if exists business_suite_tax_expenses_delete on public.business_suite_tax_expenses;
create policy business_suite_tax_expenses_read on public.business_suite_tax_expenses
 for select to authenticated using(private.has_business_suite_access(tenant_id));
create policy business_suite_tax_expenses_insert on public.business_suite_tax_expenses
 for insert to authenticated with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']::text[]));
create policy business_suite_tax_expenses_update on public.business_suite_tax_expenses
 for update to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']::text[]))
 with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']::text[]));
create policy business_suite_tax_expenses_delete on public.business_suite_tax_expenses
 for delete to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin']::text[]));
grant select,insert,update,delete on public.business_suite_tax_expenses to authenticated;
commit;