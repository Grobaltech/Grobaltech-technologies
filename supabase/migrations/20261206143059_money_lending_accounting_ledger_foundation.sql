create table if not exists public.lending_accounts (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.lending_institutions(id) on delete cascade,
  parent_account_id uuid null,
  account_code text not null,
  account_name text not null,
  account_type text not null check (account_type in ('asset','liability','equity','income','expense')),
  currency_code text null check (currency_code is null or currency_code ~ '^[A-Z]{3}$'),
  description text null,
  is_system boolean not null default false,
  active boolean not null default true,
  created_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lending_accounts_parent_tenant_fk foreign key (institution_id,parent_account_id) references public.lending_accounts(institution_id,id) on delete restrict,
  constraint lending_accounts_tenant_code_unique unique (institution_id,account_code),
  constraint lending_accounts_tenant_id_unique unique (institution_id,id)
);
create table if not exists public.lending_journals (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.lending_institutions(id) on delete cascade,
  journal_number text not null,
  journal_date date not null,
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  description text not null,
  status text not null default 'posted' check (status in ('posted','void')),
  source_type text not null default 'manual' check (source_type in ('manual','system')),
  source_id uuid null,
  created_by uuid null references auth.users(id) on delete set null,
  posted_by uuid null references auth.users(id) on delete set null,
  posted_at timestamptz null,
  created_at timestamptz not null default now(),
  constraint lending_journals_tenant_number_unique unique (institution_id,journal_number),
  constraint lending_journals_tenant_id_unique unique (institution_id,id)
);
create table if not exists public.lending_journal_lines (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null,
  journal_id uuid not null,
  account_id uuid not null,
  description text null,
  debit numeric(18,2) not null default 0 check (debit >= 0),
  credit numeric(18,2) not null default 0 check (credit >= 0),
  created_at timestamptz not null default now(),
  constraint lending_journal_lines_one_side check ((debit > 0 and credit = 0) or (credit > 0 and debit = 0)),
  constraint lending_journal_lines_journal_fk foreign key (institution_id,journal_id) references public.lending_journals(institution_id,id) on delete restrict,
  constraint lending_journal_lines_account_fk foreign key (institution_id,account_id) references public.lending_accounts(institution_id,id) on delete restrict
);
create index if not exists lending_accounts_institution_type_idx on public.lending_accounts(institution_id,account_type,active);
create index if not exists lending_accounts_parent_idx on public.lending_accounts(institution_id,parent_account_id) where parent_account_id is not null;
create index if not exists lending_journals_institution_date_idx on public.lending_journals(institution_id,journal_date desc);
create index if not exists lending_journals_source_idx on public.lending_journals(institution_id,source_type,source_id) where source_id is not null;
create index if not exists lending_journal_lines_journal_idx on public.lending_journal_lines(institution_id,journal_id);
create index if not exists lending_journal_lines_account_idx on public.lending_journal_lines(institution_id,account_id);
alter table public.lending_accounts enable row level security;
alter table public.lending_journals enable row level security;
alter table public.lending_journal_lines enable row level security;
create policy lending_accounts_tenant_read on public.lending_accounts for select to authenticated using (private.lending_can_access(institution_id));
create policy lending_accounts_manager_write on public.lending_accounts for all to authenticated using (exists (select 1 from public.lending_members m where m.institution_id=lending_accounts.institution_id and m.user_id=(select auth.uid()) and m.active and m.role in ('director','accountant'))) with check (exists (select 1 from public.lending_members m where m.institution_id=lending_accounts.institution_id and m.user_id=(select auth.uid()) and m.active and m.role in ('director','accountant')));
create policy lending_journals_tenant_read on public.lending_journals for select to authenticated using (private.lending_can_access(institution_id));
create policy lending_journals_manager_insert on public.lending_journals for insert to authenticated with check (exists (select 1 from public.lending_members m where m.institution_id=lending_journals.institution_id and m.user_id=(select auth.uid()) and m.active and m.role in ('director','accountant')));
create policy lending_journal_lines_tenant_read on public.lending_journal_lines for select to authenticated using (private.lending_can_access(institution_id));
create policy lending_journal_lines_manager_insert on public.lending_journal_lines for insert to authenticated with check (exists (select 1 from public.lending_members m where m.institution_id=lending_journal_lines.institution_id and m.user_id=(select auth.uid()) and m.active and m.role in ('director','accountant')));
create or replace function public.lending_post_journal(p_institution_id uuid,p_journal_date date,p_description text,p_currency_code text,p_lines jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_journal_id uuid; v_number text; v_debits numeric(18,2); v_credits numeric(18,2); v_line_count integer;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.lending_members m where m.institution_id=p_institution_id and m.user_id=auth.uid() and m.active and m.role in ('director','accountant')) then raise exception 'You are not authorised to post journals for this institution'; end if;
 if p_journal_date is null or coalesce(trim(p_description),'')='' then raise exception 'Journal date and description are required'; end if;
 if upper(coalesce(p_currency_code,'')) !~ '^[A-Z]{3}$' then raise exception 'A valid three-letter currency is required'; end if;
 if jsonb_typeof(p_lines)<>'array' or jsonb_array_length(p_lines)<2 then raise exception 'A journal must contain at least two lines'; end if;
 select count(*),coalesce(sum((x->>'debit')::numeric),0),coalesce(sum((x->>'credit')::numeric),0) into v_line_count,v_debits,v_credits from jsonb_array_elements(p_lines) x;
 if v_line_count<2 or v_debits<=0 or v_debits<>v_credits then raise exception 'Journal is not balanced: total debits must equal total credits and be greater than zero'; end if;
 if exists(select 1 from jsonb_array_elements(p_lines) x left join public.lending_accounts a on a.id=(x->>'account_id')::uuid and a.institution_id=p_institution_id and a.active=true where a.id is null or (a.currency_code is not null and a.currency_code<>upper(p_currency_code)) or coalesce((x->>'debit')::numeric,0)<0 or coalesce((x->>'credit')::numeric,0)<0 or not ((coalesce((x->>'debit')::numeric,0)>0 and coalesce((x->>'credit')::numeric,0)=0) or (coalesce((x->>'credit')::numeric,0)>0 and coalesce((x->>'debit')::numeric,0)=0))) then raise exception 'Every line must use an active institution account, match the journal currency, and contain either a debit or a credit'; end if;
 v_journal_id:=gen_random_uuid(); v_number:='JE-'||to_char(p_journal_date,'YYYYMMDD')||'-'||upper(substr(replace(v_journal_id::text,'-',''),1,8));
 insert into public.lending_journals(id,institution_id,journal_number,journal_date,currency_code,description,status,source_type,created_by,posted_by,posted_at) values(v_journal_id,p_institution_id,v_number,p_journal_date,upper(p_currency_code),trim(p_description),'posted','manual',auth.uid(),auth.uid(),now());
 insert into public.lending_journal_lines(institution_id,journal_id,account_id,description,debit,credit) select p_institution_id,v_journal_id,(x->>'account_id')::uuid,nullif(trim(x->>'description'),''),coalesce((x->>'debit')::numeric,0),coalesce((x->>'credit')::numeric,0) from jsonb_array_elements(p_lines) x;
 return v_journal_id;
end; $$;
revoke all on function public.lending_post_journal(uuid,date,text,text,jsonb) from public;
grant execute on function public.lending_post_journal(uuid,date,text,text,jsonb) to authenticated;
grant select,insert,update on public.lending_accounts to authenticated;
grant select,insert on public.lending_journals to authenticated;
grant select,insert on public.lending_journal_lines to authenticated;
