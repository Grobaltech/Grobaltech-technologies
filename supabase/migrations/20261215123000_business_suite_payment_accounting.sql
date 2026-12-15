-- Payment-entry support for Business Suite accounting.
begin;

alter table public.business_suite_sales
  add column if not exists paid_amount numeric(14,2) not null default 0 check (paid_amount >= 0);
alter table public.business_suite_sales drop constraint if exists business_suite_sales_status_check;
alter table public.business_suite_sales add constraint business_suite_sales_status_check
  check (status in ('draft','completed','partial','void','refunded'));

create table if not exists public.business_suite_purchases (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  purchase_number text not null,
  supplier_id uuid,
  subtotal numeric(14,2) not null default 0,
  tax_total numeric(14,2) not null default 0,
  grand_total numeric(14,2) not null default 0,
  paid_amount numeric(14,2) not null default 0,
  status text not null default 'pending' check(status in ('pending','partial','paid','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(tenant_id,id),
  unique(tenant_id,purchase_number),
  check(paid_amount <= grand_total)
);

create table if not exists public.business_suite_payment_schedules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  invoice_type text not null check(invoice_type in ('sale','purchase')),
  invoice_id uuid not null,
  due_date date not null,
  invoice_portion numeric(5,2) not null,
  payment_amount numeric(15,2) not null,
  paid_amount numeric(15,2) not null default 0,
  outstanding numeric(15,2) not null,
  status text not null default 'unpaid' check(status in ('unpaid','partly_paid','paid')),
  created_at timestamptz not null default now(),
  unique(tenant_id,id)
);

create table if not exists public.business_suite_payment_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  entry_number text not null,
  payment_type text not null check(payment_type in ('receive','pay','internal_transfer')),
  posting_date date not null,
  party_type text check(party_type in ('customer','supplier')),
  party_id uuid,
  paid_from_account_id uuid,
  paid_to_account_id uuid,
  paid_amount numeric(15,2) not null default 0,
  received_amount numeric(15,2) not null default 0,
  total_allocated_amount numeric(15,2) not null default 0,
  unallocated_amount numeric(15,2) not null default 0,
  write_off_amount numeric(15,2) not null default 0,
  status text not null default 'draft' check(status in ('draft','submitted','cancelled')),
  remarks text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(tenant_id,id),
  unique(tenant_id,entry_number),
  foreign key(tenant_id,paid_from_account_id) references public.business_suite_chart_of_accounts(tenant_id,id),
  foreign key(tenant_id,paid_to_account_id) references public.business_suite_chart_of_accounts(tenant_id,id)
);

create table if not exists public.business_suite_payment_entry_allocations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  payment_entry_id uuid not null,
  reference_type text not null check(reference_type in ('sale','purchase')),
  reference_id uuid not null,
  reference_number text,
  total_amount numeric(15,2) not null,
  outstanding_amount numeric(15,2) not null,
  allocated_amount numeric(15,2) not null check(allocated_amount > 0),
  payment_schedule_id uuid,
  created_at timestamptz not null default now(),
  foreign key(tenant_id,payment_entry_id) references public.business_suite_payment_entries(tenant_id,id) on delete cascade,
  foreign key(tenant_id,payment_schedule_id) references public.business_suite_payment_schedules(tenant_id,id)
);

create table if not exists public.business_suite_payment_ledger (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  posting_date date not null,
  account_type text not null check(account_type in ('receivable','payable')),
  account_id uuid not null,
  party_type text not null check(party_type in ('customer','supplier')),
  party_id uuid not null,
  voucher_type text not null,
  voucher_id uuid not null,
  against_voucher_type text,
  against_voucher_id uuid,
  amount numeric(15,2) not null,
  due_date date,
  created_at timestamptz not null default now(),
  foreign key(tenant_id,account_id) references public.business_suite_chart_of_accounts(tenant_id,id)
);

create index if not exists bs_payment_ledger_party_idx
  on public.business_suite_payment_ledger(tenant_id,party_type,party_id,posting_date);
create index if not exists bs_payment_allocations_entry_idx
  on public.business_suite_payment_entry_allocations(tenant_id,payment_entry_id);

create or replace function public.business_suite_generate_payment_entry_number(p_tenant_id uuid)
returns text language plpgsql security definer set search_path=''
as $$
declare v_next integer;
begin
  if not private.has_business_suite_access(p_tenant_id,array['owner','admin','manager','accountant']) then
    raise exception 'Not authorized';
  end if;
  perform pg_advisory_xact_lock(hashtext('business_suite_payment_entry_' || p_tenant_id::text));
  select coalesce(max((substring(entry_number from 4))::integer),0)+1 into v_next
  from public.business_suite_payment_entries
  where tenant_id=p_tenant_id and entry_number ~ '^PE-[0-9]+$';
  return 'PE-' || lpad(v_next::text,4,'0');
end;
$$;

