-- Business Suite private file storage and audit trail.
insert into storage.buckets (id, name, public, file_size_limit)
values ('business-suite-files', 'business-suite-files', false, 104857600)
on conflict (id) do update set public = false, file_size_limit = 104857600;

create table if not exists public.business_suite_file_audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  file_id uuid,
  user_id uuid not null references auth.users(id) on delete restrict,
  action text not null,
  file_name text,
  ip_address text,
  user_agent text,
  details jsonb,
  created_at timestamptz not null default now()
);

create index if not exists business_suite_file_audit_tenant_created_idx
  on public.business_suite_file_audit_logs(tenant_id, created_at desc);
create index if not exists business_suite_file_audit_file_idx
  on public.business_suite_file_audit_logs(tenant_id, file_id);

alter table public.business_suite_file_audit_logs enable row level security;

drop policy if exists business_suite_file_audit_read on public.business_suite_file_audit_logs;
create policy business_suite_file_audit_read
  on public.business_suite_file_audit_logs for select to authenticated
  using (private.has_business_suite_access(tenant_id, array['owner','admin','manager']));

drop policy if exists business_suite_file_audit_insert on public.business_suite_file_audit_logs;
create policy business_suite_file_audit_insert
  on public.business_suite_file_audit_logs for insert to authenticated
  with check (
    user_id = auth.uid()
    and private.has_business_suite_access(tenant_id, array['owner','admin','manager','supervisor','cashier','inventory_manager','accountant'])
  );

drop policy if exists business_suite_files_read on storage.objects;
create policy business_suite_files_read on storage.objects
  for select to authenticated
  using (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  );

drop policy if exists business_suite_files_upload on storage.objects;
create policy business_suite_files_upload on storage.objects
  for insert to authenticated
  with check (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  );

drop policy if exists business_suite_files_update on storage.objects;
create policy business_suite_files_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  )
  with check (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

drop policy if exists business_suite_files_delete on storage.objects;
create policy business_suite_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','inventory_manager'])
          else false
        end
      else false
    end
  );

drop policy if exists business_suite_files_update on storage.objects;
create policy business_suite_files_update on storage.objects
  for update to authenticated
  using (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  )
  with check (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

drop policy if exists business_suite_files_delete on storage.objects;
create policy business_suite_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','inventory_manager'])
          else false
        end
      else false
    end
  )
  with check (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  );

drop policy if exists business_suite_files_delete on storage.objects;
create policy business_suite_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','inventory_manager'])
          else false
        end
      else false
    end
  );

drop policy if exists business_suite_files_delete on storage.objects;
create policy business_suite_files_delete on storage.objects
  for delete to authenticated
  using (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','inventory_manager'])
          else false
        end
      else false
    end
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','cashier','inventory_manager','accountant'])
          else false
        end
      else false
    end
  );

drop policy if exists business_suite_files_upload on storage.objects;
create policy business_suite_files_upload on storage.objects
  for insert to authenticated
  with check (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  );

drop policy if exists business_suite_files_update on storage.objects;
create policy business_suite_files_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  )
  with check (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

drop policy if exists business_suite_files_delete on storage.objects;
create policy business_suite_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','inventory_manager'])
          else false
        end
      else false
    end
  );

drop policy if exists business_suite_files_update on storage.objects;
create policy business_suite_files_update on storage.objects
  for update to authenticated
  using (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  )
  with check (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

drop policy if exists business_suite_files_delete on storage.objects;
create policy business_suite_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','inventory_manager'])
          else false
        end
      else false
    end
  )
  with check (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  );

drop policy if exists business_suite_files_delete on storage.objects;
create policy business_suite_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-suite-files'
    and private.has_business_suite_access(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','inventory_manager'])
          else false
        end
      else false
    end
  );

drop policy if exists business_suite_files_delete on storage.objects;
create policy business_suite_files_delete on storage.objects
  for delete to authenticated
  using (
    case
      when bucket_id = 'business-suite-files' then
        case
          when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  );

          then private.has_business_suite_access(split_part(name, '/', 1)::uuid, array['owner','admin','manager','supervisor','inventory_manager'])
          else false
        end
      else false
    end
  );
