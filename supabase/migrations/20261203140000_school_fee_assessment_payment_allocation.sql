-- Allocate every school fee payment to one term assessment and issue an auditable receipt number.
do $preflight$
begin
  if exists (select 1 from public.school_fee_payments where assessment_id is null or fee_item_id is null) then
    raise exception 'Cannot enforce assessment allocation: unallocated historical fee payments exist. Reconcile them before applying this migration.';
  end if;
end;
$preflight$;

do $constraint$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.school_fee_assessments'::regclass
      and conname='school_fee_assessments_payment_reference_uidx'
  ) then
    alter table public.school_fee_assessments
      add constraint school_fee_assessments_payment_reference_uidx
      unique (id,school_id,student_id,fee_item_id,currency_code);
  end if;
end;
$constraint$;

alter table public.school_fee_payments
  add column if not exists receipt_no text;

alter table public.school_fee_payments
  alter column assessment_id set not null,
  alter column fee_item_id set not null;

alter table public.school_fee_payments
  drop constraint if exists school_fee_payments_assessment_id_fkey;

do $foreign_key$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.school_fee_payments'::regclass
      and conname='school_fee_payments_assessment_school_student_item_currency_fkey'
  ) then
    alter table public.school_fee_payments
      add constraint school_fee_payments_assessment_school_student_item_currency_fkey
      foreign key (assessment_id,school_id,student_id,fee_item_id,currency_code)
      references public.school_fee_assessments(id,school_id,student_id,fee_item_id,currency_code)
      on delete restrict;
  end if;
end;
$foreign_key$;

create table if not exists public.school_fee_receipt_counters (
  school_id uuid not null references public.schools(id) on delete cascade,
  receipt_year integer not null,
  last_number bigint not null default 0 check (last_number >= 0),
  primary key (school_id,receipt_year)
);
alter table public.school_fee_receipt_counters enable row level security;
revoke all on public.school_fee_receipt_counters from public,anon,authenticated;

create unique index if not exists school_fee_payments_school_receipt_uidx
  on public.school_fee_payments(school_id,receipt_no);

create or replace function private.assign_school_fee_receipt_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_prefix text;
  v_number bigint;
  v_year integer;
begin
  if new.receipt_no is not null then return new; end if;
  v_year := extract(year from new.paid_on)::integer;
  select upper(left(regexp_replace(s.slug,'[^a-zA-Z0-9]','','g'),4))
    into v_prefix from public.schools s where s.id=new.school_id;
  if v_prefix is null or v_prefix='' then v_prefix:='SCH'; end if;

  insert into public.school_fee_receipt_counters(school_id,receipt_year,last_number)
  values(new.school_id,v_year,1)
  on conflict(school_id,receipt_year)
  do update set last_number=public.school_fee_receipt_counters.last_number+1
  returning last_number into v_number;

  new.receipt_no := v_prefix||'/'||v_year::text||'/'||lpad(v_number::text,6,'0');
  return new;
end;
$function$;
revoke all on function private.assign_school_fee_receipt_number() from public;

create or replace function private.validate_school_fee_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_school_id uuid;
  v_student_id uuid;
  v_fee_item_id uuid;
  v_currency text;
  v_assessed numeric(14,2);
  v_status text;
  v_paid numeric(14,2);
begin
  perform pg_advisory_xact_lock(hashtext(new.assessment_id::text));

  select a.school_id,a.student_id,a.fee_item_id,a.currency_code,a.amount,a.status
    into v_school_id,v_student_id,v_fee_item_id,v_currency,v_assessed,v_status
  from public.school_fee_assessments a
  where a.id=new.assessment_id;

  if not found then raise exception 'The selected term assessment does not exist'; end if;
  if new.school_id is distinct from v_school_id
     or new.student_id is distinct from v_student_id
     or new.fee_item_id is distinct from v_fee_item_id
     or new.currency_code is distinct from v_currency then
    raise exception 'Payment details do not match the selected learner assessment';
  end if;
  if v_status='waived' then raise exception 'A waived assessment cannot receive a payment'; end if;

  select coalesce(sum(p.amount),0) into v_paid
  from public.school_fee_payments p
  where p.assessment_id=new.assessment_id;

  if v_paid+new.amount>v_assessed+0.001 then
    raise exception 'Payment exceeds the outstanding balance of % %',v_currency,greatest(0,v_assessed-v_paid);
  end if;
  return new;
end;
$function$;
revoke all on function private.validate_school_fee_payment() from public;

create or replace function private.refresh_school_fee_assessment_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_paid numeric(14,2);
  v_amount numeric(14,2);
begin
  select coalesce(sum(p.amount),0) into v_paid
  from public.school_fee_payments p
  where p.assessment_id=new.assessment_id;
  select a.amount into v_amount
  from public.school_fee_assessments a
  where a.id=new.assessment_id;
  update public.school_fee_assessments
  set status=case when v_paid>=v_amount then 'paid' when v_paid>0 then 'part_paid' else 'open' end
  where id=new.assessment_id and status<>'waived';
  return new;
end;
$function$;
revoke all on function private.refresh_school_fee_assessment_status() from public;

drop trigger if exists assign_school_fee_receipt_number_before_insert on public.school_fee_payments;
create trigger assign_school_fee_receipt_number_before_insert
before insert on public.school_fee_payments
for each row execute function private.assign_school_fee_receipt_number();

drop trigger if exists validate_school_fee_payment_before_insert on public.school_fee_payments;
create trigger validate_school_fee_payment_before_insert
before insert on public.school_fee_payments
for each row execute function private.validate_school_fee_payment();

drop trigger if exists refresh_school_fee_assessment_status_after_insert on public.school_fee_payments;
create trigger refresh_school_fee_assessment_status_after_insert
after insert on public.school_fee_payments
for each row execute function private.refresh_school_fee_assessment_status();
