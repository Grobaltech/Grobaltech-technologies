-- Tighten nullable-tenant tables: only genuine shared reference catalogs allow global reads.
begin;

drop policy if exists business_suite_collection_files_tenant_read on public.business_suite_collection_files;
create policy business_suite_collection_files_tenant_read on public.business_suite_collection_files
  for select to authenticated using (private.has_business_suite_access(tenant_id));

drop policy if exists business_suite_conversations_tenant_read on public.business_suite_conversations;
create policy business_suite_conversations_tenant_read on public.business_suite_conversations
  for select to authenticated using (private.has_business_suite_access(tenant_id));

drop policy if exists business_suite_coupon_codes_tenant_read on public.business_suite_coupon_codes;
drop policy if exists business_suite_coupon_codes_tenant_insert on public.business_suite_coupon_codes;
drop policy if exists business_suite_coupon_codes_tenant_update on public.business_suite_coupon_codes;
drop policy if exists business_suite_coupon_codes_tenant_delete on public.business_suite_coupon_codes;
create policy business_suite_coupon_codes_tenant_read on public.business_suite_coupon_codes
  for select to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_coupon_codes_tenant_insert on public.business_suite_coupon_codes
  for insert to authenticated with check (tenant_id is not null and private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_coupon_codes_tenant_update on public.business_suite_coupon_codes
  for update to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_coupon_codes_tenant_delete on public.business_suite_coupon_codes
  for delete to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));

drop policy if exists business_suite_messages_tenant_read on public.business_suite_messages;
create policy business_suite_messages_tenant_read on public.business_suite_messages
  for select to authenticated using (private.has_business_suite_access(tenant_id));

drop policy if exists business_suite_payhere_transactions_tenant_read on public.business_suite_payhere_transactions;
create policy business_suite_payhere_transactions_tenant_read on public.business_suite_payhere_transactions
  for select to authenticated using (private.has_business_suite_access(tenant_id));

drop policy if exists business_suite_settings_tenant_read on public.business_suite_settings;
drop policy if exists business_suite_settings_tenant_insert on public.business_suite_settings;
drop policy if exists business_suite_settings_tenant_update on public.business_suite_settings;
drop policy if exists business_suite_settings_tenant_delete on public.business_suite_settings;
create policy business_suite_settings_tenant_read on public.business_suite_settings
  for select to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_settings_tenant_insert on public.business_suite_settings
  for insert to authenticated with check (tenant_id is not null and private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_settings_tenant_update on public.business_suite_settings
  for update to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_settings_tenant_delete on public.business_suite_settings
  for delete to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));

drop policy if exists business_suite_system_settings_tenant_read on public.business_suite_system_settings;
drop policy if exists business_suite_system_settings_tenant_insert on public.business_suite_system_settings;
drop policy if exists business_suite_system_settings_tenant_update on public.business_suite_system_settings;
drop policy if exists business_suite_system_settings_tenant_delete on public.business_suite_system_settings;
create policy business_suite_system_settings_tenant_read on public.business_suite_system_settings
  for select to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_system_settings_tenant_insert on public.business_suite_system_settings
  for insert to authenticated with check (tenant_id is not null and private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_system_settings_tenant_update on public.business_suite_system_settings
  for update to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_system_settings_tenant_delete on public.business_suite_system_settings
  for delete to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));

drop policy if exists business_suite_vehicle_type_diagram_views_tenant_read on public.business_suite_vehicle_type_diagram_views;
create policy business_suite_vehicle_type_diagram_views_tenant_read on public.business_suite_vehicle_type_diagram_views
  for select to authenticated using (private.has_business_suite_access(tenant_id));

-- These nullable-tenant tables are intentionally shared catalogs/templates.
-- Global rows (tenant_id IS NULL) are readable; only tenant-owned rows can be changed.
commit;
