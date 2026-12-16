create or replace function public.business_suite_post_stock_movement(
  p_tenant_id uuid,
  p_warehouse_id uuid,
  p_item_id uuid,
  p_type text,
  p_quantity numeric,
  p_notes text default null
)
returns table(movement_id uuid, resulting_stock numeric, movement_quantity numeric)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_current numeric;
  v_delta numeric;
  v_movement_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication is required to post stock movements.'; end if;
  if not private.has_business_suite_access(p_tenant_id, array['owner','admin','manager','inventory_manager']::text[]) then
    raise exception 'You do not have permission to manage inventory for this company.';
  end if;
  if p_type not in ('in','out','adjustment') then raise exception 'Unsupported stock movement type.'; end if;
  if p_quantity is null or p_quantity <= 0 then raise exception 'Quantity must be greater than zero.'; end if;
  if not exists (select 1 from public.business_suite_warehouses w where w.id=p_warehouse_id and w.tenant_id=p_tenant_id and w.is_active=true) then
    raise exception 'Select an active warehouse belonging to this company.';
  end if;
  if not exists (select 1 from public.business_suite_items i where i.id=p_item_id and i.tenant_id=p_tenant_id and i.is_active=true and i.track_stock=true) then
    raise exception 'Select an active stock-tracked product belonging to this company.';
  end if;
  insert into public.business_suite_warehouse_stock(tenant_id,warehouse_id,item_id,current_stock,reserved_stock,min_stock)
  values(p_tenant_id,p_warehouse_id,p_item_id,0,0,0)
  on conflict(tenant_id,warehouse_id,item_id) do nothing;
  select s.current_stock into v_current from public.business_suite_warehouse_stock s
  where s.tenant_id=p_tenant_id and s.warehouse_id=p_warehouse_id and s.item_id=p_item_id for update;
  if p_type='in' then v_delta:=p_quantity;
  elsif p_type='out' then v_delta:=-p_quantity;
  else v_delta:=p_quantity-v_current;
  end if;
  if v_delta=0 then raise exception 'The counted quantity matches the current balance; no adjustment is needed.'; end if;
  if v_current+v_delta<0 then raise exception 'This movement would make stock negative. Current stock: %, requested reduction: %.',v_current,abs(v_delta); end if;
  update public.business_suite_warehouse_stock s set current_stock=v_current+v_delta,updated_at=now()
  where s.tenant_id=p_tenant_id and s.warehouse_id=p_warehouse_id and s.item_id=p_item_id;
  insert into public.business_suite_stock_movements(tenant_id,warehouse_id,item_id,type,quantity,reference_type,notes,created_by)
  values(p_tenant_id,p_warehouse_id,p_item_id,p_type,v_delta,
    case when p_type='in' then 'manual_receipt' when p_type='out' then 'manual_issue' else 'stock_count' end,
    nullif(trim(coalesce(p_notes,'')),''),v_user_id)
  returning id into v_movement_id;
  return query select v_movement_id,v_current+v_delta,v_delta;
end;
$$;
revoke all on function public.business_suite_post_stock_movement(uuid,uuid,uuid,text,numeric,text) from public,anon;
grant execute on function public.business_suite_post_stock_movement(uuid,uuid,uuid,text,numeric,text) to authenticated;
