alter table public.hospital_memberships drop constraint hospital_memberships_role_check;
alter table public.hospital_memberships add constraint hospital_memberships_role_check check (role = any(array['hospital_owner','hospital_admin','doctor','nurse','midwife','receptionist','lab_technician','radiologist','pharmacist','accountant','records_officer','auditor']::text[]));
create table public.hospital_maternity_episodes (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 mother_patient_id uuid not null, pregnancy_number text not null, lmp_date date, edd_date date,
 gravida smallint check (gravida between 1 and 30), para smallint check (para between 0 and 30),
 blood_group text, rhesus_factor text check (rhesus_factor in ('positive','negative','unknown')),
 hiv_status text check (hiv_status in ('positive','negative','unknown','not_tested','declined')),
 risk_level text not null default 'low' check (risk_level in ('low','moderate','high')),
 risk_factors text[] not null default '{}', status text not null default 'antenatal' check (status in ('antenatal','in_labour','delivered','postnatal','closed')),
 booking_date date not null default current_date, notes text, created_by uuid not null default auth.uid(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,pregnancy_number),
 foreign key(hospital_id,mother_patient_id) references public.hospital_patients(hospital_id,id) on delete restrict
);
create unique index hospital_maternity_one_open_pregnancy on public.hospital_maternity_episodes(hospital_id,mother_patient_id) where status <> 'closed';
create index hospital_maternity_episode_status_idx on public.hospital_maternity_episodes(hospital_id,status,edd_date);
create table public.hospital_antenatal_visits (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 episode_id uuid not null, visit_date timestamptz not null default now(),
 gestational_age_weeks smallint check (gestational_age_weeks between 0 and 45), weight_kg numeric(6,2) check (weight_kg between 0 and 300),
 blood_pressure_systolic smallint check (blood_pressure_systolic between 40 and 300), blood_pressure_diastolic smallint check (blood_pressure_diastolic between 20 and 200),
 fundal_height_cm numeric(5,1) check (fundal_height_cm between 0 and 60), fetal_heart_rate smallint check (fetal_heart_rate between 40 and 240),
 fetal_movement text check (fetal_movement in ('normal','reduced','absent','not_assessed')), urine_protein text, urine_glucose text,
 haemoglobin numeric(5,2) check (haemoglobin between 0 and 30), assessment text, plan text, next_visit_date date,
 recorded_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
 foreign key(hospital_id,episode_id) references public.hospital_maternity_episodes(hospital_id,id) on delete restrict
);
create index hospital_antenatal_visits_episode_idx on public.hospital_antenatal_visits(hospital_id,episode_id,visit_date desc);
create table public.hospital_labour_observations (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 episode_id uuid not null, observed_at timestamptz not null default now(),
 cervical_dilation_cm numeric(4,1) check (cervical_dilation_cm between 0 and 10), fetal_heart_rate smallint check (fetal_heart_rate between 40 and 240),
 contractions_per_10_min smallint check (contractions_per_10_min between 0 and 10), contraction_duration_seconds smallint check (contraction_duration_seconds between 0 and 300),
 maternal_pulse smallint check (maternal_pulse between 20 and 250), systolic_bp smallint check (systolic_bp between 40 and 300),
 diastolic_bp smallint check (diastolic_bp between 20 and 200), temperature_c numeric(4,1) check (temperature_c between 25 and 45),
 liquor text, moulding text, urine_output_ml numeric(7,1) check (urine_output_ml >= 0), oxytocin_miu_min numeric(7,2) check (oxytocin_miu_min >= 0),
 notes text, recorded_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
 foreign key(hospital_id,episode_id) references public.hospital_maternity_episodes(hospital_id,id) on delete restrict
);
create index hospital_labour_observations_episode_idx on public.hospital_labour_observations(hospital_id,episode_id,observed_at desc);
create table public.hospital_deliveries (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 episode_id uuid not null, delivery_datetime timestamptz not null default now(),
 delivery_mode text not null check (delivery_mode in ('spontaneous_vaginal','assisted_vaginal','caesarean','breech','other')),
 birth_outcome text not null check (birth_outcome in ('live_birth','stillbirth','miscarriage','other')),
 plurality smallint not null default 1 check (plurality between 1 and 8), gestational_age_weeks smallint check (gestational_age_weeks between 12 and 45),
 place_of_delivery text, attendant_name text, complications text, maternal_condition text,
 estimated_blood_loss_ml numeric(8,1) check (estimated_blood_loss_ml >= 0), placenta_complete boolean, notes text,
 recorded_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
 unique(hospital_id,episode_id), unique(hospital_id,id),
 foreign key(hospital_id,episode_id) references public.hospital_maternity_episodes(hospital_id,id) on delete restrict
);
create table public.hospital_newborn_records (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 episode_id uuid not null, delivery_id uuid not null, newborn_patient_id uuid,
 birth_order smallint not null default 1 check (birth_order between 1 and 8), sex text check (sex in ('male','female','other','unknown')),
 birth_weight_grams integer check (birth_weight_grams between 100 and 8000),
 apgar_1_min smallint check (apgar_1_min between 0 and 10), apgar_5_min smallint check (apgar_5_min between 0 and 10),
 apgar_10_min smallint check (apgar_10_min between 0 and 10), resuscitation text,
 feeding_method text check (feeding_method in ('breastfeeding','expressed_breast_milk','formula','mixed','not_started')),
 vitamin_k boolean, eye_prophylaxis boolean, immunisations text[] not null default '{}',
 condition_at_birth text, disposition text check (disposition in ('with_mother','nursery','nicu','transferred','deceased')),
 notes text, recorded_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,delivery_id,birth_order),
 foreign key(hospital_id,episode_id) references public.hospital_maternity_episodes(hospital_id,id) on delete restrict,
 foreign key(hospital_id,delivery_id) references public.hospital_deliveries(hospital_id,id) on delete restrict,
 foreign key(hospital_id,newborn_patient_id) references public.hospital_patients(hospital_id,id) on delete restrict
);
create table public.hospital_postnatal_checks (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 episode_id uuid not null, newborn_id uuid, checked_at timestamptz not null default now(),
 check_type text not null check (check_type in ('maternal','newborn','combined')),
 maternal_temperature_c numeric(4,1) check (maternal_temperature_c between 25 and 45), maternal_pulse smallint check (maternal_pulse between 20 and 250),
 systolic_bp smallint check (systolic_bp between 40 and 300), diastolic_bp smallint check (diastolic_bp between 20 and 200),
 uterine_tone text, lochia text, perineum_or_wound text, breastfeeding_assessment text,
 newborn_temperature_c numeric(4,1) check (newborn_temperature_c between 25 and 45), newborn_resp_rate smallint check (newborn_resp_rate between 0 and 150),
 jaundice_assessment text, danger_signs text[] not null default '{}', plan text,
 recorded_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
 foreign key(hospital_id,episode_id) references public.hospital_maternity_episodes(hospital_id,id) on delete restrict,
 foreign key(hospital_id,newborn_id) references public.hospital_newborn_records(hospital_id,id) on delete restrict
);
create index hospital_postnatal_checks_episode_idx on public.hospital_postnatal_checks(hospital_id,episode_id,checked_at desc);
do $$
declare t text; actor_col text;
begin
 foreach t in array array['hospital_maternity_episodes','hospital_antenatal_visits','hospital_labour_observations','hospital_deliveries','hospital_newborn_records','hospital_postnatal_checks'] loop
  actor_col := case when t='hospital_maternity_episodes' then 'created_by' else 'recorded_by' end;
  execute format('alter table public.%I enable row level security',t);
  execute format('create policy %I on public.%I for select to authenticated using (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''doctor'',''nurse'',''midwife'',''records_officer'',''auditor'']::text[]))',t||'_read',t);
  execute format('create policy %I on public.%I for insert to authenticated with check (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''doctor'',''nurse'',''midwife'']::text[]) and %I=(select auth.uid()))',t||'_create',t,actor_col);
  if t='hospital_maternity_episodes' then
   execute format('create policy %I on public.%I for update to authenticated using (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''doctor'',''nurse'',''midwife'']::text[])) with check (private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''doctor'',''nurse'',''midwife'']::text[]))',t||'_update',t);
   execute format('grant select,insert,update on public.%I to authenticated',t);
  else execute format('grant select,insert on public.%I to authenticated',t); end if;
  execute format('revoke all on public.%I from anon',t);
  execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.capture_hospital_audit()',t||'_audit',t);
 end loop;
end $$;