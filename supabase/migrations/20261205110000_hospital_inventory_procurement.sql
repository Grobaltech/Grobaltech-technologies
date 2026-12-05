-- Hospital inventory, suppliers, procurement, goods receiving and store ledger.
-- Pharmacy-linked inventory items receive directly into the existing pharmacy batch ledger.
create table public.hospital_inventory_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 sku text not null, name text not null, category text not null default 'general', unit text not null default 'piece',
 reorder_level numeric(14,3) not null default 0 check(reorder_level >= 0), medication_id uuid,
 active boolean not null default true, created_by uuid references auth.users(id), created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,sku),
 constraint hospital_inventory_items_medication_tenant_fk foreign key(hospital_id,medication_id) references public.hospital_medications(hospital_id,id) on delete restrict
);
create unique index hospital_inventory_items_medication_unique on public.hospital_inventory_items(hospital_id,medication_id) where medication_id is not null;
create table public.hospital_stores (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 name text not null, store_type text not null default 'general', location text, active boolean not null default true, created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,name)
);
create table public.hospital_suppliers (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 supplier_code text not null, name text not null, contact_person text, phone text, email text, address text, tax_number text, payment_terms text,
 active boolean not null default true, created_at timestamptz not null default now(), unique(hospital_id,id), unique(hospital_id,supplier_code)
);
create table public.hospital_purchase_requests (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 request_number text not null, requested_by uuid not null references auth.users(id), needed_by date, justification text,
 status text not null default 'pending' check(status in ('pending','approved','rejected','ordered','cancelled')),
 reviewed_by uuid references auth.users(id), reviewed_at timestamptz, review_notes text, created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,request_number)
);
create table public.hospital_purchase_request_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 request_id uuid not null, item_id uuid not null, quantity numeric(14,3) not null check(quantity>0),
 estimated_unit_cost numeric(14,2) not null default 0 check(estimated_unit_cost>=0), notes text, created_at timestamptz not null default now(),
 foreign key(hospital_id,request_id) references public.hospital_purchase_requests(hospital_id,id) on delete cascade,
 foreign key(hospital_id,item_id) references public.hospital_inventory_items(hospital_id,id) on delete restrict
);
create table public.hospital_purchase_orders (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 order_number text not null, supplier_id uuid not null, request_id uuid,
 status text not null default 'issued' check(status in ('draft','issued','part_received','received','cancelled')),
 ordered_at timestamptz not null default now(), expected_at date, notes text, created_by uuid references auth.users(id), created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,order_number),
 foreign key(hospital_id,supplier_id) references public.hospital_suppliers(hospital_id,id),
 foreign key(hospital_id,request_id) references public.hospital_purchase_requests(hospital_id,id)
);
create table public.hospital_purchase_order_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 purchase_order_id uuid not null, item_id uuid not null, quantity_ordered numeric(14,3) not null check(quantity_ordered>0),
 quantity_received numeric(14,3) not null default 0 check(quantity_received>=0 and quantity_received<=quantity_ordered),
 unit_cost numeric(14,2) not null default 0 check(unit_cost>=0), notes text, created_at timestamptz not null default now(),
 unique(hospital_id,id),
 foreign key(hospital_id,purchase_order_id) references public.hospital_purchase_orders(hospital_id,id) on delete cascade,
 foreign key(hospital_id,item_id) references public.hospital_inventory_items(hospital_id,id)
);
create table public.hospital_goods_receipts (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 receipt_number text not null, purchase_order_id uuid not null, received_by uuid not null references auth.users(id),
 received_at timestamptz not null default now(), supplier_delivery_note text, notes text, created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,receipt_number),
 foreign key(hospital_id,purchase_order_id) references public.hospital_purchase_orders(hospital_id,id)
);
create table public.hospital_goods_receipt_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 receipt_id uuid not null, purchase_order_item_id uuid not null, item_id uuid not null, store_id uuid not null,
 quantity numeric(14,3) not null check(quantity>0), batch_number text, expiry_date date, unit_cost numeric(14,2) not null default 0 check(unit_cost>=0),
 created_at timestamptz not null default now(),
 foreign key(hospital_id,receipt_id) references public.hospital_goods_receipts(hospital_id,id) on delete cascade,
 foreign key(hospital_id,purchase_order_item_id) references public.hospital_purchase_order_items(hospital_id,id),
 foreign key(hospital_id,item_id) references public.hospital_inventory_items(hospital_id,id),
 foreign key(hospital_id,store_id) references public.hospital_stores(hospital_id,id)
);
create table public.hospital_inventory_movements (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 item_id uuid not null, store_id uuid not null, movement_type text not null check(movement_type in ('receipt','issue','transfer_in','transfer_out','adjustment','return')),
 quantity_delta numeric(14,3) not null check(quantity_delta<>0), unit_cost numeric(14,2) not null default 0,
 reference_id uuid, notes text, actor_id uuid references auth.users(id), created_at timestamptz not null default now(),
 foreign key(hospital_id,item_id) references public.hospital_inventory_items(hospital_id,id),
 foreign key(hospital_id,store_id) references public.hospital_stores(hospital_id,id)
);
create table public.hospital_inventory_transfers (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 transfer_number text not null, item_id uuid not null, from_store_id uuid not null, to_store_id uuid not null,
 quantity numeric(14,3) not null check(quantity>0), status text not null default 'completed' check(status in ('pending','completed','cancelled')),
 notes text, created_by uuid references auth.users(id), created_at timestamptz not null default now(),
 check(from_store_id<>to_store_id), unique(hospital_id,transfer_number),
 foreign key(hospital_id,item_id) references public.hospital_inventory_items(hospital_id,id),
 foreign key(hospital_id,from_store_id) references public.hospital_stores(hospital_id,id),
 foreign key(hospital_id,to_store_id) references public.hospital_stores(hospital_id,id)
);
do $$
declare t text;
begin
 foreach t in array array['hospital_inventory_items','hospital_stores','hospital_suppliers','hospital_purchase_requests','hospital_purchase_request_items','hospital_purchase_orders','hospital_purchase_order_items','hospital_goods_receipts','hospital_goods_receipt_items','hospital_inventory_movements','hospital_inventory_transfers'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('create policy hospital_inventory_read on public.%I for select to authenticated using (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''pharmacist'',''accountant'',''auditor'']::text[]))',t);
  execute format('create policy hospital_inventory_write on public.%I for all to authenticated using (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''pharmacist'',''accountant'']::text[])) with check (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''pharmacist'',''accountant'']::text[]))',t);
  execute format('create trigger hospital_audit after insert or update or delete on public.%I for each row execute function private.capture_hospital_audit()',t);
 end loop;
end $$;
create or replace function public.hospital_review_purchase_request(p_hospital_id uuid,p_request_id uuid,p_decision text,p_notes text default null)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if p_decision not in ('approved','rejected') then raise exception 'Decision must be approved or rejected'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin']::text[]) then raise exception 'Not authorised to review purchase requests'; end if;
 update public.hospital_purchase_requests set status=p_decision,reviewed_by=auth.uid(),reviewed_at=now(),review_notes=p_notes
 where hospital_id=p_hospital_id and id=p_request_id and status='pending';
 if not found then raise exception 'Pending purchase request not found'; end if;
end $$;
revoke all on function public.hospital_review_purchase_request(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_review_purchase_request(uuid,uuid,text,text) to authenticated;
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
  from public.hospital_purchase_orders po join public.hospital_suppliers s on s.hospital_id=po.hospital_id and s.id=po.supplier_id where po.hospital_id=p_hospital_id and po.id=v_item.purchase_order_id returning id into v_med_batch_id;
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
create or replace function public.hospital_transfer_inventory(p_hospital_id uuid,p_item_id uuid,p_from_store_id uuid,p_to_store_id uuid,p_quantity numeric,p_notes text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_available numeric; v_transfer_id uuid; v_user uuid:=auth.uid();
begin
 if p_quantity is null or p_quantity<=0 or p_from_store_id=p_to_store_id then raise exception 'Invalid transfer quantity or destination'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','pharmacist','accountant']::text[]) then raise exception 'Not authorised to transfer inventory'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_hospital_id::text||p_item_id::text||p_from_store_id::text));
 perform 1 from public.hospital_inventory_items where hospital_id=p_hospital_id and id=p_item_id;
 if not found then raise exception 'Inventory item not found'; end if;
 select coalesce(sum(quantity_delta),0) into v_available from public.hospital_inventory_movements where hospital_id=p_hospital_id and item_id=p_item_id and store_id=p_from_store_id;
 if v_available<p_quantity then raise exception 'Insufficient stock at source store'; end if;
 insert into public.hospital_inventory_transfers(hospital_id,transfer_number,item_id,from_store_id,to_store_id,quantity,status,notes,created_by)
 values(p_hospital_id,'TRF-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,5),p_item_id,p_from_store_id,p_to_store_id,p_quantity,'completed',p_notes,v_user) returning id into v_transfer_id;
 insert into public.hospital_inventory_movements(hospital_id,item_id,store_id,movement_type,quantity_delta,reference_id,notes,actor_id)
 values(p_hospital_id,p_item_id,p_from_store_id,'transfer_out',-p_quantity,v_transfer_id,p_notes,v_user),(p_hospital_id,p_item_id,p_to_store_id,'transfer_in',p_quantity,v_transfer_id,p_notes,v_user);
 return v_transfer_id;
end $$;
revoke all on function public.hospital_transfer_inventory(uuid,uuid,uuid,uuid,numeric,text) from public,anon;
grant execute on function public.hospital_transfer_inventory(uuid,uuid,uuid,uuid,numeric,text) to authenticated;
