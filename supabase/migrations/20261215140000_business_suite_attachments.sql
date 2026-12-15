-- Business Suite attachments: tenant-scoped metadata and private object storage.
-- Uses the existing Grobaltech Supabase project and Business Suite membership helper.

begin;

create table if not exists public.business_suite_attachments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 10485760),
  file_type text not null,
  category text,
  description text,
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  is_private boolean not null default true,
  entity_type text not null check (length(trim(entity_type)) between 1 and 100),
  entity_id uuid not null,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, file_path)
);

create index if not exists business_suite_attachments_entity_idx
  on public.business_suite_attachments(tenant_id, entity_type, entity_id, created_at desc);

create index if not exists business_suite_attachments_hash_idx
  on public.business_suite_attachments(tenant_id, content_hash);

alter table public.business_suite_attachments enable row level security;

create policy "Business Suite members read attachments"
  on public.business_suite_attachments
  for select to authenticated
  using (private.has_business_suite_access(tenant_id));

create policy "Business Suite managers upload attachments"
  on public.business_suite_attachments
  for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and private.has_business_suite_access(
      tenant_id,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

create policy "Business Suite managers delete attachments"
  on public.business_suite_attachments
  for delete to authenticated
  using (
    private.has_business_suite_access(
      tenant_id,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-suite-attachments',
  'business-suite-attachments',
  false,
  10485760,
  array[
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Business Suite members read attachment objects"
  on storage.objects
  for select to authenticated
  using (
    bucket_id = 'business-suite-attachments'
    and private.has_business_suite_access(
      nullif((storage.foldername(name))[1], '')::uuid
    )
  );

create policy "Business Suite managers upload attachment objects"
  on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'business-suite-attachments'
    and private.has_business_suite_access(
      nullif((storage.foldername(name))[1], '')::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

create policy "Business Suite managers delete attachment objects"
  on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-suite-attachments'
    and private.has_business_suite_access(
      nullif((storage.foldername(name))[1], '')::uuid,
      array['owner','admin','manager','supervisor','inventory_manager']
    )
  );

commit;
