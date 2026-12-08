-- School inventory, purchasing and fixed-asset management.
create table public.school_inventory_categories (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 name text not null, description text, active boolean not null default true,
 created_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,name)
);
create table public.school_inventory_stores (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 name text not null, location text, store_code text, custodian_user_id uuid references auth.users(id) on delete set null,
 active boolean not null default true, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,name), unique(school_id,store_code)
);
create table public.school_inventory_items (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 category_id uuid, sku text, name text not null, description text,
 unit text not null default 'piece', reorder_level numeric(14,3) not null default 0 check(reorder_level>=0),
 active boolean not null default true, is_consumable boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,sku),
 foreign key(school_id,category_id) references public.school_inventory_categories(school_id,id) on delete set null (category_id)
);
create table public.school_inventory_suppliers (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 name text not null, contact_person text, phone text, email text, address text, tax_reference text,
 notes text, active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,name)
);
create table public.school_inventory_purchase_requests (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 request_code text not null, supplier_id uuid, purpose text not null,
 needed_by date, status text not null default 'draft' check(status in ('draft','submitted','approved','rejected','partially_received','received','cancelled')),
 requested_by uuid references auth.users(id) on delete set null,
 approved_by uuid references auth.users(id) on delete set null, approved_at timestamptz,
 decision_notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,request_code),
 foreign key(school_id,supplier_id) references public.school_inventory_suppliers(school_id,id) on delete set null (supplier_id)
);
create table public.school_inventory_purchase_request_items (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 request_id uuid not null, item_id uuid not null,
 quantity numeric(14,3) not null check(quantity>0), estimated_unit_cost numeric(14,2) not null default 0 check(estimated_unit_cost>=0),
 notes text, created_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,request_id,item_id),
 foreign key(school_id,request_id) references public.school_inventory_purchase_requests(school_id,id) on delete cascade,
 foreign key(school_id,item_id) references public.school_inventory_items(school_id,id) on delete restrict
);
create table public.school_inventory_movements (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 item_id uuid not null, store_id uuid not null, movement_type text not null check(movement_type in ('opening','receipt','issue','adjustment_in','adjustment_out','return')),
 quantity numeric(14,3) not null check(quantity>0), unit_cost numeric(14,2) not null default 0 check(unit_cost>=0),
 movement_date date not null default current_date, reference_number text, purchase_request_id uuid,
 recipient text, purpose text, notes text, recorded_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 unique(school_id,id),
 foreign key(school_id,item_id) references public.school_inventory_items(school_id,id) on delete restrict,
 foreign key(school_id,store_id) references public.school_inventory_stores(school_id,id) on delete restrict,
 foreign key(school_id,purchase_request_id) references public.school_inventory_purchase_requests(school_id,id) on delete set null (purchase_request_id)
);
create table public.school_inventory_assets (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 asset_code text not null, name text not null, category_id uuid,
 serial_number text, description text, location text,
 purchase_date date, purchase_cost numeric(14,2) not null default 0 check(purchase_cost>=0),
 current_value numeric(14,2) check(current_value is null or current_value>=0),
 useful_life_months integer check(useful_life_months is null or useful_life_months>0),
 condition text not null default 'good' check(condition in ('new','good','fair','poor','damaged','written_off')),
 status text not null default 'active' check(status in ('active','under_maintenance','disposed','lost','written_off')),
 supplier_id uuid, assigned_to uuid references auth.users(id) on delete set null,
 notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,asset_code),
 foreign key(school_id,category_id) references public.school_inventory_categories(school_id,id) on delete set null (category_id),
 foreign key(school_id,supplier_id) references public.school_inventory_suppliers(school_id,id) on delete set null (supplier_id)
);
create table public.school_inventory_asset_maintenance (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 asset_id uuid not null, maintenance_date date not null default current_date,
 maintenance_type text not null, description text not null, provider text,
 cost numeric(14,2) not null default 0 check(cost>=0), next_due_on date,
 status text not null default 'completed' check(status in ('scheduled','in_progress','completed','cancelled')),
 recorded_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(),
 unique(school_id,id),
 foreign key(school_id,asset_id) references public.school_inventory_assets(school_id,id) on delete cascade
);