create or replace function public.business_suite_update_invoice_outstanding(p_tenant_id uuid,p_references jsonb)
returns void language plpgsql security definer set search_path=''
as $$
declare r jsonb; v_amount numeric(15,2); v_id uuid; v_schedule uuid; v_type text;
begin
  if not private.has_business_suite_access(p_tenant_id,array['owner','admin','manager','accountant']) then raise exception 'Not authorized'; end if;
  for r in select value from jsonb_array_elements(p_references) loop
    v_amount := (r->>'allocatedAmount')::numeric;
    v_id := (r->>'referenceId')::uuid;
    v_type := r->>'referenceType';
    if v_type='sale' then
      update public.business_suite_sales set
        paid_amount=paid_amount+v_amount,
        status=case when paid_amount+v_amount>=grand_total then 'completed' when paid_amount+v_amount>0 then 'partial' else status end,
        updated_at=now()
      where tenant_id=p_tenant_id and id=v_id;
      if not found then raise exception 'Sale invoice not found: %',v_id; end if;
    elsif v_type='purchase' then
      update public.business_suite_purchases set
        paid_amount=paid_amount+v_amount,
        status=case when paid_amount+v_amount>=grand_total then 'paid' when paid_amount+v_amount>0 then 'partial' else status end,
        updated_at=now()
      where tenant_id=p_tenant_id and id=v_id;
      if not found then raise exception 'Purchase invoice not found: %',v_id; end if;
    else raise exception 'Unsupported payment reference type: %',v_type;
    end if;
    v_schedule := nullif(r->>'paymentScheduleId','')::uuid;
    if v_schedule is not null then
      update public.business_suite_payment_schedules set
        paid_amount=paid_amount+v_amount,
        outstanding=greatest(0,outstanding-v_amount),
        status=case when outstanding-v_amount<=0 then 'paid' when paid_amount+v_amount>0 then 'partly_paid' else status end
      where tenant_id=p_tenant_id and id=v_schedule;
      if not found then raise exception 'Payment schedule not found: %',v_schedule; end if;
    end if;
  end loop;
end;
$$;

create or replace function public.business_suite_create_payment_ledger_entries(
  p_tenant_id uuid,p_data jsonb,p_config jsonb
) returns void language plpgsql security definer set search_path=''
as $$
declare r jsonb; v_party_type text; v_party_id uuid; v_account uuid; v_account_type text;
begin
  if not private.has_business_suite_access(p_tenant_id,array['owner','admin','manager','accountant']) then raise exception 'Not authorized'; end if;
  v_party_type := p_data->>'partyType';
  v_party_id := nullif(p_data->>'partyId','')::uuid;
  if v_party_type is null or v_party_id is null then return; end if;
  if v_party_type='customer' then
    v_account_type := 'receivable';
    v_account := coalesce(nullif(p_config->>'defaultReceivableAccountId','')::uuid,nullif(p_data->>'paidFromAccountId','')::uuid);
  else
    v_account_type := 'payable';
    v_account := coalesce(nullif(p_config->>'defaultPayableAccountId','')::uuid,nullif(p_data->>'paidToAccountId','')::uuid);
  end if;
  for r in select value from jsonb_array_elements(coalesce(p_data->'references','[]'::jsonb)) loop
    insert into public.business_suite_payment_ledger(tenant_id,posting_date,account_type,account_id,party_type,party_id,voucher_type,voucher_id,against_voucher_type,against_voucher_id,amount)
    values(p_tenant_id,(p_data->>'postingDate')::date,v_account_type,v_account,v_party_type,v_party_id,'payment_entry',(p_data->>'id')::uuid,r->>'referenceType',(r->>'referenceId')::uuid,-(r->>'allocatedAmount')::numeric);
  end loop;
  if coalesce((p_data->>'unallocatedAmount')::numeric,0)>0 then
    insert into public.business_suite_payment_ledger(tenant_id,posting_date,account_type,account_id,party_type,party_id,voucher_type,voucher_id,amount)
    values(p_tenant_id,(p_data->>'postingDate')::date,v_account_type,v_account,v_party_type,v_party_id,'payment_entry',(p_data->>'id')::uuid,-(p_data->>'unallocatedAmount')::numeric);
  end if;
end;
$$;

alter table public.business_suite_purchases enable row level security;
alter table public.business_suite_payment_schedules enable row level security;
alter table public.business_suite_payment_entries enable row level security;
alter table public.business_suite_payment_entry_allocations enable row level security;
alter table public.business_suite_payment_ledger enable row level security;

create policy "Business Suite accounting roles read purchases" on public.business_suite_purchases
 for select to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite accounting roles manage purchases" on public.business_suite_purchases
 for all to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']))
 with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite accounting roles manage payment schedules" on public.business_suite_payment_schedules
 for all to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']))
 with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite accounting roles manage payment entries" on public.business_suite_payment_entries
 for all to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']))
 with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite accounting roles manage payment allocations" on public.business_suite_payment_entry_allocations
 for all to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']))
 with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
create policy "Business Suite accounting roles read payment ledger" on public.business_suite_payment_ledger
 for select to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));

revoke all on function public.business_suite_generate_payment_entry_number(uuid) from public,anon;
grant execute on function public.business_suite_generate_payment_entry_number(uuid) to authenticated;
revoke all on function public.business_suite_update_invoice_outstanding(uuid,jsonb) from public,anon;
grant execute on function public.business_suite_update_invoice_outstanding(uuid,jsonb) to authenticated;
revoke all on function public.business_suite_create_payment_ledger_entries(uuid,jsonb,jsonb) from public,anon;
grant execute on function public.business_suite_create_payment_ledger_entries(uuid,jsonb,jsonb) to authenticated;

commit;
