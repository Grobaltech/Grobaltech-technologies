-- Per-institution accounting policy for the multi-tenant Money Lending feature.
-- Each institution owns its own recognition basis; no global/default tenant override.
create table if not exists public.lending_accounting_settings (
  institution_id uuid primary key references public.lending_institutions(id) on delete cascade,
  interest_recognition_basis text not null default 'accrual'
    check (interest_recognition_basis in ('accrual','cash')),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

comment on table public.lending_accounting_settings is
  'Institution-scoped accounting configuration for the multi-tenant Money Lending feature.';
comment on column public.lending_accounting_settings.interest_recognition_basis is
  'Accrual recognises interest when contractually due; cash recognises interest when collected.';

-- Backfill existing institutions with a conservative, explicit default.
insert into public.lending_accounting_settings (institution_id)
select id from public.lending_institutions
on conflict (institution_id) do nothing;

-- Ensure every subsequently created institution receives its own settings row.
create or replace function private.lending_create_default_accounting_settings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.lending_accounting_settings (institution_id)
  values (new.id)
  on conflict (institution_id) do nothing;
  return new;
end;
$$;

revoke all on function private.lending_create_default_accounting_settings() from public, anon, authenticated;
drop trigger if exists lending_institution_accounting_settings_default on public.lending_institutions;
create trigger lending_institution_accounting_settings_default
after insert on public.lending_institutions
for each row execute function private.lending_create_default_accounting_settings();

alter table public.lending_accounting_settings enable row level security;
drop policy if exists lending_accounting_settings_tenant_read on public.lending_accounting_settings;
create policy lending_accounting_settings_tenant_read
on public.lending_accounting_settings
for select to authenticated
using (private.lending_can_access(institution_id));

drop policy if exists lending_accounting_settings_director_update on public.lending_accounting_settings;
create policy lending_accounting_settings_director_update
on public.lending_accounting_settings
for update to authenticated
using (private.lending_is_member(institution_id, array['director']::text[]))
with check (private.lending_is_member(institution_id, array['director']::text[]));

grant select, update on public.lending_accounting_settings to authenticated;
