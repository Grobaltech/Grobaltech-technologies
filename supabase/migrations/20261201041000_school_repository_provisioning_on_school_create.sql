-- Keep a repository provisioning record for every tenant, including existing tenants.
create or replace function public.ensure_school_repository_provisioning()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.school_repository_provisioning
    (school_id, repository_full_name, repository_path, branch_name, status)
  values
    (new.id, 'Grobaltech/Grobaltech-technologies', 'school-sites/' || new.slug, 'main', 'pending')
  on conflict (school_id) do nothing;
  return new;
end;
$$;

revoke all on function public.ensure_school_repository_provisioning() from public, anon, authenticated;
drop trigger if exists schools_repository_provisioning_record on public.schools;
create trigger schools_repository_provisioning_record
  after insert on public.schools
  for each row execute function public.ensure_school_repository_provisioning();

insert into public.school_repository_provisioning
  (school_id, repository_full_name, repository_path, branch_name, status)
select id, 'Grobaltech/Grobaltech-technologies', 'school-sites/' || slug, 'main', 'pending'
from public.schools
where deleted_at is null
on conflict (school_id) do nothing;
