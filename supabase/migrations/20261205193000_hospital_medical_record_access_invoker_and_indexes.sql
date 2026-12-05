drop policy if exists hospital_medical_record_access_insert on public.hospital_medical_record_access_logs;
create policy hospital_medical_record_access_insert on public.hospital_medical_record_access_logs for insert to authenticated with check (
 actor_user_id=(select auth.uid())
 and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer','auditor']::text[])
 and ((access_action='upload_document' and document_id is not null and medical_record_id is null and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[]))
  or (access_action='download_document' and document_id is not null and medical_record_id is null)
  or (access_action='view_record' and medical_record_id is not null and document_id is null))
 and (medical_record_id is null or exists(select 1 from public.hospital_medical_records r where r.hospital_id=hospital_medical_record_access_logs.hospital_id and r.patient_id=hospital_medical_record_access_logs.patient_id and r.id=hospital_medical_record_access_logs.medical_record_id))
 and (document_id is null or exists(select 1 from public.hospital_medical_documents d where d.hospital_id=hospital_medical_record_access_logs.hospital_id and d.patient_id=hospital_medical_record_access_logs.patient_id and d.id=hospital_medical_record_access_logs.document_id and (access_action<>'download_document' or d.upload_status='available')))
);
create or replace function public.hospital_log_medical_record_access(p_hospital_id uuid,p_patient_id uuid,p_record_id uuid,p_document_id uuid,p_action text)
returns bigint language plpgsql security invoker set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_id bigint;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if p_action not in('view_record','download_document','upload_document') then raise exception 'Unsupported access event'; end if;
 insert into public.hospital_medical_record_access_logs(hospital_id,patient_id,medical_record_id,document_id,actor_user_id,access_action) values(p_hospital_id,p_patient_id,p_record_id,p_document_id,v_user,p_action) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.hospital_log_medical_record_access(uuid,uuid,uuid,uuid,text) from public,anon;
grant execute on function public.hospital_log_medical_record_access(uuid,uuid,uuid,uuid,text) to authenticated;
grant insert on public.hospital_medical_record_access_logs to authenticated;
create index if not exists hospital_medical_records_amendment_idx on public.hospital_medical_records(hospital_id,amended_from_id) where amended_from_id is not null;
create index if not exists hospital_medical_access_record_idx on public.hospital_medical_record_access_logs(hospital_id,medical_record_id) where medical_record_id is not null;
create index if not exists hospital_medical_access_document_idx on public.hospital_medical_record_access_logs(hospital_id,document_id) where document_id is not null;
