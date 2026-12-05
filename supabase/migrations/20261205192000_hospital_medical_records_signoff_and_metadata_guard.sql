drop policy if exists hospital_medical_records_update_draft on public.hospital_medical_records;
create policy hospital_medical_records_update_draft on public.hospital_medical_records for update to authenticated
using(status='draft' and (created_by=(select auth.uid()) or private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','midwife']::text[])))
with check(status in('draft','signed') and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[]));
create or replace function private.guard_hospital_medical_document_metadata()
returns trigger language plpgsql set search_path=''
as $$
begin
 if new.hospital_id<>old.hospital_id or new.patient_id<>old.patient_id or new.id<>old.id
  or new.medical_record_id is distinct from old.medical_record_id or new.storage_path<>old.storage_path
  or new.file_name<>old.file_name or new.mime_type<>old.mime_type or new.file_size_bytes<>old.file_size_bytes
  or new.uploaded_by<>old.uploaded_by or new.title<>old.title or new.document_type<>old.document_type
  or new.confidentiality<>old.confidentiality then raise exception 'Document identity, patient, tenant, classification and file metadata are immutable'; end if;
 if old.upload_status='pending_upload' and new.upload_status not in('pending_upload','available','failed') then raise exception 'Invalid pending document transition'; end if;
 if old.upload_status='failed' and new.upload_status not in('failed','pending_upload') then raise exception 'Invalid failed document transition'; end if;
 if old.upload_status='available' and new.upload_status<>'archived' then raise exception 'Available documents can only be archived'; end if;
 if old.upload_status='available' and not private.has_hospital_access(old.hospital_id,array['hospital_owner','hospital_admin','records_officer']::text[]) then raise exception 'Only records officers or hospital administrators can archive documents'; end if;
 if new.upload_status='archived' then new.archived_at:=coalesce(new.archived_at,now()); end if;
 return new;
end $$;
