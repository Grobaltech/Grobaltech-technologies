-- Procurement extension: supplier quotations, invoice register and controlled payment matching.
create table if not exists public.hospital_supplier_quotations (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 supplier_id uuid not null, request_id uuid, quotation_number text not null, quotation_date date not null default current_date,
 valid_until date, currency text not null default 'UGX', status text not null default 'received' check(status in ('received','shortlisted','selected','rejected','expired')),
 notes text, created_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,quotation_number), check(valid_until is null or valid_until>=quotation_date)
);
create table if not exists public.hospital_supplier_quotation_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 quotation_id uuid not null, item_id uuid not null, quantity numeric(14,3) not null check(quantity>0),
 unit_price numeric(14,2) not null check(unit_price>=0), tax_amount numeric(14,2) not null default 0 check(tax_amount>=0),
 notes text, created_at timestamptz not null default now(),
 foreign key(hospital_id,quotation_id) references public.hospital_supplier_quotations(hospital_id,id) on delete cascade,
 unique(hospital_id,id)
);
create table if not exists public.hospital_supplier_invoices (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 supplier_id uuid not null, purchase_order_id uuid, supplier_invoice_number text not null,
 invoice_date date not null default current_date, due_date date, currency text not null default 'UGX',
 subtotal numeric(14,2) not null check(subtotal>=0), tax_amount numeric(14,2) not null default 0 check(tax_amount>=0),
 total_amount numeric(14,2) generated always as(subtotal+tax_amount) stored,
 paid_amount numeric(14,2) not null default 0 check(paid_amount>=0 and paid_amount<=subtotal+tax_amount),
 status text not null default 'unpaid' check(status in ('unpaid','part_paid','paid','disputed','void')),
 notes text, recorded_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,supplier_id,supplier_invoice_number), check(due_date is null or due_date>=invoice_date)
);
create table if not exists public.hospital_supplier_invoice_payments (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 supplier_invoice_id uuid not null, amount numeric(14,2) not null check(amount>0), payment_date date not null default current_date,
 payment_method text not null default 'bank_transfer' check(payment_method in ('cash','bank_transfer','mobile_money','cheque','other')),
 payment_reference text not null, notes text, recorded_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
 foreign key(hospital_id,supplier_invoice_id) references public.hospital_supplier_invoices(hospital_id,id),
 unique(hospital_id,id), unique(hospital_id,payment_reference)
);
create index if not exists hospital_supplier_quotations_request_idx on public.hospital_supplier_quotations(hospital_id,request_id,status);
create index if not exists hospital_supplier_invoices_due_idx on public.hospital_supplier_invoices(hospital_id,status,due_date);
create index if not exists hospital_supplier_invoice_payments_invoice_idx on public.hospital_supplier_invoice_payments(hospital_id,supplier_invoice_id,payment_date);
alter table public.hospital_supplier_quotations enable row level security;
alter table public.hospital_supplier_quotation_items enable row level security;
alter table public.hospital_supplier_invoices enable row level security;
alter table public.hospital_supplier_invoice_payments enable row level security;
create policy "hospital procurement quotations read" on public.hospital_supplier_quotations for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','pharmacist']));
create policy "hospital procurement quotations manage" on public.hospital_supplier_quotations for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','pharmacist'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','pharmacist']));
create policy "hospital procurement quote lines read" on public.hospital_supplier_quotation_items for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','pharmacist']));
create policy "hospital procurement quote lines manage" on public.hospital_supplier_quotation_items for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','pharmacist'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant','pharmacist']));
create policy "hospital supplier invoices read" on public.hospital_supplier_invoices for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']));
create policy "hospital supplier invoices create" on public.hospital_supplier_invoices for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']));
create policy "hospital supplier invoices update" on public.hospital_supplier_invoices for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']));
create policy "hospital supplier payments read" on public.hospital_supplier_invoice_payments for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']));
create policy "hospital supplier payments insert" on public.hospital_supplier_invoice_payments for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','accountant']));
grant select,insert,update,delete on public.hospital_supplier_quotations,public.hospital_supplier_quotation_items to authenticated;
grant select,insert,update on public.hospital_supplier_invoices to authenticated;
grant select,insert on public.hospital_supplier_invoice_payments to authenticated;
create or replace function public.hospital_record_supplier_invoice_payment(p_hospital_id uuid,p_invoice_id uuid,p_amount numeric,p_payment_date date,p_payment_method text,p_payment_reference text,p_notes text default null)
returns uuid language plpgsql security invoker set search_path=public,private as $$
declare v_invoice public.hospital_supplier_invoices%rowtype; v_payment_id uuid;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']) then raise exception 'Insufficient hospital finance permissions' using errcode='42501'; end if;
 if p_amount is null or p_amount<=0 or coalesce(trim(p_payment_reference),'')='' then raise exception 'A positive amount and payment reference are required'; end if;
 select * into v_invoice from public.hospital_supplier_invoices where hospital_id=p_hospital_id and id=p_invoice_id for update;
 if not found or v_invoice.status in ('paid','void','disputed') then raise exception 'Invoice is unavailable for payment'; end if;
 if v_invoice.paid_amount+p_amount>v_invoice.total_amount then raise exception 'Payment exceeds the outstanding invoice balance'; end if;
 insert into public.hospital_supplier_invoice_payments(hospital_id,supplier_invoice_id,amount,payment_date,payment_method,payment_reference,notes,recorded_by)
 values(p_hospital_id,p_invoice_id,p_amount,coalesce(p_payment_date,current_date),p_payment_method,p_payment_reference,p_notes,auth.uid()) returning id into v_payment_id;
 update public.hospital_supplier_invoices set paid_amount=paid_amount+p_amount,status=case when paid_amount+p_amount=total_amount then 'paid' else 'part_paid' end where hospital_id=p_hospital_id and id=p_invoice_id;
 return v_payment_id;
end $$;
revoke all on function public.hospital_record_supplier_invoice_payment(uuid,uuid,numeric,date,text,text,text) from public,anon;
grant execute on function public.hospital_record_supplier_invoice_payment(uuid,uuid,numeric,date,text,text,text) to authenticated;
create trigger hospital_supplier_quotations_audit after insert or update or delete on public.hospital_supplier_quotations for each row execute function private.capture_hospital_audit();
create trigger hospital_supplier_quotation_items_audit after insert or update or delete on public.hospital_supplier_quotation_items for each row execute function private.capture_hospital_audit();
create trigger hospital_supplier_invoices_audit after insert or update or delete on public.hospital_supplier_invoices for each row execute function private.capture_hospital_audit();
create trigger hospital_supplier_invoice_payments_audit after insert or update or delete on public.hospital_supplier_invoice_payments for each row execute function private.capture_hospital_audit();