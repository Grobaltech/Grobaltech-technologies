-- Cache auth.uid() per statement in Business Suite RLS policies.
begin;
drop policy if exists business_suite_admin_audit_insert on public.business_suite_admin_audit_logs;
create policy business_suite_admin_audit_insert on public.business_suite_admin_audit_logs
 for insert to authenticated with check (
   actor_user_id = (select auth.uid()) and public.business_suite_is_admin(tenant_id)
 );
drop policy if exists business_suite_admin_rate_limits_admin on public.business_suite_admin_rate_limits;
create policy business_suite_admin_rate_limits_admin on public.business_suite_admin_rate_limits
 for all to authenticated using (
   user_id = (select auth.uid()) and public.business_suite_is_admin(tenant_id)
 ) with check (
   user_id = (select auth.uid()) and public.business_suite_is_admin(tenant_id)
 );
drop policy if exists business_suite_admin_sessions_self on public.business_suite_admin_sessions;
create policy business_suite_admin_sessions_self on public.business_suite_admin_sessions
 for all to authenticated using (
   user_id = (select auth.uid()) and public.business_suite_is_admin(tenant_id)
 ) with check (
   user_id = (select auth.uid()) and public.business_suite_is_admin(tenant_id)
 );
drop policy if exists business_suite_ai_error_logs_insert on public.business_suite_ai_error_logs;
create policy business_suite_ai_error_logs_insert on public.business_suite_ai_error_logs
 for insert to authenticated with check (
   user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id)
 );
drop policy if exists business_suite_ai_error_logs_update on public.business_suite_ai_error_logs;
create policy business_suite_ai_error_logs_update on public.business_suite_ai_error_logs
 for update to authenticated using (
   user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id)
 ) with check (
   user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id)
 );
commit;
