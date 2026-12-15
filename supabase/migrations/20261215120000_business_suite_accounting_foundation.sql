-- Business Suite accounting foundation.
-- Tenant-scoped ledger tables and atomic posting RPCs for the central Supabase project.
begin;

create table if not exists public.business_suite_fiscal_years (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name text not null,
  start_date date not null,
  end_date date not null,
  is_closed boolean not null default false,
  closed_at timestamptz,
  closed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, name),
  check (end_date >= start_date)
);

create table if not exists public.business_suite_chart_of_accounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name text not null,
  account_number text not null,
  parent_id uuid,
  root_type text not null check (root_type in ('asset','liability','income','expense','equity')),
  account_type text not null,
  is_group boolean not null default false,
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  balance numeric(15,2) not null default 0,
  is_system_account boolean not null default false,
  is_active boolean not null default true,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, account_number),
  foreign key (tenant_id, parent_id)
    references public.business_suite_chart_of_accounts(tenant_id, id) on delete restrict
);

create table if not exists public.business_suite_accounting_settings (
  tenant_id uuid primary key references public.grobaltech_tenants(id) on delete cascade,
  default_receivable_account_id uuid,
  default_payable_account_id uuid,
  default_income_account_id uuid,
  default_expense_account_id uuid,
  default_cash_account_id uuid,
  default_bank_account_id uuid,
  default_tax_account_id uuid,
  default_cogs_account_id uuid,
  default_round_off_account_id uuid,
  default_stock_account_id uuid,
  default_write_off_account_id uuid,
  default_advance_received_account_id uuid,
  default_advance_paid_account_id uuid,
  current_fiscal_year_id uuid,
  default_cost_center_id uuid,
  auto_post_sales boolean not null default true,
  auto_post_purchases boolean not null default true,
  default_salary_payable_account_id uuid,
  default_statutory_payable_account_id uuid,
  default_salary_expense_account_id uuid,
  default_employer_contribution_account_id uuid,
  default_employee_advance_account_id uuid,
  default_stock_adjustment_account_id uuid,
  default_wip_account_id uuid,
  default_gift_card_liability_account_id uuid,
  default_cash_over_short_account_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare c text;
begin
  foreach c in array array[
    'default_receivable_account_id','default_payable_account_id','default_income_account_id',
    'default_expense_account_id','default_cash_account_id','default_bank_account_id',
    'default_tax_account_id','default_cogs_account_id','default_round_off_account_id',
    'default_stock_account_id','default_write_off_account_id','default_advance_received_account_id',
    'default_advance_paid_account_id','default_salary_payable_account_id',
    'default_statutory_payable_account_id','default_salary_expense_account_id',
    'default_employer_contribution_account_id','default_employee_advance_account_id',
    'default_stock_adjustment_account_id','default_wip_account_id',
    'default_gift_card_liability_account_id','default_cash_over_short_account_id'
  ] loop
    execute format(
      'alter table public.business_suite_accounting_settings add constraint %I foreign key (tenant_id, %I) references public.business_suite_chart_of_accounts(tenant_id, id) on delete set null',
      'bs_accounting_settings_' || c || '_fk', c
    );
  end loop;
end $$;

alter table public.business_suite_accounting_settings
  add constraint business_suite_accounting_settings_fy_fk
  foreign key (tenant_id, current_fiscal_year_id)
  references public.business_suite_fiscal_years(tenant_id, id) on delete restrict;

create table if not exists public.business_suite_modes_of_payment (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  name text not null,
  method_key text,
  default_account_id uuid,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  foreign key (tenant_id, default_account_id)
    references public.business_suite_chart_of_accounts(tenant_id, id) on delete set null
);

create table if not exists public.business_suite_gl_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  posting_date date not null,
  account_id uuid not null,
  debit numeric(15,2) not null default 0 check (debit >= 0),
  credit numeric(15,2) not null default 0 check (credit >= 0),
  party_type text check (party_type in ('customer','supplier','employee')),
  party_id uuid,
  cost_center_id uuid,
  voucher_type text not null,
  voucher_id uuid not null,
  voucher_number text,
  against_voucher_type text,
  against_voucher_id uuid,
  remarks text,
  is_opening boolean not null default false,
  fiscal_year_id uuid,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, account_id)
    references public.business_suite_chart_of_accounts(tenant_id, id) on delete restrict,
  foreign key (tenant_id, fiscal_year_id)
    references public.business_suite_fiscal_years(tenant_id, id) on delete restrict,
  check (not (debit > 0 and credit > 0))
);

create index if not exists bs_gl_account_date_idx
  on public.business_suite_gl_entries(tenant_id, account_id, posting_date);
create index if not exists bs_gl_voucher_idx
  on public.business_suite_gl_entries(tenant_id, voucher_type, voucher_id);
create index if not exists bs_coa_parent_idx
  on public.business_suite_chart_of_accounts(tenant_id, parent_id, account_number);

create or replace function public.business_suite_create_gl_entries(p_input jsonb)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tenant uuid := (p_input->>'tenantId')::uuid;
  v_date date := (p_input->>'postingDate')::date;
  v_voucher_type text := p_input->>'voucherType';
  v_voucher_id uuid := (p_input->>'voucherId')::uuid;
  v_fy uuid := nullif(p_input->>'fiscalYearId','')::uuid;
  v_debit numeric(15,2);
  v_credit numeric(15,2);
  v_ids uuid[] := array[]::uuid[];
  v_entry jsonb;
  v_account uuid;
  v_amount_debit numeric(15,2);
  v_amount_credit numeric(15,2);
  v_new_id uuid;
