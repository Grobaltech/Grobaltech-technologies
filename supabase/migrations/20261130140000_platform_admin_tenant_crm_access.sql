-- Allow explicitly provisioned Grobaltech platform administrators to administer tenant CRM data.
-- This does not grant access to school users or expose tenant data to anon.
do $$
declare t record;
begin
  for t in
    select c.table_name
    from information_schema.columns c
    where c.table_schema = 'public' and c.column_name = 'school_id'
      and c.table_name not in ('schools','school_applications','school_members','school_domains')
  loop
    execute format('alter table public.%I enable row level security', t.table_name);
    if not exists (
      select 1 from pg_policies
      where schemaname='public' and tablename=t.table_name
        and policyname='platform administrators manage tenant records'
    ) then
      execute format(
        'create policy "platform administrators manage tenant records" on public.%I for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin())',
        t.table_name
      );
    end if;
    execute format('grant select, insert, update, delete on public.%I to authenticated', t.table_name);
  end loop;
end $$;
