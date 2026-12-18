alter table public.academic_years
  add column if not exists status text not null default 'closed',
  add column if not exists opened_at timestamptz,
  add column if not exists closed_at timestamptz,
  add column if not exists opened_by uuid references auth.users(id) on delete set null,
  add column if not exists closed_by uuid references auth.users(id) on delete set null;

alter table public.academic_years
  drop constraint if exists academic_years_status_check;
alter table public.academic_years
  add constraint academic_years_status_check
  check (status in ('open','closed'));

-- Preserve the previous operational state during rollout.
update public.academic_years y
set status = case when exists (
  select 1 from public.terms t
  where t.school_id = y.school_id
    and t.academic_year_id = y.id
    and t.status = 'open'
) then 'open' else 'closed' end,
opened_at = case when exists (
  select 1 from public.terms t
  where t.school_id = y.school_id
    and t.academic_year_id = y.id
    and t.status = 'open'
) then coalesce(y.opened_at, now()) else null end,
closed_at = case when exists (
  select 1 from public.terms t
  where t.school_id = y.school_id
    and t.academic_year_id = y.id
    and t.status = 'open'
) then null else coalesce(y.closed_at, now()) end;
