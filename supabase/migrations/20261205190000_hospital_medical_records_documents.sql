-- Medical records and private document vault. All records are tenant-bound and immutable after clinical sign-off.
create table public.hospital_medical_records (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 patient_id uuid not null, encounter_id uuid,
 record_type text not null check(record_type in('clinical_note','discharge_summary','referral','consent','procedure_note','external_record','correspondence','other')),
 title text not null check(length(trim(title)) between 2 and 180), summary text,
 body text not null check(length(trim(body)) between 1 and 50000),
 confidentiality text not null default 'standard' check(confidentiality in('standard','restricted')),
 status text not null default 'draft' check(status in('draft','signed','amended','void')),
 recorded_at timestamptz not null default now(), created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 signed_by uuid references auth.users(id) on delete restrict, signed_at timestamptz, locked_at timestamptz,
 amended_from_id uuid, amendment_reason text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(hospital_id,id),
 foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict,
 foreign key(hospital_id,encounter_id) references public.hospital_encounters(hospital_id,id) on delete restrict,
 foreign key(hospital_id,amended_from_id) references public.hospital_medical_records(hospital_id,id) on delete restrict,
 check((status in('signed','amended') and signed_by is not null and signed_at is not null and locked_at is not null) or status in('draft','void')),
 check(amended_from_id is null or (amendment_reason is not null and length(trim(amendment_reason))>=5))
);
create index hospital_medical_records_patient_timeline_idx on public.hospital_medical_records(hospital_id,patient_id,recorded_at desc);
create index hospital_medical_records_encounter_idx on public.hospital_medical_records(hospital_id,encounter_id) where encounter_id is not null;
create index hospital_medical_records_type_status_idx on public.hospital_medical_records(hospital_id,record_type,status,recorded_at desc);

create table public.hospital_medical_documents (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 patient_id uuid not null, medical_record_id uuid,
 title text not null check(length(trim(title)) between 2 and 180),
 document_type text not null check(document_type in('identification','consent','referral','discharge','laboratory','imaging','prescription','external_history','insurance','other')),
 file_name text not null check(length(trim(file_name)) between 1 and 255),
 mime_type text not null check(mime_type in('application/pdf','image/jpeg','image/png','image/webp','text/plain')),
 file_size_bytes bigint not null check(file_size_bytes between 1 and 15728640), storage_path text not null unique,
 confidentiality text not null default 'standard' check(confidentiality in('standard','restricted')),
 upload_status text not null default 'pending_upload' check(upload_status in('pending_upload','available','failed','archived')),
 uploaded_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(), archived_at timestamptz,
 unique(hospital_id,id),
 foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict,
 foreign key(hospital_id,medical_record_id) references public.hospital_medical_records(hospital_id,id) on delete restrict,
 check(storage_path like hospital_id::text||'/'||patient_id::text||'/'||id::text||'/%')
);
create index hospital_medical_documents_patient_idx on public.hospital_medical_documents(hospital_id,patient_id,created_at desc);
create index hospital_medical_documents_record_idx on public.hospital_medical_documents(hospital_id,medical_record_id) where medical_record_id is not null;

create table public.hospital_medical_record_access_logs (
 id bigint generated always as identity primary key, hospital_id uuid not null references public.hospitals(id) on delete restrict,
 patient_id uuid not null, medical_record_id uuid, document_id uuid,
 actor_user_id uuid not null references auth.users(id) on delete restrict,
 access_action text not null check(access_action in('view_record','download_document','upload_document','sign_record','create_amendment')),
 accessed_at timestamptz not null default now(),
 foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict,
 foreign key(hospital_id,medical_record_id) references public.hospital_medical_records(hospital_id,id) on delete restrict,
 foreign key(hospital_id,document_id) references public.hospital_medical_documents(hospital_id,id) on delete restrict,
 check(num_nonnulls(medical_record_id,document_id)<=1)
);
create index hospital_medical_record_access_patient_idx on public.hospital_medical_record_access_logs(hospital_id,patient_id,accessed_at desc);

