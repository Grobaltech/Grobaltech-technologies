alter table public.lending_borrowers
  add column if not exists location_details jsonb not null default '{}'::jsonb;

alter table public.lending_branches
  add column if not exists location_details jsonb not null default '{}'::jsonb;

alter table public.lending_staff_profiles
  add column if not exists location_details jsonb not null default '{}'::jsonb;

alter table public.lending_job_applications
  add column if not exists location_details jsonb not null default '{}'::jsonb;

alter table public.lending_loan_guarantors
  add column if not exists location_details jsonb not null default '{}'::jsonb;

comment on column public.lending_borrowers.location_details is 'Structured country and administrative location from the shared Uganda location dataset; legacy district/address columns remain for compatibility.';
comment on column public.lending_branches.location_details is 'Structured branch location details from the shared location dataset.';
comment on column public.lending_staff_profiles.location_details is 'Structured employee residential location details.';
comment on column public.lending_job_applications.location_details is 'Structured applicant residential location details.';
comment on column public.lending_loan_guarantors.location_details is 'Structured guarantor residential location details.';