create index school_inventory_items_school_name on public.school_inventory_items(school_id,name);
create index school_inventory_movements_school_item_store on public.school_inventory_movements(school_id,item_id,store_id,movement_date);
create index school_inventory_requests_school_status on public.school_inventory_purchase_requests(school_id,status,created_at desc);
create index school_inventory_assets_school_status on public.school_inventory_assets(school_id,status);
create index school_inventory_maintenance_school_asset on public.school_inventory_asset_maintenance(school_id,asset_id,maintenance_date desc);

alter table public.school_inventory_categories enable row level security;
alter table public.school_inventory_stores enable row level security;
alter table public.school_inventory_items enable row level security;
alter table public.school_inventory_suppliers enable row level security;
alter table public.school_inventory_purchase_requests enable row level security;
alter table public.school_inventory_purchase_request_items enable row level security;
alter table public.school_inventory_movements enable row level security;
alter table public.school_inventory_assets enable row level security;
alter table public.school_inventory_asset_maintenance enable row level security;

-- Catalogue, stores and supplier directory.
create policy "inventory staff read categories" on public.school_inventory_categories for select to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper','procurement_officer','asset_manager']::public.member_role[]) or private.is_platform_admin());
create policy "inventory managers manage categories" on public.school_inventory_categories for all to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[]) or private.is_platform_admin());
create policy "inventory staff read stores" on public.school_inventory_stores for select to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper','procurement_officer']::public.member_role[]) or private.is_platform_admin());
create policy "storekeepers manage stores" on public.school_inventory_stores for all to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[]) or private.is_platform_admin());
create policy "inventory staff read items" on public.school_inventory_items for select to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper','procurement_officer','asset_manager']::public.member_role[]) or private.is_platform_admin());
create policy "inventory managers manage items" on public.school_inventory_items for all to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper','procurement_officer']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper','procurement_officer']::public.member_role[]) or private.is_platform_admin());
create policy "inventory staff read suppliers" on public.school_inventory_suppliers for select to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper','procurement_officer']::public.member_role[]) or private.is_platform_admin());
create policy "procurement staff manage suppliers" on public.school_inventory_suppliers for all to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','procurement_officer']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','procurement_officer']::public.member_role[]) or private.is_platform_admin());

-- Stock movements are append-only; on-hand stock is the signed ledger total.
create policy "inventory staff read movements" on public.school_inventory_movements for select to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper','procurement_officer']::public.member_role[]) or private.is_platform_admin());
create policy "storekeepers record movements" on public.school_inventory_movements for insert to authenticated
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper']::public.member_role[]) or private.is_platform_admin());

create or replace function public.guard_school_inventory_movement()
returns trigger language plpgsql set search_path to ''
as $function$
declare available numeric(14,3);
begin
 if new.movement_type in ('issue','adjustment_out') then
  perform pg_advisory_xact_lock(hashtextextended(new.school_id::text||':'||new.item_id::text||':'||new.store_id::text,0));
  select coalesce(sum(case when movement_type in ('opening','receipt','adjustment_in','return') then quantity else -quantity end),0)
   into available from public.school_inventory_movements
   where school_id=new.school_id and item_id=new.item_id and store_id=new.store_id;
  if new.quantity>available then
   raise exception 'Insufficient stock. Available quantity: %', available;
  end if;
 end if;
 return new;
end;
$function$;
revoke all on function public.guard_school_inventory_movement() from public,anon,authenticated;
create trigger guard_school_inventory_movement before insert on public.school_inventory_movements
 for each row execute function public.guard_school_inventory_movement();

-- Purchase requests can be drafted/submitted by procurement staff; only school leadership approves.
create policy "procurement staff read purchase requests" on public.school_inventory_purchase_requests for select to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','storekeeper','procurement_officer']::public.member_role[]) or private.is_platform_admin());
create policy "procurement staff create purchase requests" on public.school_inventory_purchase_requests for insert to authenticated
 with check ((private.has_school_role(school_id,array['owner','admin','school_director','headteacher','procurement_officer']::public.member_role[]) or private.is_platform_admin()) and (requested_by is null or requested_by=(select auth.uid())));
create policy "leadership approve purchase requests" on public.school_inventory_purchase_requests for update to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher']::public.member_role[]) or private.is_platform_admin());
create policy "requesters edit own drafts" on public.school_inventory_purchase_requests for update to authenticated
 using (requested_by=(select auth.uid()) and status='draft' and private.has_school_role(school_id,array['procurement_officer']::public.member_role[]))
 with check (requested_by=(select auth.uid()) and status in ('draft','submitted','cancelled') and private.has_school_role(school_id,array['procurement_officer']::public.member_role[]));
