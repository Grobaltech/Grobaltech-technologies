drop policy if exists "social members read own workspace members" on public.social_workspace_members;
create policy "social members read own workspace members" on public.social_workspace_members
  for select to authenticated using (
    private.is_platform_admin() or private.social_workspace_role(workspace_id) is not null
  );

-- Ensure workspace-member reads are evaluated through the private, non-recursive helper.
grant usage on schema private to authenticated;
