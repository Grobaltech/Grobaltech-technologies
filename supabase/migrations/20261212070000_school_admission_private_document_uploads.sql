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

-- Passport photos and photographed result slips are permitted in the private bucket.
update storage.buckets
set allowed_mime_types = array[
  'application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain','text/csv','image/jpeg','image/png','image/webp'
]
where id='school-documents';

-- Admission decision-makers can read the private documents for their own school.
drop policy if exists "Admission reviewers read school documents" on storage.objects;
create policy "Admission reviewers read school documents"
on storage.objects for select to authenticated
using (
  bucket_id='school-documents'
  and (
    private.is_super_admin()
    or private.has_school_role(
      ((storage.foldername(name))[1])::uuid,
      array['owner','admin','registrar','school_director','headteacher']::public.member_role[]
    )
  )
);
