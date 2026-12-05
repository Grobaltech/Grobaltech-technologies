alter table public.hospital_memberships add column if not exists email text;

create or replace function private.sync_hospital_membership_email()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
begin
  if new.email is null or btrim(new.email) = '' then
    select u.email into new.email from auth.users u where u.id = new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists hospital_membership_sync_email on public.hospital_memberships;
create trigger hospital_membership_sync_email
before insert or update of user_id on public.hospital_memberships
for each row execute function private.sync_hospital_membership_email();

update public.hospital_memberships hm
set email=u.email
from auth.users u
where u.id=hm.user_id and hm.email is null;
