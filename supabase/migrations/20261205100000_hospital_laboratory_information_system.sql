create table public.hospital_lab_tests (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 code text not null, name text not null, category text not null default 'general', specimen_type text not null default 'blood',
 unit text, reference_range text, turnaround_minutes integer not null default 1440 check (turnaround_minutes between 1 and 43200),
 active boolean not null default true, created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,code)
);
create table public.hospital_lab_orders (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 patient_id uuid not null, encounter_id uuid, order_number text not null,
 priority text not null default 'routine' check(priority in ('routine','urgent','stat')),
 clinical_notes text, status text not null default 'ordered' check(status in ('ordered','collecting','in_progress','partially_completed','completed','cancelled')),
 ordered_by uuid references auth.users(id) on delete set null, ordered_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,order_number),
 foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict
);
create table public.hospital_lab_order_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 order_id uuid not null, test_id uuid not null,
 status text not null default 'ordered' check(status in ('ordered','collected','processing','resulted','verified','cancelled')),
 created_at timestamptz not null default now(), unique(hospital_id,id),
 foreign key(hospital_id,order_id) references public.hospital_lab_orders(hospital_id,id) on delete cascade,
 foreign key(hospital_id,test_id) references public.hospital_lab_tests(hospital_id,id) on delete restrict
);
create table public.hospital_lab_specimens (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 order_item_id uuid not null, accession_number text not null, specimen_type text not null,
 status text not null default 'collected' check(status in ('collected','received','rejected','processing')),
 collected_by uuid references auth.users(id) on delete set null, collected_at timestamptz not null default now(),
 received_at timestamptz, rejection_reason text, unique(hospital_id,id), unique(hospital_id,accession_number),
 foreign key(hospital_id,order_item_id) references public.hospital_lab_order_items(hospital_id,id) on delete cascade
);
create table public.hospital_lab_results (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 order_item_id uuid not null, specimen_id uuid not null, result_value text not null, unit text, reference_range text,
 abnormal_flag text not null default 'normal' check(abnormal_flag in ('normal','low','high','critical','positive','negative','abnormal')),
 result_notes text, status text not null default 'draft' check(status in ('draft','verified','amended')),
 entered_by uuid references auth.users(id) on delete set null, verified_by uuid references auth.users(id) on delete set null,
 entered_at timestamptz not null default now(), verified_at timestamptz, unique(hospital_id,id),
 foreign key(hospital_id,order_item_id) references public.hospital_lab_order_items(hospital_id,id) on delete cascade,
 foreign key(hospital_id,specimen_id) references public.hospital_lab_specimens(hospital_id,id) on delete restrict
);
create index hospital_lab_orders_patient_idx on public.hospital_lab_orders(hospital_id,patient_id,ordered_at desc);
create index hospital_lab_items_status_idx on public.hospital_lab_order_items(hospital_id,status,created_at desc);
create index hospital_lab_specimens_status_idx on public.hospital_lab_specimens(hospital_id,status,collected_at desc);
create index hospital_lab_results_status_idx on public.hospital_lab_results(hospital_id,status,entered_at desc);
alter table public.hospital_lab_tests enable row level security;
alter table public.hospital_lab_orders enable row level security;
alter table public.hospital_lab_order_items enable row level security;
alter table public.hospital_lab_specimens enable row level security;
alter table public.hospital_lab_results enable row level security;
create policy "hospital staff view lab tests" on public.hospital_lab_tests for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician','records_officer','auditor']));
create policy "hospital admins manage lab tests" on public.hospital_lab_tests for all to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "clinical and lab staff view lab orders" on public.hospital_lab_orders for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician','records_officer','auditor']));
create policy "clinical staff create lab orders" on public.hospital_lab_orders for insert to authenticated with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']));
create policy "clinical staff update lab orders" on public.hospital_lab_orders for update to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician']));
create policy "hospital staff view lab order items" on public.hospital_lab_order_items for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician','records_officer','auditor']));
create policy "clinical staff create lab order items" on public.hospital_lab_order_items for insert to authenticated with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']));
create policy "lab staff update lab order items" on public.hospital_lab_order_items for update to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician']));
create policy "hospital staff view specimens" on public.hospital_lab_specimens for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician','records_officer','auditor']));
create policy "clinical and lab staff collect specimens" on public.hospital_lab_specimens for insert to authenticated with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician']));
create policy "lab staff update specimens" on public.hospital_lab_specimens for update to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','lab_technician'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','lab_technician']));
create policy "hospital staff view lab results" on public.hospital_lab_results for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','lab_technician','records_officer','auditor']));
create policy "lab staff enter results" on public.hospital_lab_results for insert to authenticated with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','lab_technician']));
create policy "lab staff amend draft results" on public.hospital_lab_results for update to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','lab_technician'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','lab_technician']));
create or replace function public.hospital_verify_lab_result(p_hospital_id uuid,p_result_id uuid) returns void
language plpgsql security invoker set search_path=public,private as $$
declare v_result public.hospital_lab_results%rowtype;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','lab_technician','doctor']) then raise exception 'You are not authorised to verify laboratory results' using errcode='42501'; end if;
 select * into v_result from public.hospital_lab_results where id=p_result_id and hospital_id=p_hospital_id for update;
 if not found then raise exception 'Laboratory result not found'; end if;
 if v_result.status <> 'draft' then raise exception 'Only draft results can be verified'; end if;
 update public.hospital_lab_results set status='verified',verified_by=auth.uid(),verified_at=now() where id=p_result_id and hospital_id=p_hospital_id;
 update public.hospital_lab_order_items set status='verified' where id=v_result.order_item_id and hospital_id=p_hospital_id;
 update public.hospital_lab_orders o set status=case
 when not exists(select 1 from public.hospital_lab_order_items i where i.order_id=o.id and i.hospital_id=o.hospital_id and i.status not in ('verified','cancelled')) then 'completed'
 when exists(select 1 from public.hospital_lab_order_items i where i.order_id=o.id and i.hospital_id=o.hospital_id and i.status='verified') then 'partially_completed'
 else o.status end
 where o.id=(select order_id from public.hospital_lab_order_items where id=v_result.order_item_id and hospital_id=p_hospital_id) and o.hospital_id=p_hospital_id;
end $$;
revoke all on function public.hospital_verify_lab_result(uuid,uuid) from public,anon;
grant execute on function public.hospital_verify_lab_result(uuid,uuid) to authenticated;
grant select,insert,update,delete on public.hospital_lab_tests,hospital_lab_orders,hospital_lab_order_items,hospital_lab_specimens,hospital_lab_results to authenticated;
create trigger hospital_lab_tests_audit after insert or update or delete on public.hospital_lab_tests for each row execute function private.capture_hospital_audit();
create trigger hospital_lab_orders_audit after insert or update or delete on public.hospital_lab_orders for each row execute function private.capture_hospital_audit();
create trigger hospital_lab_order_items_audit after insert or update or delete on public.hospital_lab_order_items for each row execute function private.capture_hospital_audit();
create trigger hospital_lab_specimens_audit after insert or update or delete on public.hospital_lab_specimens for each row execute function private.capture_hospital_audit();
create trigger hospital_lab_results_audit after insert or update or delete on public.hospital_lab_results for each row execute function private.capture_hospital_audit();
