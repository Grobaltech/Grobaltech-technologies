create or replace function public.school_inventory_receive_purchase_request(p_school_id uuid,p_request_id uuid,p_store_id uuid)
returns void language plpgsql security invoker set search_path to ''
as $function$
declare req record; line record; remaining_qty numeric(14,3);
begin
 select r.request_code,r.status into req
 from public.school_inventory_purchase_requests r
 where r.school_id=p_school_id and r.id=p_request_id;
 if not found then raise exception 'Purchase request was not found or is not accessible'; end if;
 if req.status not in ('approved','partially_received') then raise exception 'Only approved purchase requests can be received'; end if;
 for line in
  select i.id,i.item_id,i.quantity,i.quantity_received,i.estimated_unit_cost
  from public.school_inventory_purchase_request_items i
  where i.school_id=p_school_id and i.request_id=p_request_id
  for update
 loop
  remaining_qty:=line.quantity-coalesce(line.quantity_received,0);
  if remaining_qty>0 then
   insert into public.school_inventory_movements(school_id,item_id,store_id,movement_type,quantity,unit_cost,movement_date,reference_number,purchase_request_id,notes,recorded_by)
   values(p_school_id,line.item_id,p_store_id,'receipt',remaining_qty,line.estimated_unit_cost,current_date,req.request_code,p_request_id,'Received against approved purchase request',(select auth.uid()));
   update public.school_inventory_purchase_request_items
   set quantity_received=line.quantity
   where school_id=p_school_id and id=line.id;
  end if;
 end loop;
 update public.school_inventory_purchase_requests
 set status='received',received_by=(select auth.uid()),received_at=now(),updated_at=now()
 where school_id=p_school_id and id=p_request_id;
end;
$function$;
revoke all on function public.school_inventory_receive_purchase_request(uuid,uuid,uuid) from public,anon;
grant execute on function public.school_inventory_receive_purchase_request(uuid,uuid,uuid) to authenticated;
