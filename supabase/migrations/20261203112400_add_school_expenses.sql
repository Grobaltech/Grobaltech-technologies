create table if not exists public.school_expenses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  expense_date date not null default current_date,
  category text not null check (category in ('salaries','feeding','transport','utilities','learning_materials','maintenance','medical','rent','security','administration','other')),
  description text not null check (length(trim(description)) between 2 and 240),
  amount numeric(14,2) not null check (amount > 0),
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  payee text,
  payment_method text not null default 'cash' check (payment_method in ('cash','mobile_money','bank','cheque','card','other')),
  reference text,
  is_recurring boolean not null default false,
  period_label text,
  notes text,
  is_demo_data boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists school_expenses_school_date_idx
  on public.school_expenses(school_id, expense_date desc);
create index if not exists school_expenses_school_category_idx
  on public.school_expenses(school_id, category, expense_date desc);

alter table public.school_expenses enable row level security;
grant select, insert on public.school_expenses to authenticated;

drop policy if exists "School finance staff can view expenses" on public.school_expenses;
create policy "School finance staff can view expenses"
  on public.school_expenses for select to authenticated
  using (private.has_school_role(school_id, array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));

drop policy if exists "School finance staff can record expenses" on public.school_expenses;
create policy "School finance staff can record expenses"
  on public.school_expenses for insert to authenticated
  with check (private.has_school_role(school_id, array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));
