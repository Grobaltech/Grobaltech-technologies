create table if not exists public.tenant_branding (
  tenant_type text not null check (tenant_type in ('school','hospital','social')),
  tenant_id uuid not null,
  logo_url text,
  logo_path text,
  primary_color text not null default '#462396' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null default '#1F2937' check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text not null default '#E11973' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  font_family text not null default 'Plus Jakarta Sans' check (font_family in ('Plus Jakarta Sans','Inter','Manrope','Nunito','Poppins','Lato','Roboto','DM Sans','Open Sans')),
  corner_style text not null default 'rounded' check (corner_style in ('rounded','soft','square')),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (tenant_type, tenant_id)
);

alter table public.tenant_branding enable row level security;

drop policy if exists tenant_branding_member_read on public.tenant_branding;
create policy tenant_branding_member_read on public.tenant_branding
for select to authenticated using (
  (tenant_type='school' and exists (select 1 from public.school_members m where m.school_id=tenant_id and m.user_id=(select auth.uid()) and m.active))
  or (tenant_type='hospital' and exists (select 1 from public.hospital_memberships m where m.hospital_id=tenant_id and m.user_id=(select auth.uid()) and m.active))
  or (tenant_type='social' and exists (select 1 from public.social_workspace_members m where m.workspace_id=tenant_id and m.user_id=(select auth.uid()) and m.active))
);

drop policy if exists tenant_branding_admin_write on public.tenant_branding;
create policy tenant_branding_admin_write on public.tenant_branding
for all to authenticated using (
  (tenant_type='school' and exists (select 1 from public.school_members m where m.school_id=tenant_id and m.user_id=(select auth.uid()) and m.active and m.role::text in ('owner','admin','school_director','headteacher')))
  or (tenant_type='hospital' and exists (select 1 from public.hospital_memberships m where m.hospital_id=tenant_id and m.user_id=(select auth.uid()) and m.active and m.role in ('hospital_owner','hospital_admin')))
  or (tenant_type='social' and exists (select 1 from public.social_workspace_members m where m.workspace_id=tenant_id and m.user_id=(select auth.uid()) and m.active and m.role in ('owner','admin')))
) with check (
  (tenant_type='school' and exists (select 1 from public.school_members m where m.school_id=tenant_id and m.user_id=(select auth.uid()) and m.active and m.role::text in ('owner','admin','school_director','headteacher')))
  or (tenant_type='hospital' and exists (select 1 from public.hospital_memberships m where m.hospital_id=tenant_id and m.user_id=(select auth.uid()) and m.active and m.role in ('hospital_owner','hospital_admin')))
  or (tenant_type='social' and exists (select 1 from public.social_workspace_members m where m.workspace_id=tenant_id and m.user_id=(select auth.uid()) and m.active and m.role in ('owner','admin')))
);

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('tenant-branding','tenant-branding',true,2097152,array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set public=true,file_size_limit=2097152,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists tenant_branding_logo_read on storage.objects;
create policy tenant_branding_logo_read on storage.objects for select to public using (bucket_id='tenant-branding');

drop policy if exists tenant_branding_logo_insert on storage.objects;
create policy tenant_branding_logo_insert on storage.objects for insert to authenticated with check (
  bucket_id='tenant-branding' and (
    (split_part(name,'/',1)='school' and exists(select 1 from public.school_members m where m.school_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role::text in ('owner','admin','school_director','headteacher')))
    or (split_part(name,'/',1)='hospital' and exists(select 1 from public.hospital_memberships m where m.hospital_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role in ('hospital_owner','hospital_admin')))
    or (split_part(name,'/',1)='social' and exists(select 1 from public.social_workspace_members m where m.workspace_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role in ('owner','admin')))
  )
);

drop policy if exists tenant_branding_logo_update on storage.objects;
create policy tenant_branding_logo_update on storage.objects for update to authenticated using (
  bucket_id='tenant-branding' and (
    (split_part(name,'/',1)='school' and exists(select 1 from public.school_members m where m.school_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role::text in ('owner','admin','school_director','headteacher')))
    or (split_part(name,'/',1)='hospital' and exists(select 1 from public.hospital_memberships m where m.hospital_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role in ('hospital_owner','hospital_admin')))
    or (split_part(name,'/',1)='social' and exists(select 1 from public.social_workspace_members m where m.workspace_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role in ('owner','admin')))
  )
) with check (
  bucket_id='tenant-branding' and (
    (split_part(name,'/',1)='school' and exists(select 1 from public.school_members m where m.school_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role::text in ('owner','admin','school_director','headteacher')))
    or (split_part(name,'/',1)='hospital' and exists(select 1 from public.hospital_memberships m where m.hospital_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role in ('hospital_owner','hospital_admin')))
    or (split_part(name,'/',1)='social' and exists(select 1 from public.social_workspace_members m where m.workspace_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role in ('owner','admin')))
  )
);

drop policy if exists tenant_branding_logo_delete on storage.objects;
create policy tenant_branding_logo_delete on storage.objects for delete to authenticated using (
  bucket_id='tenant-branding' and (
    (split_part(name,'/',1)='school' and exists(select 1 from public.school_members m where m.school_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role::text in ('owner','admin','school_director','headteacher')))
    or (split_part(name,'/',1)='hospital' and exists(select 1 from public.hospital_memberships m where m.hospital_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role in ('hospital_owner','hospital_admin')))
    or (split_part(name,'/',1)='social' and exists(select 1 from public.social_workspace_members m where m.workspace_id::text=split_part(name,'/',2) and m.user_id=(select auth.uid()) and m.active and m.role in ('owner','admin')))
  )
);
