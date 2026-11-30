-- Tenant-isolated storage for school websites.
-- Public bucket is for website images only; documents remain private and use signed URLs.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values
 ('school-media','school-media',true,52428800,array['image/jpeg','image/png','image/webp','image/gif','image/avif','image/svg+xml']),
 ('school-documents','school-documents',false,20971520,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','text/plain','text/csv'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "School media public read" on storage.objects;
create policy "School media public read" on storage.objects for select to anon,authenticated using(bucket_id='school-media');

drop policy if exists "School admins upload media" on storage.objects;
create policy "School admins upload media" on storage.objects for insert to authenticated with check(
 bucket_id='school-media' and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin']::public.member_role[]))
);
drop policy if exists "School admins update media" on storage.objects;
create policy "School admins update media" on storage.objects for update to authenticated
using(bucket_id='school-media' and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin']::public.member_role[])))
with check(bucket_id='school-media' and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin']::public.member_role[])));
drop policy if exists "School admins delete media" on storage.objects;
create policy "School admins delete media" on storage.objects for delete to authenticated
using(bucket_id='school-media' and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin']::public.member_role[])));

drop policy if exists "School members read documents" on storage.objects;
create policy "School members read documents" on storage.objects for select to authenticated
using(bucket_id='school-documents' and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin','registrar','bursar','teacher','staff']::public.member_role[])));
drop policy if exists "School admins upload documents" on storage.objects;
create policy "School admins upload documents" on storage.objects for insert to authenticated with check(
 bucket_id='school-documents' and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin','registrar','bursar']::public.member_role[]))
);
drop policy if exists "School admins update documents" on storage.objects;
create policy "School admins update documents" on storage.objects for update to authenticated
using(bucket_id='school-documents' and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin','registrar','bursar']::public.member_role[])))
with check(bucket_id='school-documents' and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin','registrar','bursar']::public.member_role[])));
drop policy if exists "School admins delete documents" on storage.objects;
create policy "School admins delete documents" on storage.objects for delete to authenticated
using(bucket_id='school-documents' and (private.is_super_admin() or private.has_school_role(((storage.foldername(name))[1])::uuid,array['owner','admin','registrar','bursar']::public.member_role[])));
