-- School transport operations. Learners remain in the shared students registry.
create table public.school_transport_vehicles (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 registration_number text not null, make text, model text, vehicle_type text not null default 'bus',
 capacity integer not null check(capacity>0), insurance_expires_on date, inspection_expires_on date,
 active boolean not null default true, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,registration_number)
);
create table public.school_transport_routes (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 name text not null, route_code text, direction text not null default 'both' check(direction in ('pickup','dropoff','both')),
 description text, active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,name), unique(school_id,route_code)
);
create table public.school_transport_stops (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 route_id uuid not null, name text not null, sequence_number integer not null check(sequence_number>0),
 pickup_time time, dropoff_time time, landmark text, active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,route_id,sequence_number), unique(school_id,route_id,name),
 foreign key(school_id,route_id) references public.school_transport_routes(school_id,id) on delete cascade
);
create table public.school_transport_assignments (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 vehicle_id uuid not null, route_id uuid not null, driver_user_id uuid not null references auth.users(id) on delete restrict,
 attendant_user_id uuid references auth.users(id) on delete set null,
 starts_on date not null default current_date, ends_on date, active boolean not null default true, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(ends_on is null or ends_on>=starts_on), unique(school_id,id),
 foreign key(school_id,vehicle_id) references public.school_transport_vehicles(school_id,id) on delete restrict,
 foreign key(school_id,route_id) references public.school_transport_routes(school_id,id) on delete restrict
);
create index school_transport_assignments_active on public.school_transport_assignments(school_id,active,starts_on);
create table public.school_transport_learner_allocations (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 student_id uuid not null, route_id uuid not null, stop_id uuid not null,
 academic_year_id uuid references public.academic_years(id) on delete set null,
 term_id uuid references public.terms(id) on delete set null,
 pickup_required boolean not null default true, dropoff_required boolean not null default true,
 guardian_contact text, monthly_fee numeric(12,2) not null default 0 check(monthly_fee>=0),
 starts_on date not null default current_date, ends_on date, status text not null default 'active' check(status in ('active','ended','suspended')),
 notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(ends_on is null or ends_on>=starts_on), unique(school_id,id),
 foreign key(school_id,student_id) references public.students(school_id,id) on delete restrict,
 foreign key(school_id,route_id) references public.school_transport_routes(school_id,id) on delete restrict,
 foreign key(school_id,stop_id) references public.school_transport_stops(school_id,id) on delete restrict
);
create unique index school_transport_one_active_allocation_per_learner on public.school_transport_learner_allocations(student_id) where status='active';
create index school_transport_allocations_route on public.school_transport_learner_allocations(school_id,route_id,status);
create table public.school_transport_trips (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 assignment_id uuid, route_id uuid not null, vehicle_id uuid not null, trip_date date not null default current_date,
 trip_type text not null check(trip_type in ('morning_pickup','evening_dropoff','special')),
 status text not null default 'planned' check(status in ('planned','in_progress','completed','cancelled')),
 started_at timestamptz, completed_at timestamptz, odometer_start numeric(12,1), odometer_end numeric(12,1),
 recorded_by uuid references auth.users(id) on delete set null, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(odometer_start is null or odometer_start>=0), check(odometer_end is null or odometer_end>=0),
 check(odometer_end is null or odometer_start is null or odometer_end>=odometer_start),
 unique(school_id,id),
 foreign key(school_id,assignment_id) references public.school_transport_assignments(school_id,id) on delete set null (assignment_id),
 foreign key(school_id,route_id) references public.school_transport_routes(school_id,id) on delete restrict,
 foreign key(school_id,vehicle_id) references public.school_transport_vehicles(school_id,id) on delete restrict
);
create index school_transport_trips_recent on public.school_transport_trips(school_id,trip_date desc);
create table public.school_transport_trip_entries (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 trip_id uuid not null, student_id uuid not null,
 status text not null default 'not_marked' check(status in ('picked_up','dropped_off','absent','not_expected')),
 marked_at timestamptz, remarks text, marked_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,trip_id,student_id),
 foreign key(school_id,trip_id) references public.school_transport_trips(school_id,id) on delete cascade,
 foreign key(school_id,student_id) references public.students(school_id,id) on delete restrict
);
create table public.school_transport_inspections (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 vehicle_id uuid not null, inspected_on date not null default current_date, odometer numeric(12,1),
 checklist jsonb not null default '{}'::jsonb, defects text, outcome text not null default 'passed' check(outcome in ('passed','attention_required','failed')),
 inspected_by uuid references auth.users(id) on delete set null, follow_up_due date, created_at timestamptz not null default now(),
 unique(school_id,id),
 foreign key(school_id,vehicle_id) references public.school_transport_vehicles(school_id,id) on delete restrict
);

alter table public.school_transport_vehicles enable row level security;
alter table public.school_transport_routes enable row level security;
alter table public.school_transport_stops enable row level security;
alter table public.school_transport_assignments enable row level security;
alter table public.school_transport_learner_allocations enable row level security;
alter table public.school_transport_trips enable row level security;
alter table public.school_transport_trip_entries enable row level security;
alter table public.school_transport_inspections enable row level security;

create policy "transport staff read vehicles" on public.school_transport_vehicles for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport managers manage vehicles" on public.school_transport_vehicles for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff read routes" on public.school_transport_routes for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport managers manage routes" on public.school_transport_routes for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff read stops" on public.school_transport_stops for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport managers manage stops" on public.school_transport_stops for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff read assignments" on public.school_transport_assignments for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport managers manage assignments" on public.school_transport_assignments for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff read learner allocations" on public.school_transport_learner_allocations for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport managers manage learner allocations" on public.school_transport_learner_allocations for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff read trips" on public.school_transport_trips for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff operate trips" on public.school_transport_trips for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff read trip entries" on public.school_transport_trip_entries for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff mark trip entries" on public.school_transport_trip_entries for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff read inspections" on public.school_transport_inspections for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver']::public.member_role[]) or private.is_platform_admin());
create policy "transport staff create inspections" on public.school_transport_inspections for insert to authenticated with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager','driver']::public.member_role[]) or private.is_platform_admin());
grant select,insert,update,delete on public.school_transport_vehicles,public.school_transport_routes,public.school_transport_stops,public.school_transport_assignments,public.school_transport_learner_allocations,public.school_transport_trips,public.school_transport_trip_entries,public.school_transport_inspections to authenticated;
