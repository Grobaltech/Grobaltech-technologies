create or replace function private.apply_hospital_supplier_invoice_payment()
returns trigger language plpgsql security definer set search_path=public,private,pg_temp as $$
declare v_invoice public.hospital_supplier_invoices%rowtype;
begin
 if auth.uid() is null or not private.has_hospital_access(new.hospital_id,array['hospital_owner','hospital_admin','accountant']) then raise exception 'Insufficient hospital finance permissions' using errcode='42501'; end if;
 select * into v_invoice from public.hospital_supplier_invoices where hospital_id=new.hospital_id and id=new.supplier_invoice_id for update;
 if not found or v_invoice.status in ('paid','void','disputed') then raise exception 'Invoice is unavailable for payment'; end if;
 if v_invoice.paid_amount+new.amount>v_invoice.total_amount then raise exception 'Payment exceeds the outstanding invoice balance'; end if;
 update public.hospital_supplier_invoices set paid_amount=paid_amount+new.amount,status=case when paid_amount+new.amount=total_amount then 'paid' else 'part_paid' end where hospital_id=new.hospital_id and id=new.supplier_invoice_id;
 return new;
end $$;
revoke all on function private.apply_hospital_supplier_invoice_payment() from public,anon,authenticated;
drop trigger if exists hospital_apply_supplier_invoice_payment on public.hospital_supplier_invoice_payments;
create trigger hospital_apply_supplier_invoice_payment after insert on public.hospital_supplier_invoice_payments for each row execute function private.apply_hospital_supplier_invoice_payment();
create or replace function private.prevent_hospital_supplier_payment_mutation()
returns trigger language plpgsql security invoker set search_path=public,private as $$
begin raise exception 'Supplier payment records are immutable; use a reversing credit or adjustment workflow'; end $$;
drop trigger if exists hospital_supplier_payment_immutable on public.hospital_supplier_invoice_payments;
create trigger hospital_supplier_payment_immutable before update or delete on public.hospital_supplier_invoice_payments for each row execute function private.prevent_hospital_supplier_payment_mutation();
create or replace function public.hospital_record_supplier_invoice_payment(p_hospital_id uuid,p_invoice_id uuid,p_amount numeric,p_payment_date date,p_payment_method text,p_payment_reference text,p_notes text default null)
returns uuid language plpgsql security invoker set search_path=public,private as $$
declare v_payment_id uuid;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']) then raise exception 'Insufficient hospital finance permissions' using errcode='42501'; end if;
 if p_amount is null or p_amount<=0 or coalesce(trim(p_payment_reference),'')='' then raise exception 'A positive amount and payment reference are required'; end if;
 insert into public.hospital_supplier_invoice_payments(hospital_id,supplier_invoice_id,amount,payment_date,payment_method,payment_reference,notes,recorded_by)
 values(p_hospital_id,p_invoice_id,p_amount,coalesce(p_payment_date,current_date),p_payment_method,p_payment_reference,p_notes,auth.uid()) returning id into v_payment_id;
 return v_payment_id;
end $$;
revoke all on function public.hospital_record_supplier_invoice_payment(uuid,uuid,numeric,date,text,text,text) from public,anon;
grant execute on function public.hospital_record_supplier_invoice_payment(uuid,uuid,numeric,date,text,text,text) to authenticated;
revoke update,delete on public.hospital_supplier_invoice_payments from authenticated;
revoke update on public.hospital_supplier_invoices from authenticated;