-- Grobaltech Hospital Management foundation
-- Every clinical record is tenant-scoped by hospital_id. Client access is controlled by RLS.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 180),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  country text not null default 'Uganda',
  district text,
  address text,
  contact_phone text,
  contact_email text,
  status text not null default 'pending' check (status in ('pending','active','suspended','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.hospital_memberships (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  role text not null check (role in ('hospital_owner','hospital_admin','doctor','nurse','receptionist','lab_technician','pharmacist','accountant','records_officer','auditor')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (hospital_id, user_id, role)
);
create index hospital_memberships_user_active_idx on public.hospital_memberships(user_id, active, hospital_id);

create or replace function private.has_hospital_access(p_hospital_id uuid, p_roles text[] default null)
returns boolean language sql stable security definer set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.hospital_memberships hm
    join public.hospitals h on h.id = hm.hospital_id
    where hm.hospital_id = p_hospital_id and hm.user_id = (select auth.uid())
      and hm.active = true and h.status = 'active'
      and (p_roles is null or hm.role = any(p_roles))
  );
$$;
revoke all on function private.has_hospital_access(uuid, text[]) from public, anon;
grant execute on function private.has_hospital_access(uuid, text[]) to authenticated;

create table public.hospital_departments (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  name text not null check (length(trim(name)) between 2 and 100),
  code text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (hospital_id, id), unique (hospital_id, name), unique (hospital_id, code)
);

