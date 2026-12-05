alter table public.hospital_memberships drop constraint if exists hospital_memberships_role_check;
alter table public.hospital_memberships add constraint hospital_memberships_role_check check(role=any(array['hospital_owner','hospital_admin','doctor','nurse','midwife','surgeon','anaesthetist','theatre_nurse','cssd_technician','vaccinator','receptionist','lab_technician','radiologist','pharmacist','accountant','records_officer','auditor']::text[]));
create table public.hospital_vaccines(id uuid primary key default gen_random_uuid(),hospital_id uuid not null references public.hospitals(id) on delete restrict,vaccine_code text not null,name text not null,manufacturer text,disease_targets text[] not null default '{}',route text not null default 'intramuscular' check(route in('oral','intramuscular','subcutaneous','intradermal','nasal','other')),dose_volume_ml numeric(7,3),default_doses integer not null default 1 check(default_doses between 1 and 20),active boolean not null default true,created_at timestamptz not null default now(),unique(hospital_id,id),unique(hospital_id,vaccine_code));
create table public.hospital_vaccine_stock_lots(id uuid primary key default gen_random_uuid(),hospital_id uuid not null,vaccine_id uuid not null,lot_number text not null,manufacturer text,received_at timestamptz not null default now(),expiry_date date not null,quantity_received integer not null check(quantity_received>0),quantity_available integer not null check(quantity_available>=0),storage_location text,cold_chain_min_c numeric(5,2),cold_chain_max_c numeric(5,2),created_by uuid not null default auth.uid(),created_at timestamptz not null default now(),unique(hospital_id,id),unique(hospital_id,lot_number,vaccine_id),foreign key(hospital_id,vaccine_id) references public.hospital_vaccines(hospital_id,id) on delete restrict,check(quantity_available<=quantity_received),check(cold_chain_min_c is null or cold_chain_max_c is null or cold_chain_min_c<cold_chain_max_c));
create index hospital_vaccine_stock_expiry_idx on public.hospital_vaccine_stock_lots(hospital_id,expiry_date) where quantity_available>0;
create table public.hospital_immunisation_records(id uuid primary key default gen_random_uuid(),hospital_id uuid not null,patient_id uuid not null,vaccine_id uuid not null,stock_lot_id uuid not null,dose_number integer not null check(dose_number between 1 and 20),administered_at timestamptz not null default now(),route text not null check(route in('oral','intramuscular','subcutaneous','intradermal','nasal','other')),dose_volume_ml numeric(7,3),site text,provider_name text,facility text,temperature_c numeric(5,2),next_due_date date,notes text,recorded_by uuid not null default auth.uid(),created_at timestamptz not null default now(),unique(hospital_id,id),foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict,foreign key(hospital_id,vaccine_id) references public.hospital_vaccines(hospital_id,id) on delete restrict,foreign key(hospital_id,stock_lot_id) references public.hospital_vaccine_stock_lots(hospital_id,id) on delete restrict);
create index hospital_immunisation_patient_idx on public.hospital_immunisation_records(hospital_id,patient_id,administered_at desc);
create table public.hospital_vaccine_stock_movements(id uuid primary key default gen_random_uuid(),hospital_id uuid not null,stock_lot_id uuid not null,immunisation_record_id uuid,movement text not null check(movement in('received','administered','wasted','adjusted')),quantity integer not null check(quantity>0),notes text,performed_by uuid not null default auth.uid(),performed_at timestamptz not null default now(),foreign key(hospital_id,stock_lot_id) references public.hospital_vaccine_stock_lots(hospital_id,id) on delete restrict,foreign key(hospital_id,immunisation_record_id) references public.hospital_immunisation_records(hospital_id,id) on delete restrict);
create table public.hospital_vaccine_adverse_events(id uuid primary key default gen_random_uuid(),hospital_id uuid not null,immunisation_record_id uuid not null,patient_id uuid not null,onset_at timestamptz not null default now(),severity text not null check(severity in('mild','moderate','severe','life_threatening')),symptoms text not null,management text,outcome text,reported_to_authority boolean not null default false,reported_by uuid not null default auth.uid(),created_at timestamptz not null default now(),foreign key(hospital_id,immunisation_record_id) references public.hospital_immunisation_records(hospital_id,id) on delete restrict,foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict);
create index hospital_vaccine_adverse_patient_idx on public.hospital_vaccine_adverse_events(hospital_id,patient_id,onset_at desc);
create or replace function public.hospital_administer_vaccine(p_hospital_id uuid,p_patient_id uuid,p_vaccine_id uuid,p_stock_lot_id uuid,p_dose_number integer,p_route text,p_dose_volume_ml numeric,p_site text,p_provider_name text,p_temperature_c numeric,p_next_due_date date,p_notes text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_role text; v_lot public.hospital_vaccine_stock_lots%rowtype; v_vaccine public.hospital_vaccines%rowtype; v_record uuid;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','doctor','nurse','midwife','vaccinator') then raise exception 'Vaccination permission required'; end if;
 if p_dose_number<1 or p_dose_number>20 then raise exception 'Invalid dose number'; end if;
 select * into v_vaccine from public.hospital_vaccines where hospital_id=p_hospital_id and id=p_vaccine_id and active=true;
 if not found then raise exception 'Active vaccine not found'; end if;
 select * into v_lot from public.hospital_vaccine_stock_lots where hospital_id=p_hospital_id and id=p_stock_lot_id and vaccine_id=p_vaccine_id for update;
 if not found then raise exception 'Vaccine stock lot not found'; end if;
 if v_lot.expiry_date<current_date then raise exception 'Expired vaccine lot cannot be administered'; end if;
 if v_lot.quantity_available<1 then raise exception 'No available doses in this lot'; end if;
 if p_route not in('oral','intramuscular','subcutaneous','intradermal','nasal','other') then raise exception 'Invalid administration route'; end if;
 insert into public.hospital_immunisation_records(hospital_id,patient_id,vaccine_id,stock_lot_id,dose_number,route,dose_volume_ml,site,provider_name,temperature_c,next_due_date,notes,recorded_by)
 values(p_hospital_id,p_patient_id,p_vaccine_id,p_stock_lot_id,p_dose_number,p_route,p_dose_volume_ml,nullif(p_site,''),nullif(p_provider_name,''),p_temperature_c,p_next_due_date,nullif(p_notes,''),v_uid) returning id into v_record;
 update public.hospital_vaccine_stock_lots set quantity_available=quantity_available-1 where hospital_id=p_hospital_id and id=p_stock_lot_id;
 insert into public.hospital_vaccine_stock_movements(hospital_id,stock_lot_id,immunisation_record_id,movement,quantity,notes,performed_by) values(p_hospital_id,p_stock_lot_id,v_record,'administered',1,'Vaccine administered to patient',v_uid);
 return v_record;
end $$;
do $$ declare t text; begin foreach t in array array['hospital_vaccines','hospital_vaccine_stock_lots','hospital_immunisation_records','hospital_vaccine_stock_movements','hospital_vaccine_adverse_events'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('create policy %I on public.%I for select to authenticated using(private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''doctor'',''nurse'',''midwife'',''vaccinator'',''pharmacist'',''records_officer'',''auditor'']::text[]))',t||'_read',t);
 execute format('revoke all on public.%I from anon',t);
 execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.capture_hospital_audit()',t||'_audit',t);
end loop; end $$;
create policy hospital_vaccines_manage on public.hospital_vaccines for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']::text[]));
create policy hospital_vaccine_stock_lots_manage on public.hospital_vaccine_stock_lots for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','vaccinator']::text[]));
create policy hospital_vaccine_stock_movements_create on public.hospital_vaccine_stock_movements for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','vaccinator']::text[]));
create policy hospital_vaccine_adverse_events_create on public.hospital_vaccine_adverse_events for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','vaccinator']::text[]));
grant select,insert,update,delete on public.hospital_vaccines to authenticated;
grant select,insert on public.hospital_vaccine_stock_lots,public.hospital_vaccine_adverse_events,public.hospital_vaccine_stock_movements to authenticated;
grant select on public.hospital_immunisation_records to authenticated;
grant execute on function public.hospital_administer_vaccine(uuid,uuid,uuid,uuid,integer,text,numeric,text,text,numeric,date,text) to authenticated;
revoke all on function public.hospital_administer_vaccine(uuid,uuid,uuid,uuid,integer,text,numeric,text,text,numeric,date,text) from public,anon;
create or replace function public.add_hospital_member_by_email(p_hospital_id uuid,p_email text,p_role text)
returns uuid language plpgsql security definer set search_path to 'pg_catalog','public','auth','pg_temp'
as $function$
declare v_actor uuid:=auth.uid(); v_actor_role text; v_target uuid; v_membership_id uuid;
begin
 if v_actor is null then raise exception 'Authentication required'; end if;
 select hm.role into v_actor_role from public.hospital_memberships hm where hm.hospital_id=p_hospital_id and hm.user_id=v_actor and hm.active=true and hm.role in('hospital_owner','hospital_admin') limit 1;
 if v_actor_role is null then raise exception 'Hospital owner or administrator access required'; end if;
 if p_role not in('hospital_admin','doctor','nurse','midwife','surgeon','anaesthetist','theatre_nurse','cssd_technician','vaccinator','receptionist','lab_technician','radiologist','pharmacist','accountant','records_officer','auditor') then raise exception 'Unsupported staff role'; end if;
 if v_actor_role<>'hospital_owner' and p_role='hospital_admin' then raise exception 'Only the hospital owner can appoint another hospital administrator'; end if;
 if not exists(select 1 from public.hospitals h where h.id=p_hospital_id and h.status='active') then raise exception 'Active hospital workspace not found'; end if;
 select u.id into v_target from auth.users u where lower(u.email)=lower(trim(p_email)) limit 1;
 if v_target is null then raise exception 'No Grobaltech account found for this email. Ask the staff member to sign in to Grobaltech first, then retry.'; end if;
 insert into public.hospital_memberships(hospital_id,user_id,role,active) values(p_hospital_id,v_target,p_role,true)
 on conflict(hospital_id,user_id,role) do update set active=true returning id into v_membership_id;
 return v_membership_id;
end;
$function$;

create policy hospital_vaccine_stock_lots_update on public.hospital_vaccine_stock_lots for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','vaccinator']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','vaccinator']::text[]));
create policy hospital_immunisation_records_create on public.hospital_immunisation_records for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','vaccinator']::text[]));
grant update on public.hospital_vaccine_stock_lots to authenticated;
grant insert on public.hospital_immunisation_records to authenticated;
create or replace function private.consume_vaccine_stock_for_immunisation()
returns trigger language plpgsql security invoker set search_path='' as $$
declare v_updated integer;
begin
 update public.hospital_vaccine_stock_lots set quantity_available=quantity_available-1 where hospital_id=new.hospital_id and id=new.stock_lot_id and vaccine_id=new.vaccine_id and expiry_date>=current_date and quantity_available>0;
 get diagnostics v_updated=row_count;
 if v_updated<>1 then raise exception 'Vaccine lot is expired, unavailable or out of stock'; end if;
 return new;
