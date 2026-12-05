-- Preserve one pharmacy batch across split goods-receipt notes.
create or replace function public.hospital_receive_purchase_order_item(p_hospital_id uuid,p_purchase_order_item_id uuid,p_store_id uuid,p_quantity numeric,p_batch_number text default null,p_expiry_date date default null,p_supplier_delivery_note text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_item public.hospital_purchase_order_items%rowtype; v_catalog public.hospital_inventory_items%rowtype; v_receipt_id uuid; v_user uuid:=auth.uid(); v_med_batch_id uuid;
begin
 if p_quantity is null or p_quantity<=0 then raise exception 'Received quantity must be greater than zero'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','pharmacist','accountant']::text[]) then raise exception 'Not authorised to receive inventory'; end if;
 select * into v_item from public.hospital_purchase_order_items where hospital_id=p_hospital_id and id=p_purchase_order_item_id for update;
 if not found then raise exception 'Purchase order line not found'; end if;
 if v_item.quantity_received+p_quantity>v_item.quantity_ordered then raise exception 'Received quantity exceeds outstanding order quantity'; end if;
 select * into v_catalog from public.hospital_inventory_items where hospital_id=p_hospital_id and id=v_item.item_id;
 if not found then raise exception 'Inventory item not found'; end if;
 if v_catalog.medication_id is not null and coalesce(p_batch_number,'')='' then raise exception 'A batch number is required for medicines'; end if;
 insert into public.hospital_goods_receipts(hospital_id,receipt_number,purchase_order_id,received_by,supplier_delivery_note)
 select p_hospital_id,'GRN-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,5),po.id,v_user,p_supplier_delivery_note
 from public.hospital_purchase_orders po where po.hospital_id=p_hospital_id and po.id=v_item.purchase_order_id returning id into v_receipt_id;
 insert into public.hospital_goods_receipt_items(hospital_id,receipt_id,purchase_order_item_id,item_id,store_id,quantity,batch_number,expiry_date,unit_cost)
 values(p_hospital_id,v_receipt_id,v_item.id,v_item.item_id,p_store_id,p_quantity,p_batch_number,p_expiry_date,v_item.unit_cost);
 update public.hospital_purchase_order_items set quantity_received=quantity_received+p_quantity where hospital_id=p_hospital_id and id=v_item.id;
 update public.hospital_purchase_orders po set status=case when not exists(select 1 from public.hospital_purchase_order_items x where x.hospital_id=p_hospital_id and x.purchase_order_id=po.id and x.quantity_received<x.quantity_ordered) then 'received' else 'part_received' end where po.hospital_id=p_hospital_id and po.id=v_item.purchase_order_id;
 if v_catalog.medication_id is not null then
  insert into public.hospital_pharmacy_batches(hospital_id,medication_id,batch_number,expiry_date,quantity_received,quantity_available,unit_cost,selling_price,supplier_name,created_by)
  select p_hospital_id,v_catalog.medication_id,p_batch_number,p_expiry_date,p_quantity,p_quantity,v_item.unit_cost,0,s.name,v_user
  from public.hospital_purchase_orders po join public.hospital_suppliers s on s.hospital_id=po.hospital_id and s.id=po.supplier_id where po.hospital_id=p_hospital_id and po.id=v_item.purchase_order_id
  on conflict(hospital_id,medication_id,batch_number) do update set
   quantity_received=public.hospital_pharmacy_batches.quantity_received+excluded.quantity_received,
   quantity_available=public.hospital_pharmacy_batches.quantity_available+excluded.quantity_available,
   unit_cost=case when public.hospital_pharmacy_batches.quantity_received+excluded.quantity_received>0 then ((public.hospital_pharmacy_batches.quantity_received*public.hospital_pharmacy_batches.unit_cost)+(excluded.quantity_received*excluded.unit_cost))/(public.hospital_pharmacy_batches.quantity_received+excluded.quantity_received) else excluded.unit_cost end
  returning id into v_med_batch_id;
  insert into public.hospital_pharmacy_stock_movements(hospital_id,batch_id,movement_type,quantity_delta,reference_id,notes,actor_id)
  values(p_hospital_id,v_med_batch_id,'receipt',p_quantity,v_receipt_id,'Goods received through procurement',v_user);
 else
  insert into public.hospital_inventory_movements(hospital_id,item_id,store_id,movement_type,quantity_delta,unit_cost,reference_id,notes,actor_id)
  values(p_hospital_id,v_item.item_id,p_store_id,'receipt',p_quantity,v_item.unit_cost,v_receipt_id,'Goods received through procurement',v_user);
 end if;
 return v_receipt_id;
end $$;
revoke all on function public.hospital_receive_purchase_order_item(uuid,uuid,uuid,numeric,text,date,text) from public,anon;
grant execute on function public.hospital_receive_purchase_order_item(uuid,uuid,uuid,numeric,text,date,text) to authenticated;