-- Boarding accommodation, occupancy, leave and roll-call records.
create table public.school_boarding_houses (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 name text not null, house_code text, gender text check (gender in ('boys','girls','mixed')), description text,
 house_master_user_id uuid references auth.users(id) on delete set null, active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,name), unique(school_id,house_code)
);
create table public.school_boarding_rooms (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 house_id uuid not null, name text not null, floor_label text,
 room_type text not null default 'dormitory' check(room_type in ('dormitory','sick_bay','isolation','other')),
 capacity integer not null default 1 check(capacity>0), active boolean not null default true, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,house_id,name),
 foreign key(school_id,house_id) references public.school_boarding_houses(school_id,id) on delete cascade
);
create table public.school_boarding_beds (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 room_id uuid not null, bed_label text not null, active boolean not null default true, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(school_id,id), unique(school_id,room_id,bed_label),
 foreign key(school_id,room_id) references public.school_boarding_rooms(school_id,id) on delete cascade
);
create table public.school_boarding_allocations (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 student_id uuid not null, bed_id uuid not null, allocated_from date not null default current_date, allocated_until date,
 status text not null default 'active' check(status in ('active','ended','transferred')),
 allocated_by uuid references auth.users(id) on delete set null, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(allocated_until is null or allocated_until>=allocated_from), unique(school_id,id),
 foreign key(school_id,student_id) references public.students(school_id,id) on delete restrict,
 foreign key(school_id,bed_id) references public.school_boarding_beds(school_id,id) on delete restrict
);
create unique index school_boarding_one_active_bed on public.school_boarding_allocations(bed_id) where status='active';
create unique index school_boarding_one_active_allocation_per_student on public.school_boarding_allocations(student_id) where status='active';
create index school_boarding_allocations_school_status on public.school_boarding_allocations(school_id,status);
create table public.school_boarding_leave_requests (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 student_id uuid not null, leave_from timestamptz not null, expected_return timestamptz not null, actual_return timestamptz,
 destination text, reason text not null,
 guardian_contact text, status text not null default 'pending' check(status in ('pending','approved','rejected','returned','overdue','cancelled')),
 requested_by uuid references auth.users(id) on delete set null, decided_by uuid references auth.users(id) on delete set null,
 decided_at timestamptz, decision_notes text, return_notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(expected_return>leave_from), check(actual_return is null or actual_return>=leave_from), unique(school_id,id),
 foreign key(school_id,student_id) references public.students(school_id,id) on delete restrict
);
create index school_boarding_leave_due on public.school_boarding_leave_requests(school_id,expected_return) where status='approved';
create table public.school_boarding_roll_calls (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 house_id uuid, recorded_on date not null default current_date,
 session text not null check(session in ('morning','evening','night','special')), notes text,
 recorded_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(),
 unique(school_id,id),
 foreign key(school_id,house_id) references public.school_boarding_houses(school_id,id) on delete set null (house_id)
);
create table public.school_boarding_roll_call_entries (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 roll_call_id uuid not null, student_id uuid not null,
 status text not null check(status in ('present','absent','sick_bay','on_leave','permission')),
 remarks text, recorded_at timestamptz not null default now(), unique(school_id,roll_call_id,student_id),
 foreign key(school_id,roll_call_id) references public.school_boarding_roll_calls(school_id,id) on delete cascade,
 foreign key(school_id,student_id) references public.students(school_id,id) on delete restrict
);

alter table public.school_boarding_houses enable row level security;
alter table public.school_boarding_rooms enable row level security;
alter table public.school_boarding_beds enable row level security;
alter table public.school_boarding_allocations enable row level security;
alter table public.school_boarding_leave_requests enable row level security;
alter table public.school_boarding_roll_calls enable row level security;
alter table public.school_boarding_roll_call_entries enable row level security;

create policy "boarding staff read houses" on public.school_boarding_houses for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff manage houses" on public.school_boarding_houses for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff read rooms" on public.school_boarding_rooms for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff manage rooms" on public.school_boarding_rooms for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff read beds" on public.school_boarding_beds for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff manage beds" on public.school_boarding_beds for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff read allocations" on public.school_boarding_allocations for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff manage allocations" on public.school_boarding_allocations for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff read leave" on public.school_boarding_leave_requests for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff create leave" on public.school_boarding_leave_requests for insert to authenticated with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding leadership decide leave" on public.school_boarding_leave_requests for update to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff read roll calls" on public.school_boarding_roll_calls for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff manage roll calls" on public.school_boarding_roll_calls for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff read roll call entries" on public.school_boarding_roll_call_entries for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
create policy "boarding staff manage roll call entries" on public.school_boarding_roll_call_entries for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master']::public.member_role[]) or private.is_platform_admin());
grant select,insert,update,delete on public.school_boarding_houses,public.school_boarding_rooms,public.school_boarding_beds,public.school_boarding_allocations,public.school_boarding_leave_requests,public.school_boarding_roll_calls,public.school_boarding_roll_call_entries to authenticated;