create policy "purchase request items read" on public.school_inventory_purchase_request_items for select to authenticated
 using (exists(select 1 from public.school_inventory_purchase_requests r where r.school_id=school_inventory_purchase_request_items.school_id and r.id=school_inventory_purchase_request_items.request_id));
create policy "purchase request items create" on public.school_inventory_purchase_request_items for insert to authenticated
 with check (exists(select 1 from public.school_inventory_purchase_requests r where r.school_id=school_inventory_purchase_request_items.school_id and r.id=school_inventory_purchase_request_items.request_id and r.status='draft' and (r.requested_by=(select auth.uid()) or private.has_school_role(r.school_id,array['owner','admin','school_director','headteacher','procurement_officer']::public.member_role[]) or private.is_platform_admin())));

-- Fixed assets and maintenance.
create policy "asset staff read assets" on public.school_inventory_assets for select to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','asset_manager','storekeeper']::public.member_role[]) or private.is_platform_admin());
create policy "asset managers manage assets" on public.school_inventory_assets for all to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','asset_manager']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','asset_manager']::public.member_role[]) or private.is_platform_admin());
create policy "asset staff read maintenance" on public.school_inventory_asset_maintenance for select to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','asset_manager','storekeeper']::public.member_role[]) or private.is_platform_admin());
create policy "asset managers manage maintenance" on public.school_inventory_asset_maintenance for all to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','asset_manager']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','asset_manager']::public.member_role[]) or private.is_platform_admin());

grant select,insert,update,delete on public.school_inventory_categories,public.school_inventory_stores,public.school_inventory_items,public.school_inventory_suppliers,public.school_inventory_purchase_requests,public.school_inventory_purchase_request_items,public.school_inventory_assets,public.school_inventory_asset_maintenance to authenticated;
grant select,insert on public.school_inventory_movements to authenticated;

-- Keep staff appointment authorization centralized in the existing RPC.
create or replace function public.platform_assign_school_role(p_school_id uuid,p_email text,p_role text)
returns uuid language plpgsql security definer set search_path to ''
as $function$
declare actor_role text; target_user_id uuid; normalized_email text := lower(trim(p_email));
 allowed_roles text[] := array[
  'school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies',
  'bursar','assistant_bursar','secretary','assistant_secretary','class_teacher','subject_teacher','general_teacher',
  'registrar','teacher','catering','sports','staff','librarian','assistant_librarian','boarding_master',
  'assistant_boarding_master','transport_manager','driver','transport_attendant','storekeeper','procurement_officer','asset_manager'
 ];
begin
 if p_role is null or not (p_role=any(allowed_roles)) then raise exception 'Choose a valid school staff role'; end if;
 if normalized_email is null or normalized_email='' then raise exception 'Enter the staff member email address'; end if;
 if not private.is_super_admin() then
  select sm.role::text into actor_role from public.school_members sm where sm.school_id=p_school_id and sm.user_id=(select auth.uid()) and sm.active=true limit 1;
  if actor_role is null or actor_role not in ('school_director','headteacher') then raise exception 'Only the School Director or Headteacher can appoint school staff'; end if;
  if p_role='school_director' then raise exception 'Only Grobaltech Super Administrator can appoint a School Director'; end if;
  if actor_role='headteacher' and p_role in ('school_director','headteacher') then raise exception 'A Headteacher cannot appoint a person at the same or higher leadership level'; end if;
 end if;
 select u.id into target_user_id from auth.users u where lower(u.email)=normalized_email limit 1;
 if target_user_id is null then raise exception 'No account exists for this email yet. Invite the person using the secure staff invitation workflow.'; end if;
 if target_user_id=(select auth.uid()) then raise exception 'You cannot change your own school role here'; end if;
 insert into public.school_members(school_id,user_id,role,active) values(p_school_id,target_user_id,p_role::public.member_role,true)
 on conflict(school_id,user_id) do update set role=excluded.role,active=true;
 return target_user_id;
end;
$function$;
revoke all on function public.platform_assign_school_role(uuid,text,text) from public,anon;
grant execute on function public.platform_assign_school_role(uuid,text,text) to authenticated;
