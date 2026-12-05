-- ADT, ward/bed management and nursing foundations for the Grobaltech hospital workspace.
create table if not exists public.hospital_wards (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 name text not null, ward_type text not null default 'general' check (ward_type in ('general','medical','surgical','maternity','paediatric','icu','emergency','isolation','private')),
 floor_label text, active boolean not null default true, created_at timestamptz not null default now(),
 unique (hospital_id,name), unique (id,hospital_id)
);
create table if not exists public.hospital_beds (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 ward_id uuid not null, bed_number text not null, bed_type text not null default 'standard' check (bed_type in ('standard','private','icu','maternity','paediatric','emergency')),
 status text not null default 'available' check (status in ('available','maintenance','closed')), notes text, created_at timestamptz not null default now(),
 unique (hospital_id,ward_id,bed_number), unique (id,hospital_id),
 foreign key (ward_id,hospital_id) references public.hospital_wards(id,hospital_id) on delete cascade
);
create table if not exists public.hospital_admissions (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 patient_id uuid not null, ward_id uuid not null, bed_id uuid not null, attending_user_id uuid references auth.users(id) on delete set null,
 admission_number text not null, admission_type text not null default 'inpatient' check (admission_type in ('inpatient','emergency','maternity','day_case','observation')),
 reason text not null, diagnosis text, status text not null default 'admitted' check (status in ('admitted','discharged','cancelled')),
 admitted_at timestamptz not null default now(), discharged_at timestamptz, discharge_summary text, discharge_instructions text,
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique (hospital_id,admission_number), unique (id,hospital_id),
 foreign key (patient_id,hospital_id) references public.hospital_patients(id,hospital_id) on delete restrict,
 foreign key (ward_id,hospital_id) references public.hospital_wards(id,hospital_id) on delete restrict,
 foreign key (bed_id,hospital_id) references public.hospital_beds(id,hospital_id) on delete restrict
);
create unique index if not exists hospital_one_active_admission_per_bed on public.hospital_admissions(bed_id) where status='admitted';
create index if not exists hospital_admissions_hospital_status_idx on public.hospital_admissions(hospital_id,status,admitted_at desc);
create table if not exists public.hospital_admission_transfers (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 admission_id uuid not null, from_ward_id uuid not null, from_bed_id uuid not null, to_ward_id uuid not null, to_bed_id uuid not null,
 reason text, transferred_by uuid not null references auth.users(id), transferred_at timestamptz not null default now(),
 foreign key (admission_id,hospital_id) references public.hospital_admissions(id,hospital_id) on delete cascade,
 foreign key (from_ward_id,hospital_id) references public.hospital_wards(id,hospital_id),
 foreign key (from_bed_id,hospital_id) references public.hospital_beds(id,hospital_id),
 foreign key (to_ward_id,hospital_id) references public.hospital_wards(id,hospital_id),
 foreign key (to_bed_id,hospital_id) references public.hospital_beds(id,hospital_id)
);
create table if not exists public.hospital_nursing_observations (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 patient_id uuid not null, admission_id uuid, recorded_by uuid not null references auth.users(id),
 temperature_c numeric(4,1), pulse_bpm integer, respiratory_rate integer, systolic_bp integer, diastolic_bp integer,
 oxygen_saturation numeric(5,2), weight_kg numeric(6,2), pain_score integer check (pain_score between 0 and 10),
 consciousness text, notes text, recorded_at timestamptz not null default now(),
 foreign key (patient_id,hospital_id) references public.hospital_patients(id,hospital_id) on delete restrict,
 foreign key (admission_id,hospital_id) references public.hospital_admissions(id,hospital_id) on delete restrict
);
create table if not exists public.hospital_nursing_care_plans (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 patient_id uuid not null, admission_id uuid, problem text not null, goal text not null, intervention text not null,
 status text not null default 'active' check (status in ('active','completed','discontinued')),
 created_by uuid not null references auth.users(id), reviewed_by uuid references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 foreign key (patient_id,hospital_id) references public.hospital_patients(id,hospital_id) on delete restrict,
 foreign key (admission_id,hospital_id) references public.hospital_admissions(id,hospital_id) on delete restrict
);
create table if not exists public.hospital_nursing_handovers (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 ward_id uuid not null, outgoing_nurse_id uuid not null references auth.users(id), incoming_nurse_name text not null,
 shift_label text not null, handover_notes text not null, handed_over_at timestamptz not null default now(), created_at timestamptz not null default now(),
 foreign key (ward_id,hospital_id) references public.hospital_wards(id,hospital_id) on delete restrict
);
alter table public.hospital_wards enable row level security;
alter table public.hospital_beds enable row level security;
alter table public.hospital_admissions enable row level security;
alter table public.hospital_admission_transfers enable row level security;
alter table public.hospital_nursing_observations enable row level security;
alter table public.hospital_nursing_care_plans enable row level security;
alter table public.hospital_nursing_handovers enable row level security;
grant select,insert,update,delete on public.hospital_wards,public.hospital_beds,public.hospital_admissions,public.hospital_admission_transfers,public.hospital_nursing_observations,public.hospital_nursing_care_plans,public.hospital_nursing_handovers to authenticated;
create policy "hospital staff view wards" on public.hospital_wards for select to authenticated using (private.has_hospital_access(hospital_id));
create policy "hospital admins manage wards" on public.hospital_wards for all to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "hospital staff view beds" on public.hospital_beds for select to authenticated using (private.has_hospital_access(hospital_id));
create policy "hospital admins manage beds" on public.hospital_beds for all to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "clinical staff view admissions" on public.hospital_admissions for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer','auditor']));
create policy "clinical staff create admissions" on public.hospital_admissions for insert to authenticated with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']) and created_by=(select auth.uid()));
create policy "clinical staff update admissions" on public.hospital_admissions for update to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']));
create policy "clinical staff view admission transfers" on public.hospital_admission_transfers for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor']));
create policy "clinical staff create admission transfers" on public.hospital_admission_transfers for insert to authenticated with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']) and transferred_by=(select auth.uid()));
create policy "nursing team view observations" on public.hospital_nursing_observations for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor']));
create policy "nursing team record observations" on public.hospital_nursing_observations for insert to authenticated with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']) and recorded_by=(select auth.uid()));
create policy "nursing team view care plans" on public.hospital_nursing_care_plans for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor']));
create policy "nursing team manage care plans" on public.hospital_nursing_care_plans for all to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse'])) with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']));
create policy "nursing team view handovers" on public.hospital_nursing_handovers for select to authenticated using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']));
create policy "nursing team record handovers" on public.hospital_nursing_handovers for insert to authenticated with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','nurse']) and outgoing_nurse_id=(select auth.uid()));
