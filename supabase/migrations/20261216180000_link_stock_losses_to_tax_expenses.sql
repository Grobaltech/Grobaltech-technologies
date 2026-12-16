-- Link stock write-offs to the tax evidence register without auto-approving deductions.
begin;
alter table public.business_suite_tax_expenses
  add column if not exists source_type text,
  add column if not exists source_id uuid;
alter table public.business_suite_tax_expenses
  drop constraint if exists business_suite_tax_expenses_payment_check;
alter table public.business_suite_tax_expenses
  add constraint business_suite_tax_expenses_payment_check
  check(payment_status in ('unpaid','partially_paid','paid','void','not_applicable')) not valid;
create unique index if not exists business_suite_tax_expenses_source_uq
  on public.business_suite_tax_expenses(tenant_id,source_type,source_id)
  where source_id is not null;

create or replace function public.business_suite_record_stock_loss(
 p_tenant_id uuid,p_warehouse_id uuid,p_item_id uuid,p_quantity numeric,p_reason text,
 p_notes text default null,p_evidence_reference text default null
) returns table(movement_id uuid,resulting_stock numeric,movement_quantity numeric)
language plpgsql security definer set search_path=public,private as $$
declare
 v_movement_id uuid;v_resulting_stock numeric;v_movement_quantity numeric;
 v_item_name text;v_unit_cost numeric;v_currency text:='UGX';v_total_cost numeric;
begin
 if auth.uid() is null then raise exception 'Authentication is required to record stock losses.'; end if;
 if not private.has_business_suite_access(p_tenant_id,array['owner','admin','manager','inventory_manager']::text[]) then
  raise exception 'You do not have permission to record stock losses for this company.';
 end if;
 if p_reason not in ('spoilage','expiry','theft','damage','other') then raise exception 'Select a valid stock loss reason.'; end if;
 if p_notes is null or length(trim(p_notes))<5 then raise exception 'Provide a short explanation for the stock loss.'; end if;
 select name,coalesce(cost_price,0) into v_item_name,v_unit_cost
 from public.business_suite_items where tenant_id=p_tenant_id and id=p_item_id;
 if v_item_name is null then raise exception 'Product not found for this company.'; end if;
 select coalesce((value::jsonb->>'currencyCode'),'UGX') into v_currency
 from public.business_suite_settings where tenant_id=p_tenant_id and key='workspace.regional'
 limit 1;
 select movement_id,resulting_stock,movement_quantity into v_movement_id,v_resulting_stock,v_movement_quantity
 from public.business_suite_post_stock_movement(p_tenant_id,p_warehouse_id,p_item_id,'out',p_quantity,p_notes);
 update public.business_suite_stock_movements
 set reference_type='stock_loss',reason_code=p_reason,efris_sync_status='pending_review',
     evidence_reference=nullif(trim(coalesce(p_evidence_reference,'')),'')
 where id=v_movement_id and tenant_id=p_tenant_id;
 v_total_cost:=round(v_unit_cost*p_quantity,2);
 if v_total_cost>0 then
  insert into public.business_suite_tax_expenses(
   tenant_id,expense_date,category_code,description,currency_code,gross_amount,vat_amount,
   income_tax_treatment,input_vat_status,supporting_document_reference,payment_status,
   source_type,source_id,created_by,updated_at
  ) values (
   p_tenant_id,current_date,'stock_loss',
   'Inventory write-off: '||v_item_name||' ('||p_reason||') — '||trim(p_notes),
   coalesce(nullif(v_currency,''),'UGX'),v_total_cost,0,'pending_review','not_applicable',
   nullif(trim(coalesce(p_evidence_reference,'')),''),'not_applicable','stock_loss',v_movement_id,auth.uid(),now()
  ) on conflict do nothing;
 end if;
 return query select v_movement_id,v_resulting_stock,v_movement_quantity;
end;
$$;
commit;