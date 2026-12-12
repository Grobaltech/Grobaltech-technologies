-- Allow authenticated applicants to upload their own private admission documents.
-- Documents are stored under: school_id / uploader_user_id / generated-file-name.
drop policy if exists "Applicants upload own admission documents" on storage.objects;
create policy "Applicants upload own admission documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'school-documents'
  and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  and (storage.foldername(name))[2] = auth.uid()::text
  and exists (
    select 1 from public.schools s
    where s.id = ((storage.foldername(name))[1])::uuid
      and s.status = 'active'
  )
);
