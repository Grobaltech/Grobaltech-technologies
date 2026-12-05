-- Tenant-scoped hospital chart of accounts and immutable double-entry journal records.
create table public.hospital_chart_of_accounts (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 account_code text not null, account_name text not null, account_type text not null check(account_type in ('asset','liability','equity','revenue','expense')),
 normal_side text not null check(normal_side in ('debit','credit')), parent_account_id uuid, is_system boolean not null default false,
 allow_posting boolean not null default true, active boolean not null default true, description text, created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,account_code),
 foreign key(hospital_id,parent_account_id) references public.hospital_chart_of_accounts(hospital_id,id)
);
create table public.hospital_journal_entries (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 journal_number text not null, entry_date date not null default current_date,
 source_type text not null default 'manual' check(source_type in ('manual','reversal','invoice','payment','procurement','adjustment')),
 description text not null, status text not null default 'posted' check(status='posted'), source_id uuid, reversal_of uuid,
 created_by uuid not null references auth.users(id), posted_by uuid not null references auth.users(id), posted_at timestamptz not null default now(),
 created_at timestamptz not null default now(), unique(hospital_id,id), unique(hospital_id,journal_number),
 foreign key(hospital_id,reversal_of) references public.hospital_journal_entries(hospital_id,id)
);
create unique index hospital_journal_one_reversal_per_entry on public.hospital_journal_entries(hospital_id,reversal_of) where reversal_of is not null;
create table public.hospital_journal_lines (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 journal_entry_id uuid not null, account_id uuid not null, line_number integer not null, description text,
 debit numeric(14,2) not null default 0 check(debit>=0), credit numeric(14,2) not null default 0 check(credit>=0),
 created_at timestamptz not null default now(), check((debit>0 and credit=0) or (credit>0 and debit=0)),
 unique(hospital_id,journal_entry_id,line_number),
 foreign key(hospital_id,journal_entry_id) references public.hospital_journal_entries(hospital_id,id) on delete restrict,
 foreign key(hospital_id,account_id) references public.hospital_chart_of_accounts(hospital_id,id)
);
alter table public.hospital_chart_of_accounts enable row level security;
alter table public.hospital_journal_entries enable row level security;
alter table public.hospital_journal_lines enable row level security;
grant select,insert,update on public.hospital_chart_of_accounts to authenticated;
grant select,insert on public.hospital_journal_entries to authenticated;
grant select,insert on public.hospital_journal_lines to authenticated;
create policy hospital_accounts_read on public.hospital_chart_of_accounts for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','auditor']::text[]));
create policy hospital_accounts_manage on public.hospital_chart_of_accounts for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]));
create policy hospital_journals_read on public.hospital_journal_entries for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','auditor']::text[]));
create policy hospital_journals_insert on public.hospital_journal_entries for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]));
create policy hospital_journal_lines_read on public.hospital_journal_lines for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','auditor']::text[]));
create policy hospital_journal_lines_insert on public.hospital_journal_lines for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]));
create trigger hospital_audit after insert or update or delete on public.hospital_chart_of_accounts for each row execute function private.capture_hospital_audit();
create trigger hospital_audit after insert or update or delete on public.hospital_journal_entries for each row execute function private.capture_hospital_audit();
create trigger hospital_audit after insert or update or delete on public.hospital_journal_lines for each row execute function private.capture_hospital_audit();
create or replace function public.hospital_seed_chart_of_accounts(p_hospital_id uuid)
returns integer language plpgsql security invoker set search_path='' as $$
declare v_count integer;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]) then raise exception 'Not authorised to initialise the chart of accounts'; end if;
 insert into public.hospital_chart_of_accounts(hospital_id,account_code,account_name,account_type,normal_side,is_system,allow_posting,description)
 values
 (p_hospital_id,'1000','Cash on hand','asset','debit',true,true,'Cash held at the facility'),
 (p_hospital_id,'1010','Bank account','asset','debit',true,true,'Facility bank balances'),
 (p_hospital_id,'1100','Accounts receivable','asset','debit',true,true,'Amounts owed by patients and payers'),
 (p_hospital_id,'1200','Inventory','asset','debit',true,true,'Medical and general inventory'),
 (p_hospital_id,'2000','Accounts payable','liability','credit',true,true,'Amounts owed to suppliers'),
 (p_hospital_id,'2100','Tax payable','liability','credit',true,true,'Tax collected and due to authorities'),
 (p_hospital_id,'3000','Retained earnings','equity','credit',true,true,'Accumulated retained earnings'),
 (p_hospital_id,'4000','Patient service revenue','revenue','credit',true,true,'Clinical and hospital service income'),
 (p_hospital_id,'4100','Pharmacy revenue','revenue','credit',true,true,'Dispensed medicine income'),
 (p_hospital_id,'5000','Medical supplies expense','expense','debit',true,true,'Medical and clinical supplies consumed'),
 (p_hospital_id,'5100','Salaries and wages','expense','debit',true,true,'Employee compensation'),
 (p_hospital_id,'5200','Utilities expense','expense','debit',true,true,'Utilities and facility services'),
 (p_hospital_id,'5300','Other operating expense','expense','debit',true,true,'Other operating costs') on conflict(hospital_id,account_code) do nothing;
 get diagnostics v_count = row_count; return v_count;