alter table public.hospital_medical_records enable row level security;
alter table public.hospital_medical_documents enable row level security;
alter table public.hospital_medical_record_access_logs enable row level security;
create policy hospital_medical_records_read on public.hospital_medical_records for select to authenticated using (
 private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer','auditor']::text[])
 and (confidentiality='standard' or private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[]))
);
create policy hospital_medical_records_create on public.hospital_medical_records for insert to authenticated with check (
 status='draft' and created_by=(select auth.uid()) and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[])
);
create policy hospital_medical_records_update_draft on public.hospital_medical_records for update to authenticated using (
 status='draft' and (created_by=(select auth.uid()) or private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']::text[]))
) with check(status in('draft','signed') and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[]));
create policy hospital_medical_documents_read on public.hospital_medical_documents for select to authenticated using (
 private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer','auditor']::text[])
 and (confidentiality='standard' or private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[]))
);
create policy hospital_medical_documents_create on public.hospital_medical_documents for insert to authenticated with check (
 upload_status='pending_upload' and uploaded_by=(select auth.uid()) and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[])
);
create policy hospital_medical_documents_update on public.hospital_medical_documents for update to authenticated using (
 upload_status in('pending_upload','failed','available') and (uploaded_by=(select auth.uid()) or private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','records_officer']::text[]))
) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[]));
create policy hospital_medical_record_access_read on public.hospital_medical_record_access_logs for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','records_officer','auditor']::text[]));

create or replace function private.guard_hospital_medical_record_lock()
returns trigger language plpgsql set search_path=''
as $$
begin
 if tg_op='UPDATE' and old.status in('signed','amended','void') then raise exception 'Finalised medical records are immutable; create an amendment instead'; end if;
 if tg_op='UPDATE' and new.hospital_id<>old.hospital_id then raise exception 'Tenant cannot be changed'; end if;
 return new;
end $$;
revoke all on function private.guard_hospital_medical_record_lock() from public,anon,authenticated;
create trigger hospital_medical_record_lock before update on public.hospital_medical_records for each row execute function private.guard_hospital_medical_record_lock();

create or replace function public.hospital_sign_medical_record(p_hospital_id uuid,p_record_id uuid)
returns uuid language plpgsql security invoker set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_record public.hospital_medical_records%rowtype;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','midwife']::text[]) then raise exception 'Clinical sign-off permission required'; end if;
 select * into v_record from public.hospital_medical_records where hospital_id=p_hospital_id and id=p_record_id for update;
 if not found or v_record.status<>'draft' then raise exception 'Only a draft record can be signed'; end if;
 update public.hospital_medical_records set status='signed',signed_by=v_user,signed_at=now(),locked_at=now(),updated_at=now() where hospital_id=p_hospital_id and id=p_record_id;
 return p_record_id;
end $$;
revoke all on function public.hospital_sign_medical_record(uuid,uuid) from public,anon;
grant execute on function public.hospital_sign_medical_record(uuid,uuid) to authenticated;

create or replace function public.hospital_create_medical_record_amendment(p_hospital_id uuid,p_record_id uuid,p_reason text,p_body text)
returns uuid language plpgsql security invoker set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_record public.hospital_medical_records%rowtype; v_new uuid;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if length(trim(coalesce(p_reason,'')))<5 or length(trim(coalesce(p_body,'')))<1 then raise exception 'A clear amendment reason and replacement text are required'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','midwife','records_officer']::text[]) then raise exception 'Medical record amendment permission required'; end if;
 select * into v_record from public.hospital_medical_records where hospital_id=p_hospital_id and id=p_record_id for share;
 if not found or v_record.status not in('signed','amended') then raise exception 'Only a signed record can be amended'; end if;
 insert into public.hospital_medical_records(hospital_id,patient_id,encounter_id,record_type,title,summary,body,confidentiality,status,created_by,amended_from_id,amendment_reason)
 values(p_hospital_id,v_record.patient_id,v_record.encounter_id,v_record.record_type,v_record.title,'Amendment to record '||v_record.id::text,p_body,v_record.confidentiality,'draft',v_user,v_record.id,p_reason) returning id into v_new;
 insert into public.hospital_medical_record_access_logs(hospital_id,patient_id,medical_record_id,actor_user_id,access_action) values(p_hospital_id,v_record.patient_id,v_new,v_user,'create_amendment');
 return v_new;
