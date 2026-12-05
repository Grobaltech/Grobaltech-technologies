-- Tenant-scoped hospital service catalogue, invoices, invoice lines and payments.
alter table public.hospital_encounters add constraint hospital_encounters_hospital_id_id_key unique(hospital_id,id);
alter table public.hospital_admissions add constraint hospital_admissions_hospital_id_id_key unique(hospital_id,id);
create table public.hospital_billing_services (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 service_code text not null, name text not null, category text not null default 'consultation', department_id uuid,
 unit_price numeric(14,2) not null check(unit_price>=0), tax_rate numeric(5,2) not null default 0 check(tax_rate>=0 and tax_rate<=100),
 active boolean not null default true, created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,service_code),
 foreign key(hospital_id,department_id) references public.hospital_departments(hospital_id,id)
);
create table public.hospital_invoices (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 invoice_number text not null, patient_id uuid not null, encounter_id uuid, admission_id uuid,
 status text not null default 'open' check(status in ('open','part_paid','paid','void')), currency text not null default 'UGX' check(currency='UGX'),
 subtotal numeric(14,2) not null default 0 check(subtotal>=0), discount_total numeric(14,2) not null default 0 check(discount_total>=0),
 tax_total numeric(14,2) not null default 0 check(tax_total>=0), total numeric(14,2) not null default 0 check(total>=0),
 amount_paid numeric(14,2) not null default 0 check(amount_paid>=0 and amount_paid<=total), balance_due numeric(14,2) not null default 0 check(balance_due>=0),
 due_date date, notes text, created_by uuid not null references auth.users(id), issued_at timestamptz not null default now(),
 voided_by uuid references auth.users(id), voided_at timestamptz, void_reason text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,invoice_number),
 foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id),
 foreign key(hospital_id,encounter_id) references public.hospital_encounters(hospital_id,id),
 foreign key(hospital_id,admission_id) references public.hospital_admissions(hospital_id,id)
);
create table public.hospital_invoice_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 invoice_id uuid not null, service_id uuid not null, description text not null, quantity numeric(12,3) not null check(quantity>0),
 unit_price numeric(14,2) not null check(unit_price>=0), discount_amount numeric(14,2) not null default 0 check(discount_amount>=0),
 tax_rate numeric(5,2) not null default 0 check(tax_rate>=0 and tax_rate<=100), line_subtotal numeric(14,2) not null check(line_subtotal>=0),
 line_tax numeric(14,2) not null check(line_tax>=0), line_total numeric(14,2) not null check(line_total>=0), created_at timestamptz not null default now(),
 unique(hospital_id,id),
 foreign key(hospital_id,invoice_id) references public.hospital_invoices(hospital_id,id) on delete cascade,
 foreign key(hospital_id,service_id) references public.hospital_billing_services(hospital_id,id)
);
create table public.hospital_payments (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 payment_number text not null, invoice_id uuid not null,
 payment_method text not null check(payment_method in ('cash','mobile_money','bank_transfer','card','insurance','other')),
 amount numeric(14,2) not null check(amount>0), currency text not null default 'UGX' check(currency='UGX'), reference text, notes text,
 status text not null default 'posted' check(status in ('posted','reversed')), received_by uuid not null references auth.users(id),
 paid_at timestamptz not null default now(), reversed_by uuid references auth.users(id), reversed_at timestamptz, reversal_reason text,
 created_at timestamptz not null default now(), unique(hospital_id,id), unique(hospital_id,payment_number),
 foreign key(hospital_id,invoice_id) references public.hospital_invoices(hospital_id,id)
);
alter table public.hospital_billing_services enable row level security;
alter table public.hospital_invoices enable row level security;
alter table public.hospital_invoice_items enable row level security;
alter table public.hospital_payments enable row level security;
grant select,insert,update,delete on public.hospital_billing_services to authenticated;
grant select,insert,update on public.hospital_invoices to authenticated;
grant select,insert on public.hospital_invoice_items to authenticated;
grant select,insert,update on public.hospital_payments to authenticated;
create policy billing_services_read on public.hospital_billing_services for select to authenticated
using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','auditor','receptionist','doctor','nurse','pharmacist']::text[]));
create policy billing_services_manage on public.hospital_billing_services for all to authenticated
using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]))
with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]));
create policy hospital_invoices_read on public.hospital_invoices for select to authenticated
using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','auditor','receptionist','doctor','nurse']::text[]));
create policy hospital_invoices_insert on public.hospital_invoices for insert to authenticated
with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','receptionist']::text[]));
create policy hospital_invoices_update on public.hospital_invoices for update to authenticated
using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]))
with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]));
create policy hospital_invoice_items_read on public.hospital_invoice_items for select to authenticated
using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','auditor','receptionist','doctor','nurse']::text[]));
create policy hospital_invoice_items_insert on public.hospital_invoice_items for insert to authenticated
with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','receptionist']::text[]));
create policy hospital_payments_read on public.hospital_payments for select to authenticated
using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','auditor','receptionist']::text[]));
create policy hospital_payments_insert on public.hospital_payments for insert to authenticated
with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','receptionist']::text[]));
create policy hospital_payments_update on public.hospital_payments for update to authenticated
using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]))
with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]));
create trigger hospital_audit after insert or update or delete on public.hospital_billing_services for each row execute function private.capture_hospital_audit();
create trigger hospital_audit after insert or update or delete on public.hospital_invoices for each row execute function private.capture_hospital_audit();
create trigger hospital_audit after insert or update or delete on public.hospital_invoice_items for each row execute function private.capture_hospital_audit();
create trigger hospital_audit after insert or update or delete on public.hospital_payments for each row execute function private.capture_hospital_audit();