create table public.hospital_patients (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  patient_number text not null,
  first_name text not null check (length(trim(first_name)) between 1 and 100),
  middle_name text,
  last_name text not null check (length(trim(last_name)) between 1 and 100),
  date_of_birth date,
  sex text check (sex is null or sex in ('female','male','other','undisclosed')),
  phone text, email text, address text,
  emergency_contact_name text, emergency_contact_phone text,
  blood_group text check (blood_group is null or blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-','unknown')),
  allergies text, medical_alerts text,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (hospital_id, id), unique (hospital_id, patient_number)
);
create index hospital_patients_name_idx on public.hospital_patients(hospital_id, last_name, first_name);
create index hospital_patients_phone_idx on public.hospital_patients(hospital_id, phone);

create table public.hospital_appointments (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  patient_id uuid not null,
  department_id uuid,
  provider_user_id uuid references auth.users(id) on delete set null,
  scheduled_at timestamptz not null,
  duration_minutes integer not null default 30 check (duration_minutes between 5 and 480),
  reason text,
  status text not null default 'scheduled' check (status in ('scheduled','checked_in','completed','cancelled','no_show')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (hospital_id, patient_id) references public.hospital_patients(hospital_id, id) on delete restrict,
  foreign key (hospital_id, department_id) references public.hospital_departments(hospital_id, id) on delete restrict
);
create index hospital_appointments_schedule_idx on public.hospital_appointments(hospital_id, scheduled_at, status);
create index hospital_appointments_patient_idx on public.hospital_appointments(hospital_id, patient_id, scheduled_at desc);

create table public.hospital_encounters (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  patient_id uuid not null,
  department_id uuid,
  clinician_user_id uuid not null references auth.users(id) on delete restrict,
  encounter_type text not null default 'outpatient' check (encounter_type in ('outpatient','inpatient','emergency','telehealth')),
  status text not null default 'open' check (status in ('open','in_progress','completed','cancelled')),
  chief_complaint text, clinical_notes text, diagnosis_summary text, treatment_plan text,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (hospital_id, patient_id) references public.hospital_patients(hospital_id, id) on delete restrict,
  foreign key (hospital_id, department_id) references public.hospital_departments(hospital_id, id) on delete restrict
);
create index hospital_encounters_patient_idx on public.hospital_encounters(hospital_id, patient_id, recorded_at desc);

create table public.hospital_audit_logs (
  id bigint generated always as identity primary key,
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  table_name text not null, record_id text, changed_fields text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index hospital_audit_logs_tenant_time_idx on public.hospital_audit_logs(hospital_id, created_at desc);

create or replace function private.capture_hospital_audit()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  row_data jsonb; old_data jsonb; tenant_id uuid; row_id text; changed text[];
begin
  if tg_op = 'DELETE' then
    row_data := to_jsonb(old); tenant_id := (row_data ->> 'hospital_id')::uuid;
    row_id := row_data ->> 'id'; changed := array(select key from jsonb_each(row_data));
  elsif tg_op = 'UPDATE' then
    row_data := to_jsonb(new); old_data := to_jsonb(old);
    tenant_id := (row_data ->> 'hospital_id')::uuid; row_id := row_data ->> 'id';
    changed := array(select n.key from jsonb_each(row_data) n where old_data -> n.key is distinct from n.value);
  else
    row_data := to_jsonb(new); tenant_id := (row_data ->> 'hospital_id')::uuid;
    row_id := row_data ->> 'id'; changed := array(select key from jsonb_each(row_data));
  end if;
  if tenant_id is not null then
    insert into public.hospital_audit_logs(hospital_id, actor_user_id, action, table_name, record_id, changed_fields)
    values (tenant_id, (select auth.uid()), tg_op, tg_table_name, row_id, coalesce(changed, '{}'));
  end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;
revoke all on function private.capture_hospital_audit() from public, anon, authenticated;

create trigger hospital_patients_audit after insert or update or delete on public.hospital_patients
for each row execute function private.capture_hospital_audit();
create trigger hospital_appointments_audit after insert or update or delete on public.hospital_appointments
for each row execute function private.capture_hospital_audit();
create trigger hospital_encounters_audit after insert or update or delete on public.hospital_encounters
for each row execute function private.capture_hospital_audit();

alter table public.hospitals enable row level security;
alter table public.hospital_memberships enable row level security;
alter table public.hospital_departments enable row level security;
alter table public.hospital_patients enable row level security;
alter table public.hospital_appointments enable row level security;
alter table public.hospital_encounters enable row level security;
alter table public.hospital_audit_logs enable row level security;

create policy "hospital members can view their active hospitals" on public.hospitals
for select to authenticated using (private.has_hospital_access(id));

create policy "members can view their own hospital memberships" on public.hospital_memberships
for select to authenticated using (
  user_id = (select auth.uid()) or private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin'])
);

create policy "hospital staff can view departments" on public.hospital_departments
for select to authenticated using (private.has_hospital_access(hospital_id));

create policy "hospital admins manage departments" on public.hospital_departments
for all to authenticated
using (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin']))
with check (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin']));

create policy "authorised hospital staff can view patients" on public.hospital_patients
for select to authenticated using (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','receptionist','lab_technician','pharmacist','accountant','records_officer','auditor']));

create policy "clinical and registration staff can register patients" on public.hospital_patients
for insert to authenticated with check (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer']));

create policy "clinical and registration staff can update patients" on public.hospital_patients
for update to authenticated
using (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer']))
with check (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer']));

create policy "hospital staff can view appointments" on public.hospital_appointments
for select to authenticated using (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer']));

create policy "front desk and clinical staff manage appointments" on public.hospital_appointments
for insert to authenticated with check (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','receptionist']));

create policy "front desk and clinical staff update appointments" on public.hospital_appointments
for update to authenticated
using (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','receptionist']))
with check (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','receptionist']));

create policy "clinical team can view encounters" on public.hospital_encounters
for select to authenticated using (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor']));

create policy "clinicians can create encounters" on public.hospital_encounters
for insert to authenticated
with check (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse']) and clinician_user_id = (select auth.uid()));

create policy "clinicians can update encounters" on public.hospital_encounters
for update to authenticated
using (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse']))
with check (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','doctor','nurse']));

create policy "hospital auditors can read audit logs" on public.hospital_audit_logs
for select to authenticated using (private.has_hospital_access(hospital_id, array['hospital_owner','hospital_admin','auditor']));

-- Hospitals and initial memberships are provisioned only by trusted server-side
-- onboarding after Grobaltech approves an institution. Audit rows are trigger-only.
