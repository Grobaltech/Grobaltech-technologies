create or replace function private.guard_hospital_medical_record_lock()
returns trigger language plpgsql set search_path=''
as $$
begin
 if old.status in('signed','amended','void') then raise exception 'Finalised medical records are immutable; create an amendment instead'; end if;
 if new.hospital_id<>old.hospital_id or new.patient_id<>old.patient_id or new.created_by<>old.created_by then raise exception 'Medical record tenant, patient and author are immutable'; end if;
 if old.status='draft' and new.status='signed' then
  if new.signed_by is distinct from auth.uid() or new.signed_at is null or new.locked_at is null
   or not private.has_hospital_access(old.hospital_id,array['hospital_owner','hospital_admin','doctor','midwife']::text[]) then
   raise exception 'Only an authorised clinician may sign and lock a medical record';
  end if;
 end if;
 return new;
end $$;
create or replace function private.guard_hospital_medical_document_metadata()
returns trigger language plpgsql set search_path=''
as $$
begin
 if new.hospital_id<>old.hospital_id or new.patient_id<>old.patient_id or new.id<>old.id
  or new.medical_record_id is distinct from old.medical_record_id or new.storage_path<>old.storage_path
  or new.file_name<>old.file_name or new.mime_type<>old.mime_type or new.file_size_bytes<>old.file_size_bytes
  or new.uploaded_by<>old.uploaded_by then
  raise exception 'Document identity, patient, tenant, file and storage metadata are immutable';
 end if;
 if old.upload_status='pending_upload' and new.upload_status not in('pending_upload','available','failed') then raise exception 'Invalid pending document transition'; end if;
 if old.upload_status='failed' and new.upload_status not in('failed','pending_upload') then raise exception 'Invalid failed document transition'; end if;
 if old.upload_status='available' and new.upload_status<>'archived' then raise exception 'Available documents can only be archived'; end if;
 if old.upload_status='available' and not private.has_hospital_access(old.hospital_id,array['hospital_owner','hospital_admin','records_officer']::text[]) then raise exception 'Only records officers or hospital administrators can archive documents'; end if;
 if new.upload_status='archived' then new.archived_at:=coalesce(new.archived_at,now()); end if;
 return new;
end $$;
revoke all on function private.guard_hospital_medical_document_metadata() from public,anon,authenticated;
drop trigger if exists hospital_medical_document_metadata_guard on public.hospital_medical_documents;
create trigger hospital_medical_document_metadata_guard before update on public.hospital_medical_documents for each row execute function private.guard_hospital_medical_document_metadata();
create or replace function public.hospital_log_medical_record_access(p_hospital_id uuid,p_patient_id uuid,p_record_id uuid,p_document_id uuid,p_action text)
returns bigint language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_id bigint; v_confidentiality text;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if p_action not in('view_record','download_document','upload_document') then raise exception 'Unsupported access event'; end if;
 if p_action='upload_document' and (p_document_id is null or p_record_id is not null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[])) then raise exception 'Document upload access is not authorised'; end if;
 if p_action='view_record' and (p_record_id is null or p_document_id is not null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer','auditor']::text[])) then raise exception 'Medical record view access is not authorised'; end if;
 if p_action='download_document' and (p_document_id is null or p_record_id is not null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer','auditor']::text[])) then raise exception 'Document download access is not authorised'; end if;
 if p_record_id is not null then
  select confidentiality into v_confidentiality from public.hospital_medical_records where hospital_id=p_hospital_id and patient_id=p_patient_id and id=p_record_id;
  if not found then raise exception 'Medical record not found'; end if;
 else
  select confidentiality into v_confidentiality from public.hospital_medical_documents where hospital_id=p_hospital_id and patient_id=p_patient_id and id=p_document_id and (p_action<>'download_document' or upload_status='available');
  if not found then raise exception 'Medical document not found or unavailable'; end if;
 end if;
 if v_confidentiality='restricted' and not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[]) then raise exception 'Restricted medical record access is not authorised'; end if;
 insert into public.hospital_medical_record_access_logs(hospital_id,patient_id,medical_record_id,document_id,actor_user_id,access_action) values(p_hospital_id,p_patient_id,p_record_id,p_document_id,v_user,p_action) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.hospital_log_medical_record_access(uuid,uuid,uuid,uuid,text) from public,anon;
grant execute on function public.hospital_log_medical_record_access(uuid,uuid,uuid,uuid,text) to authenticated;