begin
  if auth.uid() is null or not private.has_business_suite_access(v_tenant, array['owner','admin','manager','accountant']) then
    raise exception 'Not authorized to post Business Suite accounting entries';
  end if;
  if jsonb_typeof(p_input->'entries') <> 'array' or jsonb_array_length(p_input->'entries') = 0 then
    raise exception 'At least one GL entry is required';
  end if;
  select coalesce(sum((x->>'debit')::numeric),0), coalesce(sum((x->>'credit')::numeric),0)
    into v_debit, v_credit
    from jsonb_array_elements(p_input->'entries') x;
  if round(v_debit - v_credit, 2) <> 0 then
    raise exception 'Double-entry validation failed: debits and credits differ by %', round(v_debit-v_credit,2);
  end if;
  if v_fy is not null and coalesce((p_input->>'skipFiscalYearValidation')::boolean,false) = false then
    if not exists (
      select 1 from public.business_suite_fiscal_years fy
      where fy.tenant_id=v_tenant and fy.id=v_fy and not fy.is_closed
        and v_date between fy.start_date and fy.end_date
    ) then raise exception 'Fiscal year missing, closed, or posting date outside fiscal year'; end if;
  end if;
  for v_entry in select value from jsonb_array_elements(p_input->'entries') loop
    v_account := (v_entry->>'accountId')::uuid;
    v_amount_debit := coalesce((v_entry->>'debit')::numeric,0);
    v_amount_credit := coalesce((v_entry->>'credit')::numeric,0);
    if v_amount_debit < 0 or v_amount_credit < 0 or (v_amount_debit > 0 and v_amount_credit > 0) then
      raise exception 'Each GL line must contain one non-negative debit or credit';
    end if;
    if v_amount_debit = 0 and v_amount_credit = 0 then continue; end if;
    if not exists(select 1 from public.business_suite_chart_of_accounts a
      where a.tenant_id=v_tenant and a.id=v_account and a.is_active and not a.is_group) then
      raise exception 'Target account is missing, inactive, or a group account: %', v_account;
    end if;
    insert into public.business_suite_gl_entries(
      tenant_id,posting_date,account_id,debit,credit,party_type,party_id,cost_center_id,
      voucher_type,voucher_id,voucher_number,against_voucher_type,against_voucher_id,
      remarks,is_opening,fiscal_year_id
    ) values (
      v_tenant,v_date,v_account,v_amount_debit,v_amount_credit,
      nullif(v_entry->>'partyType','') ,nullif(v_entry->>'partyId','')::uuid,
      nullif(v_entry->>'costCenterId','')::uuid,v_voucher_type,v_voucher_id,
      nullif(p_input->>'voucherNumber',''),nullif(v_entry->>'againstVoucherType',''),
      nullif(v_entry->>'againstVoucherId','')::uuid,nullif(v_entry->>'remarks',''),
      coalesce((p_input->>'isOpening')::boolean,false),v_fy
    ) returning id into v_new_id;
    v_ids := array_append(v_ids, v_new_id);
    update public.business_suite_chart_of_accounts
      set balance=balance+v_amount_debit-v_amount_credit,updated_at=now()
      where tenant_id=v_tenant and id=v_account;
  end loop;
  return v_ids;
end;
$$;

create or replace function public.business_suite_get_account_balance(
  p_tenant_id uuid,p_account_id uuid,p_as_of_date date default null
) returns numeric
language sql stable security definer set search_path=''
as $$
  select coalesce(round(sum(e.debit-e.credit),2),0)
  from public.business_suite_gl_entries e
  where e.tenant_id=p_tenant_id and e.account_id=p_account_id
    and (p_as_of_date is null or e.posting_date<=p_as_of_date)
    and private.has_business_suite_access(p_tenant_id,null);
$$;

alter table public.business_suite_fiscal_years enable row level security;
alter table public.business_suite_chart_of_accounts enable row level security;
alter table public.business_suite_accounting_settings enable row level security;
alter table public.business_suite_modes_of_payment enable row level security;
alter table public.business_suite_gl_entries enable row level security;

create policy "Business Suite members read fiscal years" on public.business_suite_fiscal_years
 for select to authenticated using (private.has_business_suite_access(tenant_id,null));
create policy "Business Suite accountants manage fiscal years" on public.business_suite_fiscal_years
 for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']))
 with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite members read chart of accounts" on public.business_suite_chart_of_accounts
 for select to authenticated using (private.has_business_suite_access(tenant_id,null));
create policy "Business Suite accountants manage chart of accounts" on public.business_suite_chart_of_accounts
 for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']))
 with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite accountants manage accounting settings" on public.business_suite_accounting_settings
 for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']))
 with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite members read payment modes" on public.business_suite_modes_of_payment
 for select to authenticated using (private.has_business_suite_access(tenant_id,null));
create policy "Business Suite accountants manage payment modes" on public.business_suite_modes_of_payment
 for all to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']))
 with check (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite accountants read GL entries" on public.business_suite_gl_entries
 for select to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));

revoke all on function public.business_suite_create_gl_entries(jsonb) from public, anon;
grant execute on function public.business_suite_create_gl_entries(jsonb) to authenticated;
revoke all on function public.business_suite_get_account_balance(uuid,uuid,date) from public, anon;
grant execute on function public.business_suite_get_account_balance(uuid,uuid,date) to authenticated;

commit;
