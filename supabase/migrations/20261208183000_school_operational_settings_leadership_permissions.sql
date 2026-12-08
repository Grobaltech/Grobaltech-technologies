-- Align operational-settings management permissions with the platform's
-- established owner/admin/director/headteacher leadership role set.
drop policy if exists "school leaders manage operational settings" on public.school_operational_settings;
create policy "school leaders manage operational settings"
  on public.school_operational_settings for insert to authenticated
  with check (
    private.is_platform_admin()
    or private.has_school_role(school_id, array['owner','admin','school_director','headteacher']::public.member_role[])
  );

drop policy if exists "school leaders update operational settings" on public.school_operational_settings;
create policy "school leaders update operational settings"
  on public.school_operational_settings for update to authenticated
  using (
    private.is_platform_admin()
    or private.has_school_role(school_id, array['owner','admin','school_director','headteacher']::public.member_role[])
  )
  with check (
    private.is_platform_admin()
    or private.has_school_role(school_id, array['owner','admin','school_director','headteacher']::public.member_role[])
  );