create or replace function public.hospital_create_invoice(p_hospital_id uuid,p_patient_id uuid,p_encounter_id uuid default null,p_admission_id uuid default null,p_due_date date default null,p_notes text default null,p_lines jsonb default '[]'::jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_user uuid:=auth.uid(); v_invoice_id uuid; v_invoice_number text; v_line jsonb; v_service public.hospital_billing_services%rowtype;
 v_qty numeric; v_discount numeric; v_subtotal numeric:=0; v_discount_total numeric:=0; v_tax_total numeric:=0;
 v_line_subtotal numeric; v_line_tax numeric; v_line_total numeric; v_prepared_lines jsonb:='[]'::jsonb; v_count integer:=0;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant','receptionist']::text[]) then raise exception 'Not authorised to create invoices'; end if;
 if coalesce(jsonb_typeof(p_lines),'')<>'array' or jsonb_array_length(p_lines)=0 then raise exception 'At least one invoice line is required'; end if;
 perform 1 from public.hospital_patients where hospital_id=p_hospital_id and id=p_patient_id and is_active=true;
 if not found then raise exception 'Active patient record not found in this hospital'; end if;
 if p_encounter_id is not null then perform 1 from public.hospital_encounters where hospital_id=p_hospital_id and id=p_encounter_id and patient_id=p_patient_id; if not found then raise exception 'Encounter does not belong to this patient and hospital'; end if; end if;
 if p_admission_id is not null then perform 1 from public.hospital_admissions where hospital_id=p_hospital_id and id=p_admission_id and patient_id=p_patient_id; if not found then raise exception 'Admission does not belong to this patient and hospital'; end if; end if;
 for v_line in select value from jsonb_array_elements(p_lines) as x(value) loop
  v_count:=v_count+1;
  if coalesce(v_line->>'service_id','')='' then raise exception 'Invoice line % requires a service',v_count; end if;
  select * into v_service from public.hospital_billing_services where hospital_id=p_hospital_id and id=(v_line->>'service_id')::uuid and active=true for share;
  if not found then raise exception 'Invoice line % references an inactive or unavailable service',v_count; end if;
  v_qty:=coalesce((v_line->>'quantity')::numeric,0); v_discount:=coalesce((v_line->>'discount_amount')::numeric,0);
  if v_qty<=0 then raise exception 'Invoice line % quantity must be greater than zero',v_count; end if;
  v_line_subtotal:=round(v_qty*v_service.unit_price,2);
  if v_discount<0 or v_discount>v_line_subtotal then raise exception 'Invoice line % has an invalid discount',v_count; end if;
  v_line_tax:=round((v_line_subtotal-v_discount)*v_service.tax_rate/100,2); v_line_total:=v_line_subtotal-v_discount+v_line_tax;
  v_prepared_lines:=v_prepared_lines||jsonb_build_array(jsonb_build_object('service_id',v_service.id,'description',v_service.name,'quantity',v_qty,'unit_price',v_service.unit_price,'discount_amount',v_discount,'tax_rate',v_service.tax_rate,'line_subtotal',v_line_subtotal,'line_tax',v_line_tax,'line_total',v_line_total));
  v_subtotal:=v_subtotal+v_line_subtotal; v_discount_total:=v_discount_total+v_discount; v_tax_total:=v_tax_total+v_line_tax;
 end loop;
 v_invoice_number:='INV-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,5); v_invoice_id:=gen_random_uuid();
 insert into public.hospital_invoices(hospital_id,id,invoice_number,patient_id,encounter_id,admission_id,status,currency,subtotal,discount_total,tax_total,total,amount_paid,balance_due,due_date,notes,created_by)
 values(p_hospital_id,v_invoice_id,v_invoice_number,p_patient_id,p_encounter_id,p_admission_id,'open','UGX',v_subtotal,v_discount_total,v_tax_total,v_subtotal-v_discount_total+v_tax_total,0,v_subtotal-v_discount_total+v_tax_total,p_due_date,p_notes,v_user);
 for v_line in select value from jsonb_array_elements(v_prepared_lines) as x(value) loop
  insert into public.hospital_invoice_items(hospital_id,invoice_id,service_id,description,quantity,unit_price,discount_amount,tax_rate,line_subtotal,line_tax,line_total)
  values(p_hospital_id,v_invoice_id,(v_line->>'service_id')::uuid,v_line->>'description',(v_line->>'quantity')::numeric,(v_line->>'unit_price')::numeric,(v_line->>'discount_amount')::numeric,(v_line->>'tax_rate')::numeric,(v_line->>'line_subtotal')::numeric,(v_line->>'line_tax')::numeric,(v_line->>'line_total')::numeric);
 end loop;
 return v_invoice_id;
end $$;
revoke all on function public.hospital_create_invoice(uuid,uuid,uuid,uuid,date,text,jsonb) from public,anon;
grant execute on function public.hospital_create_invoice(uuid,uuid,uuid,uuid,date,text,jsonb) to authenticated;
create or replace function public.hospital_post_invoice_payment(p_hospital_id uuid,p_invoice_id uuid,p_amount numeric,p_payment_method text,p_reference text default null,p_notes text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_invoice public.hospital_invoices%rowtype; v_payment_id uuid;
begin
 if p_amount is null or p_amount<=0 then raise exception 'Payment amount must be greater than zero'; end if;
 if p_payment_method not in ('cash','mobile_money','bank_transfer','card','insurance','other') then raise exception 'Unsupported payment method'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]) then raise exception 'Only finance staff may post invoice payments'; end if;
 select * into v_invoice from public.hospital_invoices where hospital_id=p_hospital_id and id=p_invoice_id for update;
 if not found or v_invoice.status='void' then raise exception 'Open invoice not found'; end if;
 if p_amount>v_invoice.balance_due then raise exception 'Payment exceeds the outstanding invoice balance'; end if;
 insert into public.hospital_payments(hospital_id,payment_number,invoice_id,payment_method,amount,currency,reference,notes,received_by)
 values(p_hospital_id,'PAY-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,5),p_invoice_id,p_payment_method,p_amount,'UGX',p_reference,p_notes,auth.uid()) returning id into v_payment_id;
 update public.hospital_invoices set amount_paid=amount_paid+p_amount,balance_due=balance_due-p_amount,status=case when balance_due-p_amount=0 then 'paid' else 'part_paid' end,updated_at=now() where hospital_id=p_hospital_id and id=p_invoice_id;
 return v_payment_id;
end $$;
revoke all on function public.hospital_post_invoice_payment(uuid,uuid,numeric,text,text,text) from public,anon;
grant execute on function public.hospital_post_invoice_payment(uuid,uuid,numeric,text,text,text) to authenticated;
create or replace function public.hospital_void_invoice(p_hospital_id uuid,p_invoice_id uuid,p_reason text)
returns void language plpgsql security invoker set search_path='' as $$
declare v_invoice public.hospital_invoices%rowtype;
begin
 if coalesce(trim(p_reason),'')='' then raise exception 'A void reason is required'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]) then raise exception 'Not authorised to void invoices'; end if;
 select * into v_invoice from public.hospital_invoices where hospital_id=p_hospital_id and id=p_invoice_id for update;
 if not found or v_invoice.status='void' then raise exception 'Active invoice not found'; end if;
 if v_invoice.amount_paid>0 then raise exception 'Invoices with payments must have the payment reversed before voiding'; end if;
 update public.hospital_invoices set status='void',voided_by=auth.uid(),voided_at=now(),void_reason=p_reason,updated_at=now() where hospital_id=p_hospital_id and id=p_invoice_id;
