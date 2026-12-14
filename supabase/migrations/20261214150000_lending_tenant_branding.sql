create table if not exists public.lending_branding (
  institution_id uuid primary key references public.lending_institutions(id) on delete cascade,
  logo_url text,
  logo_path text,
  primary_color text not null default '#2563EB' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null default '#0F172A' check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text not null default '#F59E0B' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  font_family text not null default 'Plus Jakarta Sans' check (font_family in ('Plus Jakarta Sans','Inter','Manrope','Nunito','Poppins','Lato','Roboto','DM Sans','Open Sans')),
  corner_style text not null default 'rounded' check (corner_style in ('rounded','soft','square')),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lending_branding enable row level security;
drop policy if exists lending_branding_member_read on public.lending_branding;
create policy lending_branding_member_read on public.lending_branding for select to authenticated using (private.lending_can_access(institution_id));
drop policy if exists lending_branding_director_insert on public.lending_branding;
create policy lending_branding_director_insert on public.lending_branding for insert to authenticated with check (private.lending_is_member(institution_id, array['director']::text[]));
drop policy if exists lending_branding_director_update on public.lending_branding;
create policy lending_branding_director_update on public.lending_branding for update to authenticated using (private.lending_is_member(institution_id, array['director']::text[])) with check (private.lending_is_member(institution_id, array['director']::text[]));
grant select, insert, update on public.lending_branding to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('lending-branding','lending-branding',true,2097152,array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do update set public=true,file_size_limit=2097152,allowed_mime_types=array['image/jpeg','image/png','image/webp','image/svg+xml'];
drop policy if exists lending_branding_logo_public_read on storage.objects;
create policy lending_branding_logo_public_read on storage.objects for select to anon, authenticated using (bucket_id='lending-branding');
drop policy if exists lending_branding_logo_director_upload on storage.objects;
create policy lending_branding_logo_director_upload on storage.objects for insert to authenticated with check (bucket_id='lending-branding' and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$' and private.lending_is_member(((storage.foldername(name))[1])::uuid, array['director']::text[]));
drop policy if exists lending_branding_logo_director_update on storage.objects;
create policy lending_branding_logo_director_update on storage.objects for update to authenticated using (bucket_id='lending-branding' and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$' and private.lending_is_member(((storage.foldername(name))[1])::uuid, array['director']::text[])) with check (bucket_id='lending-branding' and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$' and private.lending_is_member(((storage.foldername(name))[1])::uuid, array['director']::text[]));
drop policy if exists lending_branding_logo_director_delete on storage.objects;
create policy lending_branding_logo_director_delete on storage.objects for delete to authenticated using (bucket_id='lending-branding' and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$' and private.lending_is_member(((storage.foldername(name))[1])::uuid, array['director']::text[]));
