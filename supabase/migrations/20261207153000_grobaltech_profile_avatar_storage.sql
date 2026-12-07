-- Private ownership for uploads; public read is intentional so users can display
-- their chosen avatar on public professional profiles.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('grobaltech-profile-avatars','grobaltech-profile-avatars',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public=true, file_size_limit=5242880, allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists grobaltech_profile_avatars_public_read on storage.objects;
create policy grobaltech_profile_avatars_public_read on storage.objects
for select to public
using (bucket_id='grobaltech-profile-avatars');

drop policy if exists grobaltech_profile_avatars_owner_insert on storage.objects;
create policy grobaltech_profile_avatars_owner_insert on storage.objects
for insert to authenticated
with check (bucket_id='grobaltech-profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists grobaltech_profile_avatars_owner_update on storage.objects;
create policy grobaltech_profile_avatars_owner_update on storage.objects
for update to authenticated
using (bucket_id='grobaltech-profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='grobaltech-profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists grobaltech_profile_avatars_owner_delete on storage.objects;
create policy grobaltech_profile_avatars_owner_delete on storage.objects
for delete to authenticated
using (bucket_id='grobaltech-profile-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
