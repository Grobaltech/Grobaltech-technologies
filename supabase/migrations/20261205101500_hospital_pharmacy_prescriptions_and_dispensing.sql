create table public.hospital_medications (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 code text not null, name text not null, generic_name text, strength text, dosage_form text, route text,
 unit text not null default 'unit', reorder_level numeric(14,3) not null default 0 check(reorder_level>=0),
 active boolean not null default true, created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,code)
);
create table public.hospital_pharmacy_batches (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 medication_id uuid not null, batch_number text not null, expiry_date date,
 quantity_received numeric(14,3) not null check(quantity_received>0),
 quantity_available numeric(14,3) not null check(quantity_available>=0),
 unit_cost numeric(14,2) not null default 0 check(unit_cost>=0),
 selling_price numeric(14,2) not null default 0 check(selling_price>=0), supplier_name text,
 received_at timestamptz not null default now(), created_by uuid references auth.users(id) on delete set null,
 unique(hospital_id,id), foreign key(hospital_id,medication_id) references public.hospital_medications(hospital_id,id) on delete restrict,
 unique(hospital_id,medication_id,batch_number)
);
create table public.hospital_prescriptions (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 patient_id uuid not null, encounter_id uuid, prescribed_by uuid references auth.users(id) on delete set null,
 status text not null default 'pending' check(status in ('pending','partially_dispensed','dispensed','cancelled')),
 notes text, prescribed_at timestamptz not null default now(), created_at timestamptz not null default now(),
 unique(hospital_id,id), foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict
);
create table public.hospital_prescription_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 prescription_id uuid not null, medication_id uuid not null, dose text not null, route text, frequency text not null,
 duration text, quantity_prescribed numeric(14,3) not null check(quantity_prescribed>0),
 instructions text, quantity_dispensed numeric(14,3) not null default 0 check(quantity_dispensed>=0 and quantity_dispensed<=quantity_prescribed),
 created_at timestamptz not null default now(), unique(hospital_id,id),
 foreign key(hospital_id,prescription_id) references public.hospital_prescriptions(hospital_id,id) on delete cascade,
 foreign key(hospital_id,medication_id) references public.hospital_medications(hospital_id,id) on delete restrict
);
create table public.hospital_pharmacy_dispenses (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 prescription_item_id uuid not null, batch_id uuid not null, quantity numeric(14,3) not null check(quantity>0),
 unit_price numeric(14,2) not null check(unit_price>=0), dispensed_by uuid references auth.users(id) on delete set null,
 dispensed_at timestamptz not null default now(), unique(hospital_id,id),
 foreign key(hospital_id,prescription_item_id) references public.hospital_prescription_items(hospital_id,id) on delete restrict,
 foreign key(hospital_id,batch_id) references public.hospital_pharmacy_batches(hospital_id,id) on delete restrict
);
create table public.hospital_pharmacy_stock_movements (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 batch_id uuid not null, movement_type text not null check(movement_type in ('receipt','dispense','return','adjustment','expired','damage')),
 quantity_delta numeric(14,3) not null check(quantity_delta<>0), reference_id uuid, notes text,
 actor_id uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(),
 foreign key(hospital_id,batch_id) references public.hospital_pharmacy_batches(hospital_id,id) on delete restrict
);
create index hospital_pharmacy_batch_expiry_idx on public.hospital_pharmacy_batches(hospital_id,expiry_date);
create index hospital_prescriptions_patient_idx on public.hospital_prescriptions(hospital_id,patient_id,prescribed_at desc);
create index hospital_prescription_items_order_idx on public.hospital_prescription_items(hospital_id,prescription_id);
create index hospital_pharmacy_dispenses_item_idx on public.hospital_pharmacy_dispenses(hospital_id,prescription_item_id);
alter table public.hospital_medications enable row level security;
alter table public.hospital_pharmacy_batches enable row level security;
alter table public.hospital_prescriptions enable row level security;
alter table public.hospital_prescription_items enable row level security;
alter table public.hospital_pharmacy_dispenses enable row level security;
alter table public.hospital_pharmacy_stock_movements enable row level security;
create policy "pharmacy staff view medication catalogue" on public.hospital_medications for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','pharmacist','auditor']));
create policy "pharmacy admins manage medication catalogue" on public.hospital_medications for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist']));
create policy "pharmacy staff view batches" on public.hospital_pharmacy_batches for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist','accountant','auditor']));
create policy "pharmacy staff manage batches" on public.hospital_pharmacy_batches for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist']));
create policy "clinical staff view prescriptions" on public.hospital_prescriptions for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','pharmacist','records_officer','auditor']));
create policy "clinicians create prescriptions" on public.hospital_prescriptions for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor']));
create policy "clinicians update prescriptions" on public.hospital_prescriptions for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor']));
create policy "clinical staff view prescription items" on public.hospital_prescription_items for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','pharmacist','records_officer','auditor']));
create policy "clinicians create prescription items" on public.hospital_prescription_items for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor']));
create policy "pharmacy staff update prescription items" on public.hospital_prescription_items for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist']));
create policy "pharmacy staff view dispenses" on public.hospital_pharmacy_dispenses for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist','accountant','auditor']));
create policy "pharmacy staff create dispenses" on public.hospital_pharmacy_dispenses for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist']));
create policy "pharmacy staff view stock movements" on public.hospital_pharmacy_stock_movements for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist','accountant','auditor']));
create policy "pharmacy staff create stock movements" on public.hospital_pharmacy_stock_movements for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','pharmacist']));
grant select,insert,update on public.hospital_medications,public.hospital_pharmacy_batches,public.hospital_prescriptions,public.hospital_prescription_items,public.hospital_pharmacy_dispenses,public.hospital_pharmacy_stock_movements to authenticated;
create or replace function public.hospital_pharmacy_dispense(p_hospital_id uuid,p_prescription_item_id uuid,p_batch_id uuid,p_quantity numeric)
returns uuid language plpgsql security invoker set search_path=public,private as $$
declare v_item public.hospital_prescription_items%rowtype; v_batch public.hospital_pharmacy_batches%rowtype; v_dispense uuid;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','pharmacist']) then raise exception 'Not authorised to dispense medication' using errcode='42501'; end if;
 if p_quantity is null or p_quantity<=0 then raise exception 'Dispense quantity must be greater than zero'; end if;
 select * into v_item from public.hospital_prescription_items where id=p_prescription_item_id and hospital_id=p_hospital_id for update;
 if not found then raise exception 'Prescription item not found'; end if;
 select * into v_batch from public.hospital_pharmacy_batches where id=p_batch_id and hospital_id=p_hospital_id and medication_id=v_item.medication_id for update;
 if not found then raise exception 'Matching medication batch not found'; end if;
 if v_batch.expiry_date is not null and v_batch.expiry_date<current_date then raise exception 'Expired batch cannot be dispensed'; end if;
 if v_batch.quantity_available<p_quantity then raise exception 'Insufficient batch stock'; end if;
 if v_item.quantity_dispensed+p_quantity>v_item.quantity_prescribed then raise exception 'Quantity exceeds prescription balance'; end if;
 insert into public.hospital_pharmacy_dispenses(hospital_id,prescription_item_id,batch_id,quantity,unit_price,dispensed_by)
 values(p_hospital_id,p_prescription_item_id,p_batch_id,p_quantity,v_batch.selling_price,auth.uid()) returning id into v_dispense;
 update public.hospital_pharmacy_batches set quantity_available=quantity_available-p_quantity where id=p_batch_id and hospital_id=p_hospital_id;
 update public.hospital_prescription_items set quantity_dispensed=quantity_dispensed+p_quantity where id=p_prescription_item_id and hospital_id=p_hospital_id;
 insert into public.hospital_pharmacy_stock_movements(hospital_id,batch_id,movement_type,quantity_delta,reference_id,actor_id)
 values(p_hospital_id,p_batch_id,'dispense',-p_quantity,v_dispense,auth.uid());
 update public.hospital_prescriptions set status=case when not exists(select 1 from public.hospital_prescription_items i where i.prescription_id=v_item.prescription_id and i.hospital_id=p_hospital_id and i.quantity_dispensed<i.quantity_prescribed) then 'dispensed' when exists(select 1 from public.hospital_prescription_items i where i.prescription_id=v_item.prescription_id and i.hospital_id=p_hospital_id and i.quantity_dispensed>0) then 'partially_dispensed' else 'pending' end where id=v_item.prescription_id and hospital_id=p_hospital_id;
 return v_dispense;
end $$;
revoke all on function public.hospital_pharmacy_dispense(uuid,uuid,uuid,numeric) from public,anon;
grant execute on function public.hospital_pharmacy_dispense(uuid,uuid,uuid,numeric) to authenticated;
create trigger hospital_medications_audit after insert or update or delete on public.hospital_medications for each row execute function private.capture_hospital_audit();
create trigger hospital_pharmacy_batches_audit after insert or update or delete on public.hospital_pharmacy_batches for each row execute function private.capture_hospital_audit();
create trigger hospital_prescriptions_audit after insert or update or delete on public.hospital_prescriptions for each row execute function private.capture_hospital_audit();
create trigger hospital_prescription_items_audit after insert or update or delete on public.hospital_prescription_items for each row execute function private.capture_hospital_audit();
create trigger hospital_pharmacy_dispenses_audit after insert or update or delete on public.hospital_pharmacy_dispenses for each row execute function private.capture_hospital_audit();
create trigger hospital_pharmacy_stock_movements_audit after insert or update or delete on public.hospital_pharmacy_stock_movements for each row execute function private.capture_hospital_audit();