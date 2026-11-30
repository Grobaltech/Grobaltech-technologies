-- School-level finance: fee schedules and immutable receipt records.
create unique index if not exists students_school_id_id_uidx on public.students (school_id, id);
create unique index if not exists classes_school_id_id_uidx on public.classes (school_id, id);
create unique index if not exists academic_years_school_id_id_uidx on public.academic_years (school_id, id);

create table if not exists public.school_fee_items (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  academic_year_id uuid,
  class_id uuid,
  name text not null check (length(trim(name)) > 0),
  amount numeric(12,2) not null check (amount > 0),
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  due_date date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint school_fee_items_year_fk foreign key (school_id, academic_year_id)
    references public.academic_years(school_id, id),
  constraint school_fee_items_class_fk foreign key (school_id, class_id)
    references public.classes(school_id, id)
);

create unique index if not exists school_fee_items_school_id_id_uidx on public.school_fee_items (school_id, id);

create table if not exists public.school_fee_payments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  fee_item_id uuid,
  amount numeric(12,2) not null check (amount > 0),
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  paid_on date not null default current_date,
  payment_method text not null default 'cash' check (payment_method in ('cash','mobile_money','bank','card','other')),
  reference text,
  notes text,
  received_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint school_fee_payments_student_fk foreign key (school_id, student_id)
    references public.students(school_id, id),
  constraint school_fee_payments_item_fk foreign key (school_id, fee_item_id)
    references public.school_fee_items(school_id, id)
);

create index if not exists school_fee_items_school_year_idx on public.school_fee_items(school_id, academic_year_id, active);
create index if not exists school_fee_payments_school_student_idx on public.school_fee_payments(school_id, student_id, paid_on desc);

alter table public.school_fee_items enable row level security;
alter table public.school_fee_payments enable row level security;

drop policy if exists "school members read fee items" on public.school_fee_items;
create policy "school members read fee items" on public.school_fee_items
  for select to authenticated
  using (school_id in (select private.my_school_ids()) or private.is_super_admin());

drop policy if exists "finance staff manage fee items" on public.school_fee_items;
create policy "finance staff manage fee items" on public.school_fee_items
  for all to authenticated
  using (private.is_super_admin() or private.has_school_role(school_id, array['owner','admin','school_director','bursar','assistant_bursar']::public.member_role[]))
  with check (private.is_super_admin() or private.has_school_role(school_id, array['owner','admin','school_director','bursar','assistant_bursar']::public.member_role[]));

drop policy if exists "finance staff read payments" on public.school_fee_payments;
create policy "finance staff read payments" on public.school_fee_payments
  for select to authenticated
  using (private.is_super_admin() or private.has_school_role(school_id, array['owner','admin','school_director','bursar','assistant_bursar']::public.member_role[]));

drop policy if exists "finance staff record payments" on public.school_fee_payments;
create policy "finance staff record payments" on public.school_fee_payments
  for insert to authenticated
  with check (private.is_super_admin() or private.has_school_role(school_id, array['owner','admin','school_director','bursar','assistant_bursar']::public.member_role[]));

grant select, insert, update, delete on public.school_fee_items to authenticated;
grant select, insert on public.school_fee_payments to authenticated;
