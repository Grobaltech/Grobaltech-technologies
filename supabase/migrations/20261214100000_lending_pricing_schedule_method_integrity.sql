-- Phase 1: generate repayment schedules that honour the selected product pricing method.
-- Rate semantics: flat/reducing_balance use a percentage across the full loan term;
-- fixed_fee uses interest_rate as a fixed currency amount.
create or replace function public.lending_disburse_loan(
 p_institution_id uuid,
 p_loan_id uuid,
 p_method text,
 p_reference text default null
)
returns integer
language plpgsql
set search_path to 'public','private','pg_temp'
as $function$
declare
 v_loan public.lending_loans%rowtype;
 v_product public.lending_loan_products%rowtype;
 v_count integer;
 v_i integer;
 v_principal_each numeric(18,2);
 v_interest_each numeric(18,2);
 v_principal_remaining numeric(18,2);
 v_interest_allocated numeric(18,2) := 0;
 v_interest_period_rate numeric(18,10);
 v_due date;
begin
 if auth.uid() is null then raise exception 'Authentication is required'; end if;
 if p_method not in ('cash','mobile_money','bank','other') then raise exception 'Unsupported disbursement method'; end if;
 if p_method <> 'cash' and nullif(trim(coalesce(p_reference,'')),'') is null then
  raise exception 'A transaction reference is required for non-cash disbursements';
 end if;
 if not (private.is_platform_admin() or private.lending_is_member(p_institution_id,array['director','branch_manager']::text[])) then
  raise exception 'You are not authorised to disburse loans';
 end if;

 select * into v_loan
 from public.lending_loans l
 where l.id=p_loan_id and l.institution_id=p_institution_id
 for update;
 if not found or v_loan.status<>'approved' then
  raise exception 'Only approved loans can be disbursed';
 end if;

 select * into v_product
 from public.lending_loan_products p
 where p.id=v_loan.product_id and p.institution_id=p_institution_id;
 if not found then raise exception 'Loan product was not found'; end if;

 v_count := case v_product.repayment_frequency
  when 'daily' then greatest(1,v_product.term_days)
  when 'weekly' then greatest(1,ceil(v_product.term_days/7.0)::integer)
  when 'biweekly' then greatest(1,ceil(v_product.term_days/14.0)::integer)
  when 'monthly' then greatest(1,ceil(v_product.term_days/30.0)::integer)
  else 1
 end;

 v_principal_each := round(v_loan.principal/v_count,2);
 v_principal_remaining := v_loan.principal;
 v_interest_period_rate := case
  when v_product.interest_method='reducing_balance'
   then (v_product.interest_rate/100.0)/v_count
  else 0
 end;

 delete from public.lending_loan_installments i
 where i.loan_id=p_loan_id and i.institution_id=p_institution_id;

 for v_i in 1..v_count loop
  v_due := case v_product.repayment_frequency
   when 'daily' then current_date+v_i
   when 'weekly' then least(current_date+(v_i*7),current_date+v_product.term_days)
   when 'biweekly' then least(current_date+(v_i*14),current_date+v_product.term_days)
   when 'monthly' then least((current_date+(v_i||' months')::interval)::date,current_date+v_product.term_days)
   else current_date+v_product.term_days
  end;

  if v_i=v_count then
   v_interest_each := v_loan.interest_amount-v_interest_allocated;
  elsif v_product.interest_method='reducing_balance' then
   v_interest_each := round(v_principal_remaining*v_interest_period_rate,2);
  else
   v_interest_each := round(v_loan.interest_amount/v_count,2);
  end if;

  insert into public.lending_loan_installments(
   institution_id,loan_id,installment_no,due_date,principal_due,interest_due
  ) values (
   p_institution_id,p_loan_id,v_i,v_due,
   case when v_i=v_count then v_principal_remaining else least(v_principal_remaining,v_principal_each) end,
   v_interest_each
  );

  v_interest_allocated := v_interest_allocated+v_interest_each;
  v_principal_remaining := v_principal_remaining-
   case when v_i=v_count then v_principal_remaining else least(v_principal_remaining,v_principal_each) end;
 end loop;

 update public.lending_loans as l
 set status='disbursed',
     due_date=current_date+v_product.term_days,
     disbursed_by=auth.uid(),
     disbursed_at=now(),
     disbursement_method=p_method,
     disbursement_reference=nullif(trim(coalesce(p_reference,'')),''),
     updated_at=now()
 where l.id=p_loan_id and l.institution_id=p_institution_id;

 return v_count;
end;
$function$;
