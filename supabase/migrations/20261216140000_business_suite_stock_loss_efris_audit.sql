-- Record stock shrinkage as a distinct, auditable stock-out reason for tax evidence.
begin;
alter table public.business_suite_stock_movements
  add column if not exists reason_code text,
  add column if not exists efris_sync_status text not null default 'not_applicable',
  add column if not exists evidence_reference text;
alter table public.business_suite_stock_movements
  drop constraint if exists business_suite_stock_movements_reason_code_check;
alter table public.business_suite_stock_movements
  add constraint business_suite_stock_movements_reason_code_check
  check (reason_code is null or reason_code in ('spoilage','expiry','theft','damage','other')) not valid;
alter table public.business_suite_stock_movements
  drop constraint if exists business_suite_stock_movements_efris_sync_status_check;
alter table public.business_suite_stock_movements
  add constraint business_suite_stock_movements_efris_sync_status_check
  check (efris_sync_status in ('not_applicable','pending_review','queued','submitted','rejected','failed')) not valid;

create or replace function public.business_suite_record_stock_loss(
  p_tenant_id uuid,
  p_warehouse_id uuid,
  p_item_id uuid,
  p_quantity numeric,
  p_reason text,
  p_notes text default null,
  p_evidence_reference text default null
) returns table(movement_id uuid,resulting_stock numeric,movement_quantity numeric)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_movement_id uuid;
  v_resulting_stock numeric;
  v_movement_quantity numeric;
begin
  if auth.uid() is null then raise exception 'Authentication is required to record stock losses.'; end if;
  if not private.has_business_suite_access(p_tenant_id,array['owner','admin','manager','inventory_manager']::text[]) then
    raise exception 'You do not have permission to record stock losses for this company.';
  end if;
  if p_reason not in ('spoilage','expiry','theft','damage','other') then raise exception 'Select a valid stock loss reason.'; end if;
  if p_notes is null or length(trim(p_notes)) < 5 then raise exception 'Provide a short explanation for the stock loss.'; end if;
  select movement_id,resulting_stock,movement_quantity
    into v_movement_id,v_resulting_stock,v_movement_quantity
  from public.business_suite_post_stock_movement(p_tenant_id,p_warehouse_id,p_item_id,'out',p_quantity,p_notes);
  update public.business_suite_stock_movements
    set reference_type='stock_loss',reason_code=p_reason,
        efris_sync_status='pending_review',
        evidence_reference=nullif(trim(coalesce(p_evidence_reference,'')),'')
    where id=v_movement_id and tenant_id=p_tenant_id;
  return query select v_movement_id,v_resulting_stock,v_movement_quantity;
end;
$$;
revoke all on function public.business_suite_record_stock_loss(uuid,uuid,uuid,numeric,text,text,text) from public,anon;
grant execute on function public.business_suite_record_stock_loss(uuid,uuid,uuid,numeric,text,text,text) to authenticated;
commit;