end $$;
revoke all on function public.hospital_void_invoice(uuid,uuid,text) from public,anon;
grant execute on function public.hospital_void_invoice(uuid,uuid,text) to authenticated;
create or replace function public.hospital_reverse_invoice_payment(p_hospital_id uuid,p_payment_id uuid,p_reason text)
returns void language plpgsql security invoker set search_path='' as $$
declare v_payment public.hospital_payments%rowtype; v_invoice public.hospital_invoices%rowtype; v_remaining numeric;
begin
 if coalesce(trim(p_reason),'')='' then raise exception 'A payment reversal reason is required'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]) then raise exception 'Not authorised to reverse invoice payments'; end if;
 select * into v_payment from public.hospital_payments where hospital_id=p_hospital_id and id=p_payment_id for update;
 if not found or v_payment.status<>'posted' then raise exception 'Posted payment not found'; end if;
 select * into v_invoice from public.hospital_invoices where hospital_id=p_hospital_id and id=v_payment.invoice_id for update;
 if not found then raise exception 'Invoice not found'; end if;
 update public.hospital_payments set status='reversed',reversed_by=auth.uid(),reversed_at=now(),reversal_reason=p_reason where hospital_id=p_hospital_id and id=p_payment_id;
 v_remaining:=greatest(v_invoice.amount_paid-v_payment.amount,0);
 update public.hospital_invoices set amount_paid=v_remaining,balance_due=total-v_remaining,status=case when v_remaining=0 then 'open' when total-v_remaining=0 then 'paid' else 'part_paid' end,updated_at=now() where hospital_id=p_hospital_id and id=v_invoice.id and status<>'void';
end $$;
revoke all on function public.hospital_reverse_invoice_payment(uuid,uuid,text) from public,anon;
grant execute on function public.hospital_reverse_invoice_payment(uuid,uuid,text) to authenticated;