end $$;
create or replace function private.log_vaccine_stock_consumption()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 insert into public.hospital_vaccine_stock_movements(hospital_id,stock_lot_id,immunisation_record_id,movement,quantity,notes,performed_by) values(new.hospital_id,new.stock_lot_id,new.id,'administered',1,'Vaccine administered to patient',new.recorded_by);
 return new;
end $$;
create trigger hospital_immunisation_consume_stock before insert on public.hospital_immunisation_records for each row execute function private.consume_vaccine_stock_for_immunisation();
create trigger hospital_immunisation_log_stock after insert on public.hospital_immunisation_records for each row execute function private.log_vaccine_stock_consumption();
create or replace function public.hospital_administer_vaccine(p_hospital_id uuid,p_patient_id uuid,p_vaccine_id uuid,p_stock_lot_id uuid,p_dose_number integer,p_route text,p_dose_volume_ml numeric,p_site text,p_provider_name text,p_temperature_c numeric,p_next_due_date date,p_notes text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_role text; v_vaccine public.hospital_vaccines%rowtype; v_record uuid;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','doctor','nurse','midwife','vaccinator') then raise exception 'Vaccination permission required'; end if;
 if p_dose_number<1 or p_dose_number>20 then raise exception 'Invalid dose number'; end if;
 select * into v_vaccine from public.hospital_vaccines where hospital_id=p_hospital_id and id=p_vaccine_id and active=true;
 if not found then raise exception 'Active vaccine not found'; end if;
 if not exists(select 1 from public.hospital_vaccine_stock_lots where hospital_id=p_hospital_id and id=p_stock_lot_id and vaccine_id=p_vaccine_id) then raise exception 'Vaccine stock lot not found'; end if;
 if p_route not in('oral','intramuscular','subcutaneous','intradermal','nasal','other') then raise exception 'Invalid administration route'; end if;
 insert into public.hospital_immunisation_records(hospital_id,patient_id,vaccine_id,stock_lot_id,dose_number,route,dose_volume_ml,site,provider_name,temperature_c,next_due_date,notes,recorded_by) values(p_hospital_id,p_patient_id,p_vaccine_id,p_stock_lot_id,p_dose_number,p_route,p_dose_volume_ml,nullif(p_site,''),nullif(p_provider_name,''),p_temperature_c,p_next_due_date,nullif(p_notes,''),v_uid) returning id into v_record;
 return v_record;
end $$;

alter table public.hospital_immunisation_records add constraint hospital_immunisation_record_patient_identity_key unique(hospital_id,id,patient_id);
alter table public.hospital_vaccine_adverse_events add constraint hospital_vaccine_adverse_record_patient_fk foreign key(hospital_id,immunisation_record_id,patient_id) references public.hospital_immunisation_records(hospital_id,id,patient_id) on delete restrict;
