begin;
drop index if exists public.business_suite_efris_connections_tenant_uq;
create unique index if not exists business_suite_efris_connections_tenant_branch_uq
 on public.business_suite_efris_connections(tenant_id,coalesce(branch_id,'00000000-0000-0000-0000-000000000000'::uuid));
commit;