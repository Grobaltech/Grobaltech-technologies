-- Controlled inventory adjustments, supplier returns and stock-count reconciliation.
create table public.hospital_inventory_adjustments (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 adjustment_number text not null, reason text not null, status text not null default 'pending' check(status in ('pending','approved','rejected','cancelled')),
 requested_by uuid not null references auth.users(id), reviewed_by uuid references auth.users(id), reviewed_at timestamptz, review_notes text,
 created_at timestamptz not null default now(), unique(hospital_id,id), unique(hospital_id,adjustment_number)
);
create table public.hospital_inventory_adjustment_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 adjustment_id uuid not null, item_id uuid not null, store_id uuid not null, quantity_delta numeric(14,3) not null check(quantity_delta<>0),
 unit_cost numeric(14,2) not null default 0 check(unit_cost>=0), notes text,
 foreign key(hospital_id,adjustment_id) references public.hospital_inventory_adjustments(hospital_id,id) on delete cascade,
 foreign key(hospital_id,item_id) references public.hospital_inventory_items(hospital_id,id),
 foreign key(hospital_id,store_id) references public.hospital_stores(hospital_id,id)
);
create table public.hospital_inventory_returns (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 return_number text not null, supplier_id uuid not null, item_id uuid not null, store_id uuid not null,
 quantity numeric(14,3) not null check(quantity>0), reason text not null, status text not null default 'processed' check(status in ('processed','cancelled')),
 processed_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 unique(hospital_id,return_number),
 foreign key(hospital_id,supplier_id) references public.hospital_suppliers(hospital_id,id),
 foreign key(hospital_id,item_id) references public.hospital_inventory_items(hospital_id,id),
 foreign key(hospital_id,store_id) references public.hospital_stores(hospital_id,id)
);
create table public.hospital_stock_count_sessions (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 session_number text not null, store_id uuid not null, status text not null default 'open' check(status in ('open','posted','cancelled')),
 notes text, created_by uuid not null references auth.users(id), posted_by uuid references auth.users(id), posted_at timestamptz,
 created_at timestamptz not null default now(), unique(hospital_id,id), unique(hospital_id,session_number),
 foreign key(hospital_id,store_id) references public.hospital_stores(hospital_id,id)
);
create table public.hospital_stock_count_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 session_id uuid not null, item_id uuid not null, expected_quantity numeric(14,3) not null, counted_quantity numeric(14,3) not null check(counted_quantity>=0),
 variance numeric(14,3) generated always as (counted_quantity-expected_quantity) stored,
 notes text, counted_by uuid not null references auth.users(id), counted_at timestamptz not null default now(),
 unique(hospital_id,session_id,item_id),
 foreign key(hospital_id,session_id) references public.hospital_stock_count_sessions(hospital_id,id) on delete cascade,
 foreign key(hospital_id,item_id) references public.hospital_inventory_items(hospital_id,id)
);
do $$
declare t text;
begin
 foreach t in array array['hospital_inventory_adjustments','hospital_inventory_adjustment_items','hospital_inventory_returns','hospital_stock_count_sessions','hospital_stock_count_items'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('create policy hospital_inventory_read on public.%I for select to authenticated using (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''pharmacist'',''accountant'',''auditor'']::text[]))',t);
  execute format('create policy hospital_inventory_write on public.%I for all to authenticated using (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''pharmacist'',''accountant'']::text[])) with check (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''pharmacist'',''accountant'']::text[]))',t);
  execute format('create trigger hospital_audit after insert or update or delete on public.%I for each row execute function private.capture_hospital_audit()',t);
 end loop;
end $$;
create or replace function public.hospital_review_inventory_adjustment(p_hospital_id uuid,p_adjustment_id uuid,p_decision text,p_notes text default null)
returns void language plpgsql security invoker set search_path='' as $$
declare v_adj public.hospital_inventory_adjustments%rowtype; v_line record;
begin
 if p_decision not in ('approved','rejected') then raise exception 'Decision must be approved or rejected'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin']::text[]) then raise exception 'Not authorised to review inventory adjustments'; end if;
 select * into v_adj from public.hospital_inventory_adjustments where hospital_id=p_hospital_id and id=p_adjustment_id for update;
 if not found or v_adj.status<>'pending' then raise exception 'Pending adjustment not found'; end if;
 if p_decision='approved' then
  for v_line in select * from public.hospital_inventory_adjustment_items where hospital_id=p_hospital_id and adjustment_id=p_adjustment_id loop
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_hospital_id::text||v_line.item_id::text||v_line.store_id::text));
   if v_line.quantity_delta<0 and (select coalesce(sum(quantity_delta),0) from public.hospital_inventory_movements where hospital_id=p_hospital_id and item_id=v_line.item_id and store_id=v_line.store_id)<abs(v_line.quantity_delta) then
    raise exception 'Adjustment would make stock negative for item %',v_line.item_id;
   end if;
   insert into public.hospital_inventory_movements(hospital_id,item_id,store_id,movement_type,quantity_delta,unit_cost,reference_id,notes,actor_id)
   values(p_hospital_id,v_line.item_id,v_line.store_id,'adjustment',v_line.quantity_delta,v_line.unit_cost,p_adjustment_id,coalesce(v_line.notes,v_adj.reason),auth.uid());
  end loop;
 end if;
 update public.hospital_inventory_adjustments set status=p_decision,reviewed_by=auth.uid(),reviewed_at=now(),review_notes=p_notes where hospital_id=p_hospital_id and id=p_adjustment_id;
