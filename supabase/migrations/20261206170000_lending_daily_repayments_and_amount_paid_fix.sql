CREATE OR REPLACE FUNCTION private.lending_apply_repayment(p_institution_id uuid, p_loan_id uuid, p_amount numeric)
 RETURNS TABLE(amount_paid numeric, outstanding_balance numeric, loan_status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare v_loan public.lending_loans%rowtype; v_paid numeric; v_balance numeric; v_status text;
begin
 if auth.uid() is null then raise exception 'Authentication is required'; end if;
 if not (private.is_platform_admin() or private.lending_is_member(p_institution_id,array['director','branch_manager','cashier']::text[])) then raise exception 'You are not authorised to record repayments for this institution'; end if;
 select * into v_loan from public.lending_loans l where l.id=p_loan_id and l.institution_id=p_institution_id for update;
 if not found or v_loan.status not in ('disbursed','partially_repaid','overdue') then raise exception 'Loan is not eligible for repayment'; end if;
 if p_amount is null or p_amount<=0 or p_amount>v_loan.outstanding_balance then raise exception 'Repayment amount is invalid or exceeds the outstanding balance'; end if;
 v_paid:=v_loan.amount_paid+p_amount; v_balance:=greatest(v_loan.total_due-v_paid,0);
 v_status:=case when v_balance=0 then 'repaid' else 'partially_repaid' end;
 update public.lending_loans as l set amount_paid=v_paid,outstanding_balance=v_balance,status=v_status,updated_at=now() where l.id=p_loan_id and l.institution_id=p_institution_id;
 return query select v_paid,v_balance,v_status;
end;$function$


CREATE OR REPLACE FUNCTION public.lending_record_repayment(p_institution_id uuid, p_loan_id uuid, p_amount numeric, p_method text, p_provider text DEFAULT NULL::text, p_provider_reference text DEFAULT NULL::text, p_note text DEFAULT NULL::text)
 RETURNS TABLE(repayment_id uuid, receipt_number text, amount_paid numeric, outstanding_balance numeric, loan_status text)
 LANGUAGE plpgsql
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare
 v_loan public.lending_loans%rowtype;
 v_repayment_id uuid:=gen_random_uuid();
 v_receipt text;
 v_balances record;
 v_inst record;
 v_remaining numeric;
 v_due numeric;
 v_apply numeric;
begin
 if auth.uid() is null then raise exception 'Authentication is required'; end if;
 if p_amount is null or p_amount<=0 then raise exception 'Repayment amount must be greater than zero'; end if;
 if p_method not in ('cash','mobile_money','bank','other') then raise exception 'Unsupported repayment method'; end if;
 if not (private.is_platform_admin() or private.lending_is_member(p_institution_id,array['director','branch_manager','cashier']::text[])) then
  raise exception 'You are not authorised to record repayments for this institution';
 end if;
 select * into v_loan from public.lending_loans l
  where l.id=p_loan_id and l.institution_id=p_institution_id for update;
 if not found or v_loan.status not in ('disbursed','partially_repaid','overdue') then
  raise exception 'Only disbursed loans can receive repayments';
 end if;
 if p_amount>v_loan.outstanding_balance then raise exception 'Repayment exceeds the outstanding balance'; end if;
 if nullif(trim(coalesce(p_provider_reference,'')),'') is not null and exists(
  select 1 from public.lending_repayments r
  where r.institution_id=p_institution_id and r.provider_reference=trim(p_provider_reference)
 ) then raise exception 'This payment reference has already been recorded'; end if;
 v_receipt:='RCPT-'||to_char(clock_timestamp(),'YYYYMMDDHH24MISS')||'-'||upper(substr(replace(v_repayment_id::text,'-',''),1,6));
 insert into public.lending_repayments(id,institution_id,loan_id,amount,method,provider,provider_reference,receipt_number,received_by,branch_id,note)
 values(v_repayment_id,p_institution_id,p_loan_id,p_amount,p_method,nullif(trim(coalesce(p_provider,'')),''),
  nullif(trim(coalesce(p_provider_reference,'')),''),v_receipt,auth.uid(),v_loan.branch_id,nullif(trim(coalesce(p_note,'')),''));
 v_remaining:=p_amount;
 for v_inst in
  select i.* from public.lending_loan_installments i
  where i.loan_id=p_loan_id and i.institution_id=p_institution_id and i.status<>'paid'
  order by i.due_date,i.installment_no for update
 loop
  exit when v_remaining<=0;
  v_due:=greatest(v_inst.principal_due+v_inst.interest_due+v_inst.penalty_amount-v_inst.amount_paid,0);
  v_apply:=least(v_remaining,v_due);
  if v_apply>0 then
   update public.lending_loan_installments as i
    set amount_paid=i.amount_paid+v_apply,
        status=case when i.amount_paid+v_apply>=i.principal_due+i.interest_due+i.penalty_amount then 'paid' else 'partial' end,
        updated_at=now()
    where i.id=v_inst.id and i.institution_id=p_institution_id;
   v_remaining:=v_remaining-v_apply;
  end if;
 end loop;
 select * into v_balances from private.lending_apply_repayment(p_institution_id,p_loan_id,p_amount);
 return query select v_repayment_id,v_receipt,v_balances.amount_paid,v_balances.outstanding_balance,v_balances.loan_status;
end;
$function$


CREATE OR REPLACE FUNCTION public.lending_disburse_loan(p_institution_id uuid, p_loan_id uuid, p_method text, p_reference text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare
 v_loan public.lending_loans%rowtype;
 v_product public.lending_loan_products%rowtype;
 v_count integer;
 v_i integer;
 v_principal_each numeric;
 v_interest_each numeric;
 v_due date;
begin
 if auth.uid() is null then raise exception 'Authentication is required'; end if;
 if p_method not in ('cash','mobile_money','bank','other') then raise exception 'Unsupported disbursement method'; end if;
 if not (private.is_platform_admin() or private.lending_is_member(p_institution_id,array['director','branch_manager']::text[])) then
  raise exception 'You are not authorised to disburse loans';
 end if;
 select * into v_loan from public.lending_loans l where l.id=p_loan_id and l.institution_id=p_institution_id for update;
 if not found or v_loan.status<>'approved' then raise exception 'Only approved loans can be disbursed'; end if;
 select * into v_product from public.lending_loan_products p where p.id=v_loan.product_id and p.institution_id=p_institution_id;
 if not found then raise exception 'Loan product was not found'; end if;
 v_count:=case v_product.repayment_frequency
  when 'daily' then greatest(1,v_product.term_days)
  when 'weekly' then greatest(1,ceil(v_product.term_days/7.0)::integer)
  when 'biweekly' then greatest(1,ceil(v_product.term_days/14.0)::integer)
  when 'monthly' then greatest(1,ceil(v_product.term_days/30.0)::integer)
  else 1 end;
 v_principal_each:=round(v_loan.principal/v_count,2);
 v_interest_each:=round(v_loan.interest_amount/v_count,2);
 delete from public.lending_loan_installments i where i.loan_id=p_loan_id and i.institution_id=p_institution_id;
 for v_i in 1..v_count loop
  v_due:=case v_product.repayment_frequency
   when 'daily' then current_date+v_i
   when 'weekly' then least(current_date+(v_i*7),current_date+v_product.term_days)
   when 'biweekly' then least(current_date+(v_i*14),current_date+v_product.term_days)
   when 'monthly' then least((current_date+(v_i||' months')::interval)::date,current_date+v_product.term_days)
   else current_date+v_product.term_days end;
  insert into public.lending_loan_installments(institution_id,loan_id,installment_no,due_date,principal_due,interest_due)
  values(p_institution_id,p_loan_id,v_i,v_due,
   case when v_i=v_count then v_loan.principal-(v_principal_each*(v_count-1)) else v_principal_each end,
   case when v_i=v_count then v_loan.interest_amount-(v_interest_each*(v_count-1)) else v_interest_each end);
 end loop;
 update public.lending_loans as l set status='disbursed',due_date=current_date+v_product.term_days,
  disbursed_by=auth.uid(),disbursed_at=now(),disbursement_method=p_method,
  disbursement_reference=nullif(trim(coalesce(p_reference,'')),''),updated_at=now()
 where l.id=p_loan_id and l.institution_id=p_institution_id;
 return v_count;
end;
$function$

