-- Give only explicitly provisioned Grobaltech super administrators full tenant CRM access.
-- School members retain their existing tenant-scoped policies; anon receives no access.
do $$
declare
  t record;
begin
  for t in
    select c.table_name
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.column_name = 'school_id'
      and c.table_name not in ('school_applications')
  loop
    execute format('alter table public.%I enable row level security', t.table_name);

    if not exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = t.table_name
        and policyname = 'super administrator full access'
    ) then
      execute format(
        'create policy "super administrator full access" on public.%I for all to authenticated using (private.is_super_admin()) with check (private.is_super_admin())',
        t.table_name
      );
    end if;

    execute format(
      'grant select, insert, update, delete on public.%I to authenticated',
      t.table_name
    );
  end loop;
end
$$;