end $$;
revoke all on function public.hospital_review_inventory_adjustment(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_review_inventory_adjustment(uuid,uuid,text,text) to authenticated;
create or replace function public.hospital_process_supplier_return(p_hospital_id uuid,p_supplier_id uuid,p_item_id uuid,p_store_id uuid,p_quantity numeric,p_reason text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_available numeric; v_return_id uuid; v_unit_cost numeric:=0;
begin
 if p_quantity is null or p_quantity<=0 or coalesce(trim(p_reason),'')='' then raise exception 'Return quantity and reason are required'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','pharmacist','accountant']::text[]) then raise exception 'Not authorised to return stock'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_hospital_id::text||p_item_id::text||p_store_id::text));
 perform 1 from public.hospital_suppliers where hospital_id=p_hospital_id and id=p_supplier_id and active=true;
 if not found then raise exception 'Active supplier not found'; end if;
 select coalesce(sum(quantity_delta),0) into v_available from public.hospital_inventory_movements where hospital_id=p_hospital_id and item_id=p_item_id and store_id=p_store_id;
 if v_available<p_quantity then raise exception 'Return exceeds available stock'; end if;
 select coalesce(sum(case when quantity_delta>0 then quantity_delta*unit_cost else 0 end)/nullif(sum(case when quantity_delta>0 then quantity_delta else 0 end),0),0)
 into v_unit_cost from public.hospital_inventory_movements where hospital_id=p_hospital_id and item_id=p_item_id;
 insert into public.hospital_inventory_returns(hospital_id,return_number,supplier_id,item_id,store_id,quantity,reason,processed_by)
 values(p_hospital_id,'RET-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,5),p_supplier_id,p_item_id,p_store_id,p_quantity,p_reason,auth.uid()) returning id into v_return_id;
 insert into public.hospital_inventory_movements(hospital_id,item_id,store_id,movement_type,quantity_delta,unit_cost,reference_id,notes,actor_id)
 values(p_hospital_id,p_item_id,p_store_id,'return',-p_quantity,v_unit_cost,v_return_id,p_reason,auth.uid());
 return v_return_id;
end $$;
revoke all on function public.hospital_process_supplier_return(uuid,uuid,uuid,uuid,numeric,text) from public,anon;
grant execute on function public.hospital_process_supplier_return(uuid,uuid,uuid,uuid,numeric,text) to authenticated;
create or replace function public.hospital_record_stock_count(p_hospital_id uuid,p_session_id uuid,p_item_id uuid,p_counted_quantity numeric,p_notes text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_session public.hospital_stock_count_sessions%rowtype; v_expected numeric; v_line_id uuid;
begin
 if p_counted_quantity is null or p_counted_quantity<0 then raise exception 'Counted quantity cannot be negative'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','pharmacist','accountant']::text[]) then raise exception 'Not authorised to record stock counts'; end if;
 select * into v_session from public.hospital_stock_count_sessions where hospital_id=p_hospital_id and id=p_session_id for update;
 if not found or v_session.status<>'open' then raise exception 'Open stock count session not found'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_hospital_id::text||p_item_id::text||v_session.store_id::text));
 select coalesce(sum(quantity_delta),0) into v_expected from public.hospital_inventory_movements where hospital_id=p_hospital_id and item_id=p_item_id and store_id=v_session.store_id;
 insert into public.hospital_stock_count_items(hospital_id,session_id,item_id,expected_quantity,counted_quantity,notes,counted_by)
 values(p_hospital_id,p_session_id,p_item_id,v_expected,p_counted_quantity,p_notes,auth.uid())
 on conflict(hospital_id,session_id,item_id) do update set counted_quantity=excluded.counted_quantity,notes=excluded.notes,counted_by=auth.uid(),counted_at=now()
 returning id into v_line_id;
 return v_line_id;
end $$;
revoke all on function public.hospital_record_stock_count(uuid,uuid,uuid,numeric,text) from public,anon;
grant execute on function public.hospital_record_stock_count(uuid,uuid,uuid,numeric,text) to authenticated;
create or replace function public.hospital_post_stock_count(p_hospital_id uuid,p_session_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare v_session public.hospital_stock_count_sessions%rowtype; v_line record;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin']::text[]) then raise exception 'Only a hospital owner or administrator may post stock counts'; end if;
 select * into v_session from public.hospital_stock_count_sessions where hospital_id=p_hospital_id and id=p_session_id for update;
 if not found or v_session.status<>'open' then raise exception 'Open stock count session not found'; end if;
 for v_line in select * from public.hospital_stock_count_items where hospital_id=p_hospital_id and session_id=p_session_id loop
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_hospital_id::text||v_line.item_id::text||v_session.store_id::text));
  if v_line.variance<>0 then
   if v_line.variance<0 and (select coalesce(sum(quantity_delta),0) from public.hospital_inventory_movements where hospital_id=p_hospital_id and item_id=v_line.item_id and store_id=v_session.store_id)<abs(v_line.variance) then raise exception 'Count variance would make stock negative'; end if;
   insert into public.hospital_inventory_movements(hospital_id,item_id,store_id,movement_type,quantity_delta,reference_id,notes,actor_id)
   values(p_hospital_id,v_line.item_id,v_session.store_id,'adjustment',v_line.variance,p_session_id,'Stock count reconciliation',auth.uid());
  end if;
 end loop;
 update public.hospital_stock_count_sessions set status='posted',posted_by=auth.uid(),posted_at=now() where hospital_id=p_hospital_id and id=p_session_id;
end $$;
revoke all on function public.hospital_post_stock_count(uuid,uuid) from public,anon;
grant execute on function public.hospital_post_stock_count(uuid,uuid) to authenticated;