end $$;
revoke all on function public.hospital_create_medical_record_amendment(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_create_medical_record_amendment(uuid,uuid,text,text) to authenticated;

create or replace function public.hospital_log_medical_record_access(p_hospital_id uuid,p_patient_id uuid,p_record_id uuid,p_document_id uuid,p_action text)
returns bigint language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_id bigint;
begin
 if v_user is null or not private.has_hospital_access(p_hospital_id) then raise exception 'Hospital access required'; end if;
 if p_action not in('view_record','download_document','upload_document') then raise exception 'Unsupported access event'; end if;
 if p_record_id is not null and not exists(select 1 from public.hospital_medical_records where hospital_id=p_hospital_id and patient_id=p_patient_id and id=p_record_id) then raise exception 'Record not found'; end if;
 if p_document_id is not null and not exists(select 1 from public.hospital_medical_documents where hospital_id=p_hospital_id and patient_id=p_patient_id and id=p_document_id) then raise exception 'Document not found'; end if;
 insert into public.hospital_medical_record_access_logs(hospital_id,patient_id,medical_record_id,document_id,actor_user_id,access_action) values(p_hospital_id,p_patient_id,p_record_id,p_document_id,v_user,p_action) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.hospital_log_medical_record_access(uuid,uuid,uuid,uuid,text) from public,anon;
grant execute on function public.hospital_log_medical_record_access(uuid,uuid,uuid,uuid,text) to authenticated;

create trigger hospital_medical_records_audit after insert or update on public.hospital_medical_records for each row execute function private.capture_hospital_audit();
create trigger hospital_medical_documents_audit after insert or update on public.hospital_medical_documents for each row execute function private.capture_hospital_audit();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('hospital-medical-records','hospital-medical-records',false,15728640,array['application/pdf','image/jpeg','image/png','image/webp','text/plain'])
on conflict(id) do update set public=false,file_size_limit=15728640,allowed_mime_types=excluded.allowed_mime_types;
create policy hospital_medical_storage_read on storage.objects for select to authenticated using (
 bucket_id='hospital-medical-records' and private.has_hospital_access((storage.foldername(name))[1]::uuid,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer','auditor']::text[])
 and exists(select 1 from public.hospital_medical_documents d where d.hospital_id=(storage.foldername(name))[1]::uuid and d.patient_id=(storage.foldername(name))[2]::uuid and d.id=(storage.foldername(name))[3]::uuid and d.storage_path=name and d.upload_status='available'
 and (d.confidentiality='standard' or private.has_hospital_access(d.hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[])))
);
create policy hospital_medical_storage_insert on storage.objects for insert to authenticated with check (
 bucket_id='hospital-medical-records' and private.has_hospital_access((storage.foldername(name))[1]::uuid,array['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer']::text[])
 and exists(select 1 from public.hospital_medical_documents d where d.hospital_id=(storage.foldername(name))[1]::uuid and d.patient_id=(storage.foldername(name))[2]::uuid and d.id=(storage.foldername(name))[3]::uuid and d.storage_path=name and d.upload_status='pending_upload' and d.uploaded_by=(select auth.uid()))
);
grant select,insert,update on public.hospital_medical_records to authenticated;
grant select,insert,update on public.hospital_medical_documents to authenticated;
grant select on public.hospital_medical_record_access_logs to authenticated;
