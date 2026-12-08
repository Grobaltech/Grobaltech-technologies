alter table public.school_inventory_purchase_request_items
 add column quantity_received numeric(14,3) not null default 0
 check(quantity_received>=0 and quantity_received<=quantity);
alter table public.school_inventory_purchase_requests
 add column received_by uuid references auth.users(id) on delete set null,
 add column received_at timestamptz;

create policy "storekeepers receive approved purchase requests" on public.school_inventory_purchase_requests for update to authenticated
 using (status in ('approved','partially_received') and private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[]) or private.is_platform_admin())
 with check (status in ('partially_received','received') and private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[]) or private.is_platform_admin());
create policy "storekeepers update received quantities" on public.school_inventory_purchase_request_items for update to authenticated
 using (exists(select 1 from public.school_inventory_purchase_requests r where r.school_id=school_inventory_purchase_request_items.school_id and r.id=school_inventory_purchase_request_items.request_id and r.status in ('approved','partially_received') and private.has_school_role(r.school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[])))
 with check (quantity_received>=0 and quantity_received<=quantity and exists(select 1 from public.school_inventory_purchase_requests r where r.school_id=school_inventory_purchase_request_items.school_id and r.id=school_inventory_purchase_request_items.request_id and r.status in ('approved','partially_received','received') and private.has_school_role(r.school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[])));