end $$;
revoke all on function public.hospital_seed_chart_of_accounts(uuid) from public,anon;
grant execute on function public.hospital_seed_chart_of_accounts(uuid) to authenticated;
create or replace function public.hospital_create_journal_entry(p_hospital_id uuid,p_entry_date date,p_description text,p_lines jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_user uuid:=auth.uid(); v_entry_id uuid; v_entry_number text; v_line jsonb; v_account public.hospital_chart_of_accounts%rowtype; v_debit numeric:=0; v_credit numeric:=0; v_line_debit numeric; v_line_credit numeric; v_line_no integer:=0;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]) then raise exception 'Not authorised to post journal entries'; end if;
 if coalesce(trim(p_description),'')='' then raise exception 'Journal description is required'; end if;
 if coalesce(jsonb_typeof(p_lines),'')<>'array' or jsonb_array_length(p_lines)<2 then raise exception 'A balanced journal requires at least two lines'; end if;
 for v_line in select value from jsonb_array_elements(p_lines) as x(value) loop
  v_line_no:=v_line_no+1;
  if coalesce(v_line->>'account_id','')='' then raise exception 'Journal line % requires an account',v_line_no; end if;
  select * into v_account from public.hospital_chart_of_accounts where hospital_id=p_hospital_id and id=(v_line->>'account_id')::uuid and active=true and allow_posting=true;
  if not found then raise exception 'Journal line % references an inactive or non-posting account',v_line_no; end if;
  v_line_debit:=coalesce((v_line->>'debit')::numeric,0); v_line_credit:=coalesce((v_line->>'credit')::numeric,0);
  if v_line_debit<0 or v_line_credit<0 or ((v_line_debit>0)::integer+(v_line_credit>0)::integer)<>1 then raise exception 'Journal line % must contain either a debit or a credit',v_line_no; end if;
  v_debit:=v_debit+v_line_debit; v_credit:=v_credit+v_line_credit;
 end loop;
 if v_debit<=0 or round(v_debit,2)<>round(v_credit,2) then raise exception 'Journal is not balanced: debits % do not equal credits %',v_debit,v_credit; end if;
 v_entry_number:='JRN-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,5);
 insert into public.hospital_journal_entries(hospital_id,journal_number,entry_date,source_type,description,status,created_by,posted_by)
 values(p_hospital_id,v_entry_number,coalesce(p_entry_date,current_date),'manual',p_description,'posted',v_user,v_user) returning id into v_entry_id;
 v_line_no:=0;
 for v_line in select value from jsonb_array_elements(p_lines) as x(value) loop
  v_line_no:=v_line_no+1;
  insert into public.hospital_journal_lines(hospital_id,journal_entry_id,account_id,line_number,description,debit,credit)
  values(p_hospital_id,v_entry_id,(v_line->>'account_id')::uuid,v_line_no,nullif(v_line->>'description',''),coalesce((v_line->>'debit')::numeric,0),coalesce((v_line->>'credit')::numeric,0));
 end loop;
 return v_entry_id;
end $$;
revoke all on function public.hospital_create_journal_entry(uuid,date,text,jsonb) from public,anon;
grant execute on function public.hospital_create_journal_entry(uuid,date,text,jsonb) to authenticated;
create or replace function public.hospital_reverse_journal_entry(p_hospital_id uuid,p_entry_id uuid,p_reason text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_entry public.hospital_journal_entries%rowtype; v_reversal_id uuid; v_number text;
begin
 if coalesce(trim(p_reason),'')='' then raise exception 'A reason is required for journal reversal'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]) then raise exception 'Not authorised to reverse journal entries'; end if;
 select * into v_entry from public.hospital_journal_entries where hospital_id=p_hospital_id and id=p_entry_id and status='posted' for update;
 if not found then raise exception 'Posted journal entry not found'; end if;
 if v_entry.source_type='reversal' then raise exception 'A reversal entry cannot itself be reversed'; end if;
 if exists(select 1 from public.hospital_journal_entries where hospital_id=p_hospital_id and reversal_of=p_entry_id) then raise exception 'This journal entry has already been reversed'; end if;
 v_number:='REV-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,5);
 insert into public.hospital_journal_entries(hospital_id,journal_number,entry_date,source_type,description,status,source_id,reversal_of,created_by,posted_by)
 values(p_hospital_id,v_number,current_date,'reversal','Reversal of '||v_entry.journal_number||': '||p_reason,'posted',v_entry.id,v_entry.id,auth.uid(),auth.uid()) returning id into v_reversal_id;
 insert into public.hospital_journal_lines(hospital_id,journal_entry_id,account_id,line_number,description,debit,credit)
 select hospital_id,v_reversal_id,account_id,line_number,'Reversal: '||coalesce(description,''),credit,debit from public.hospital_journal_lines where hospital_id=p_hospital_id and journal_entry_id=p_entry_id;
 return v_reversal_id;
end $$;
revoke all on function public.hospital_reverse_journal_entry(uuid,uuid,text) from public,anon;
grant execute on function public.hospital_reverse_journal_entry(uuid,uuid,text) to authenticated;
create view public.hospital_trial_balance with (security_invoker=true) as
select a.hospital_id,a.id as account_id,a.account_code,a.account_name,a.account_type,a.normal_side,
 coalesce(sum(l.debit),0)::numeric(14,2) as total_debits,coalesce(sum(l.credit),0)::numeric(14,2) as total_credits,
 case when a.normal_side='debit' then coalesce(sum(l.debit-l.credit),0) else coalesce(sum(l.credit-l.debit),0) end::numeric(14,2) as balance
from public.hospital_chart_of_accounts a
left join public.hospital_journal_lines l on l.hospital_id=a.hospital_id and l.account_id=a.id
left join public.hospital_journal_entries e on e.hospital_id=l.hospital_id and e.id=l.journal_entry_id and e.status='posted'
group by a.hospital_id,a.id,a.account_code,a.account_name,a.account_type,a.normal_side;
grant select on public.hospital_trial_balance to authenticated;