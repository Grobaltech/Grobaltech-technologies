-- Kopa multi-tenant lending platform. Additive to the Grobaltech shared Supabase project.
-- Applied to project fqrqhfyfzlemhpjzvizb on 2026-12-05.
-- Namespaced objects avoid collisions with schools, Social Publisher and platform tables.
create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

create table public.lending_applications(
 id uuid primary key default gen_random_uuid(), applicant_user_id uuid not null references auth.users(id) on delete cascade,
 institution_name text not null, institution_type text not null default 'money_lender',
 contact_name text not null, email text not null, phone text not null, country text not null default 'Uganda',
 district text, physical_address text, desired_subdomain text,
 status text not null default 'pending' check(status in('pending','reviewing','approved','rejected','more_info')),
 review_notes text, reviewed_by uuid references auth.users(id) on delete set null, reviewed_at timestamptz,
 institution_id uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(applicant_user_id));
create table public.lending_institutions(
 id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique,
 institution_type text not null default 'money_lender', country text not null default 'Uganda',
 district text, physical_address text, contact_email text, contact_phone text,
 status text not null default 'pending_activation' check(status in('pending_activation','active','suspended','closed')),
 application_id uuid unique references public.lending_applications(id) on delete set null,
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.lending_applications add constraint lending_applications_institution_fk foreign key(institution_id) references public.lending_institutions(id) on delete set null;
create table public.lending_domains(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 domain_type text not null default 'subdomain' check(domain_type in('subdomain','custom')), subdomain_label text unique, hostname text unique,
 is_primary boolean not null default true, status text not null default 'pending_configuration' check(status in('pending_configuration','awaiting_dns','verified','active','suspended')),
 verification_token text, verified_at timestamptz, created_at timestamptz not null default now(),
 check((domain_type='subdomain' and subdomain_label is not null) or (domain_type='custom' and hostname is not null)));
create table public.lending_members(
 institution_id uuid not null references public.lending_institutions(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in('director','branch_manager','loans_officer','cashier','secretary','auditor')), active boolean not null default true,
 created_at timestamptz not null default now(), primary key(institution_id,user_id));
create table public.lending_branches(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 name text not null, branch_code text, district text, address text, phone text, active boolean not null default true, created_at timestamptz not null default now(),
 unique(institution_id,branch_code),unique(institution_id,id));
create table public.lending_staff_profiles(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, branch_id uuid, full_name text not null, phone text, email text,
 active boolean not null default true, created_at timestamptz not null default now(), unique(institution_id,user_id),
 foreign key(institution_id,branch_id) references public.lending_branches(institution_id,id));
create table public.lending_borrowers(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade, branch_id uuid,
 borrower_number text, full_name text not null, phone text not null, email text, national_id text, date_of_birth date,
 sex text check(sex is null or sex in('female','male','other')), occupation text, employer text,
 monthly_income numeric(16,2) check(monthly_income is null or monthly_income>=0), district text, address text,
 next_of_kin jsonb not null default '{}'::jsonb, kyc_status text not null default 'pending' check(kyc_status in('pending','submitted','verified','rejected')),
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(institution_id,borrower_number),unique(institution_id,id),foreign key(institution_id,branch_id) references public.lending_branches(institution_id,id));
create table public.lending_loan_products(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 name text not null, description text, min_amount numeric(16,2) not null check(min_amount>0), max_amount numeric(16,2) not null check(max_amount>=min_amount),
 currency_code text not null default 'UGX' check(currency_code ~ '^[A-Z]{3}$'), term_days integer not null check(term_days>0),
 interest_method text not null default 'flat' check(interest_method in('flat','reducing_balance','fixed_fee')),
 interest_rate numeric(8,4) not null default 0 check(interest_rate>=0), fees jsonb not null default '[]'::jsonb,
 active boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(institution_id,id));
create table public.lending_loans(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 branch_id uuid, borrower_id uuid not null, product_id uuid not null, application_number text,
 principal numeric(16,2) not null check(principal>0), currency_code text not null default 'UGX' check(currency_code ~ '^[A-Z]{3}$'),
 interest_amount numeric(16,2) not null default 0 check(interest_amount>=0), fees_amount numeric(16,2) not null default 0 check(fees_amount>=0),
 total_due numeric(16,2) not null check(total_due>=principal), amount_paid numeric(16,2) not null default 0 check(amount_paid>=0),
 outstanding_balance numeric(16,2) not null check(outstanding_balance>=0), applied_on date not null default current_date, due_date date not null,
 status text not null default 'pending' check(status in('pending','inspecting','inspected','approved','rejected','disbursed','partially_repaid','repaid','overdue','written_off','cancelled')),
 channel text not null default 'manual' check(channel in('online','manual')), purpose text, application_data jsonb not null default '{}'::jsonb,
 decision_note text, created_by uuid references auth.users(id) on delete set null, approved_by uuid references auth.users(id) on delete set null,
 approved_at timestamptz, disbursed_by uuid references auth.users(id) on delete set null, disbursed_at timestamptz,
 disbursement_method text check(disbursement_method is null or disbursement_method in('cash','mobile_money','bank','other')), disbursement_reference text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(institution_id,application_number),unique(institution_id,id),
 foreign key(institution_id,branch_id) references public.lending_branches(institution_id,id),
 foreign key(institution_id,borrower_id) references public.lending_borrowers(institution_id,id),
 foreign key(institution_id,product_id) references public.lending_loan_products(institution_id,id),check(due_date>=applied_on),check(outstanding_balance<=total_due));
create table public.lending_inspections(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 loan_id uuid not null, officer_id uuid references auth.users(id) on delete set null, contacted_at timestamptz, visited_at timestamptz,
 visit_location text, identity_verified boolean not null default false, residence_verified boolean not null default false,
 income_verified boolean not null default false, guarantor_contacted boolean not null default false, estimated_income numeric(16,2),
 findings text, recommendation text check(recommendation is null or recommendation in('approve','reject','review')),
 recommended_amount numeric(16,2), created_at timestamptz not null default now(),
 foreign key(institution_id,loan_id) references public.lending_loans(institution_id,id) on delete cascade);
create table public.lending_repayments(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 loan_id uuid not null, amount numeric(16,2) not null check(amount>0), method text not null check(method in('cash','mobile_money','bank','other')),
 provider text, provider_reference text, receipt_number text, received_by uuid references auth.users(id) on delete set null, branch_id uuid,
 note text, paid_at timestamptz not null default now(), created_at timestamptz not null default now(),
 foreign key(institution_id,loan_id) references public.lending_loans(institution_id,id) on delete cascade,
 foreign key(institution_id,branch_id) references public.lending_branches(institution_id,id),unique(institution_id,provider_reference));
create table public.lending_kyc_submissions(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 borrower_id uuid not null, national_id text, full_name text not null, id_document_path text, selfie_path text,
 status text not null default 'pending' check(status in('pending','approved','rejected')), reviewed_by uuid references auth.users(id) on delete set null,
 reviewed_at timestamptz, review_note text, created_at timestamptz not null default now(),
 foreign key(institution_id,borrower_id) references public.lending_borrowers(institution_id,id) on delete cascade);
create table public.lending_payments(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 loan_id uuid not null, direction text not null check(direction in('collect','disburse')), amount numeric(16,2) not null check(amount>0),
 phone text, provider text, provider_reference text not null, provider_transaction text,
 status text not null default 'pending' check(status in('pending','successful','failed')), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), foreign key(institution_id,loan_id) references public.lending_loans(institution_id,id) on delete cascade,
 unique(institution_id,provider_reference));
create table public.lending_documents(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 loan_id uuid, borrower_id uuid, kind text not null check(kind in('national_id','selfie','guarantor_id','proof_of_residence','proof_of_income','collateral','agreement','other')),
 storage_path text not null, filename text not null, mime_type text not null, uploaded_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), foreign key(institution_id,loan_id) references public.lending_loans(institution_id,id) on delete cascade,
 foreign key(institution_id,borrower_id) references public.lending_borrowers(institution_id,id) on delete cascade);
create table public.lending_notifications(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, title text not null, body text, read_at timestamptz, created_at timestamptz not null default now());
create table public.lending_audit_logs(
 id bigint generated always as identity primary key, institution_id uuid references public.lending_institutions(id) on delete set null,
 actor_user_id uuid references auth.users(id) on delete set null, action text not null, entity_type text not null, entity_id text,
 details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
create table public.lending_subscription_plans(
 id uuid primary key default gen_random_uuid(), code text not null unique, name text not null, description text,
 amount numeric(14,2) not null default 0 check(amount>=0), currency_code text not null default 'UGX',
 duration_days integer not null default 30 check(duration_days between 1 and 3660), limits jsonb not null default '{}'::jsonb,
 features jsonb not null default '{}'::jsonb, active boolean not null default false, created_at timestamptz not null default now());
create table public.lending_subscriptions(
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.lending_institutions(id) on delete restrict,
 plan_id uuid not null references public.lending_subscription_plans(id) on delete restrict,
 status text not null default 'pending_payment' check(status in('pending_payment','trialing','active','past_due','expired','suspended','cancelled')),
 starts_at timestamptz, ends_at timestamptz, payment_reference text, payment_confirmed_at timestamptz,
 confirmed_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now());

create or replace function private.lending_is_member(p_institution_id uuid,p_roles text[] default null)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.lending_members m join public.lending_institutions i on i.id=m.institution_id
 where m.institution_id=p_institution_id and m.user_id=(select auth.uid()) and m.active and i.status='active'
 and (p_roles is null or m.role=any(p_roles))) $$;
create or replace function private.lending_can_access(p_institution_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select private.is_platform_admin() or private.lending_is_member(p_institution_id) $$;
revoke all on function private.lending_is_member(uuid,text[]) from public,anon;
revoke all on function private.lending_can_access(uuid) from public,anon;
grant execute on function private.lending_is_member(uuid,text[]) to authenticated;
grant execute on function private.lending_can_access(uuid) to authenticated;

create or replace function public.approve_lending_application(p_application_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare a public.lending_applications%rowtype; v_id uuid; v_slug text; v_base text; v_n integer:=1;
begin
 if not private.is_platform_admin() then raise exception 'Only Grobaltech platform administrators can approve lending applications' using errcode='42501'; end if;
 select * into a from public.lending_applications where id=p_application_id for update;
 if not found then raise exception 'Application not found'; end if;
 if a.status not in('pending','reviewing','more_info') then raise exception 'Application is not awaiting approval'; end if;
 v_base:=trim(both '-' from regexp_replace(lower(a.institution_name),'[^a-z0-9]+','-','g')); if v_base='' then v_base:='lender'; end if;
 v_slug:=v_base; while exists(select 1 from public.lending_institutions where slug=v_slug) loop v_n:=v_n+1;v_slug:=v_base||'-'||v_n::text;end loop;
 insert into public.lending_institutions(name,slug,institution_type,country,district,physical_address,contact_email,contact_phone,application_id,created_by,status)
 values(a.institution_name,v_slug,a.institution_type,a.country,a.district,a.physical_address,a.email,a.phone,a.id,a.applicant_user_id,'active') returning id into v_id;
 insert into public.lending_members(institution_id,user_id,role,active) values(v_id,a.applicant_user_id,'director',true);
 insert into public.lending_domains(institution_id,domain_type,subdomain_label,status) values(v_id,'subdomain',v_slug,'pending_configuration');
 update public.lending_applications set status='approved',reviewed_by=(select auth.uid()),reviewed_at=now(),institution_id=v_id,updated_at=now() where id=a.id;
 insert into public.lending_audit_logs(institution_id,actor_user_id,action,entity_type,entity_id,details)
 values(v_id,(select auth.uid()),'application_approved','institution',v_id::text,jsonb_build_object('application_id',a.id));
 return v_id;
end $$;
revoke all on function public.approve_lending_application(uuid) from public,anon;
grant execute on function public.approve_lending_application(uuid) to authenticated;

create or replace function public.submit_lending_application_from_signup()
returns trigger language plpgsql security definer set search_path='' as $$
declare d jsonb;
begin
 d:=new.raw_user_meta_data->'lending_application';
 if d is not null and jsonb_typeof(d)='object' then
 insert into public.lending_applications(applicant_user_id,institution_name,institution_type,contact_name,email,phone,country,district,physical_address,desired_subdomain)
 values(new.id,trim(d->>'institution_name'),coalesce(nullif(d->>'institution_type',''),'money_lender'),trim(d->>'contact_name'),lower(trim(new.email)),trim(d->>'phone'),
 coalesce(nullif(trim(d->>'country'),''),'Uganda'),nullif(trim(d->>'district'),''),nullif(trim(d->>'physical_address'),''),nullif(trim(d->>'desired_subdomain'),''))
 on conflict(applicant_user_id) do nothing; end if; return new; end $$;
drop trigger if exists on_auth_user_created_lending_application on auth.users;
create trigger on_auth_user_created_lending_application after insert on auth.users for each row execute function public.submit_lending_application_from_signup();

do $$ declare t text; begin
 foreach t in array array['lending_applications','lending_institutions','lending_domains','lending_members','lending_branches','lending_staff_profiles','lending_borrowers','lending_loan_products','lending_loans','lending_inspections','lending_repayments','lending_kyc_submissions','lending_payments','lending_documents','lending_notifications','lending_audit_logs','lending_subscription_plans','lending_subscriptions']
 loop execute format('alter table public.%I enable row level security',t); end loop; end $$;
create policy lending_application_submit on public.lending_applications for insert to authenticated with check(applicant_user_id=(select auth.uid()) and status='pending' and reviewed_by is null and reviewed_at is null and institution_id is null);
create policy lending_application_read_own on public.lending_applications for select to authenticated using(applicant_user_id=(select auth.uid()) or private.is_platform_admin());
create policy lending_application_admin_manage on public.lending_applications for all to authenticated using(private.is_platform_admin()) with check(private.is_platform_admin());
create policy lending_institution_member_read on public.lending_institutions for select to authenticated using(private.lending_can_access(id));
create policy lending_institution_admin_manage on public.lending_institutions for all to authenticated using(private.is_platform_admin()) with check(private.is_platform_admin());
create policy lending_domains_member_read on public.lending_domains for select to authenticated using(private.lending_can_access(institution_id));
create policy lending_domains_platform_manage on public.lending_domains for all to authenticated using(private.is_platform_admin()) with check(private.is_platform_admin());
create policy lending_members_same_tenant_read on public.lending_members for select to authenticated using(private.is_platform_admin() or private.lending_is_member(institution_id));
create policy lending_members_platform_manage on public.lending_members for all to authenticated using(private.is_platform_admin()) with check(private.is_platform_admin());
create policy lending_branches_tenant_all on public.lending_branches for all to authenticated using(private.lending_can_access(institution_id)) with check(private.lending_can_access(institution_id));
create policy lending_staff_tenant_all on public.lending_staff_profiles for all to authenticated using(private.lending_can_access(institution_id)) with check(private.lending_can_access(institution_id));
create policy lending_borrowers_tenant_all on public.lending_borrowers for all to authenticated using(private.lending_can_access(institution_id)) with check(private.lending_can_access(institution_id));
create policy lending_products_tenant_read on public.lending_loan_products for select to authenticated using(private.lending_can_access(institution_id));
create policy lending_products_manager_write on public.lending_loan_products for all to authenticated using(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager']::text[])) with check(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager']::text[]));
create policy lending_loans_tenant_read on public.lending_loans for select to authenticated using(private.lending_can_access(institution_id));
create policy lending_loans_staff_write on public.lending_loans for insert to authenticated with check(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','loans_officer','secretary']::text[]));
create policy lending_loans_manager_update on public.lending_loans for update to authenticated using(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','loans_officer']::text[])) with check(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','loans_officer']::text[]));
create policy lending_inspections_tenant_all on public.lending_inspections for all to authenticated using(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','loans_officer']::text[])) with check(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','loans_officer']::text[]));
create policy lending_repayments_tenant_read on public.lending_repayments for select to authenticated using(private.lending_can_access(institution_id));
create policy lending_repayments_cashier_write on public.lending_repayments for insert to authenticated with check(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','cashier']::text[]));
create policy lending_kyc_tenant_all on public.lending_kyc_submissions for all to authenticated using(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','loans_officer','secretary']::text[])) with check(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','loans_officer','secretary']::text[]));
create policy lending_payments_tenant_read on public.lending_payments for select to authenticated using(private.lending_can_access(institution_id));
create policy lending_documents_tenant_read on public.lending_documents for select to authenticated using(private.lending_can_access(institution_id));
create policy lending_documents_staff_insert on public.lending_documents for insert to authenticated with check(private.is_platform_admin() or private.lending_is_member(institution_id,array['director','branch_manager','loans_officer','cashier','secretary']::text[]));
create policy lending_notifications_own_read on public.lending_notifications for select to authenticated using(user_id=(select auth.uid()) and private.lending_can_access(institution_id));
create policy lending_notifications_own_update on public.lending_notifications for update to authenticated using(user_id=(select auth.uid()) and private.lending_can_access(institution_id)) with check(user_id=(select auth.uid()) and private.lending_can_access(institution_id));
create policy lending_audit_tenant_read on public.lending_audit_logs for select to authenticated using(private.is_platform_admin() or private.lending_can_access(institution_id));
create policy lending_audit_platform_insert on public.lending_audit_logs for insert to authenticated with check(private.is_platform_admin() or private.lending_can_access(institution_id));
create policy lending_plans_active_read on public.lending_subscription_plans for select to authenticated using(active=true or private.is_platform_admin());
create policy lending_plans_platform_manage on public.lending_subscription_plans for all to authenticated using(private.is_platform_admin()) with check(private.is_platform_admin());
create policy lending_subscriptions_tenant_read on public.lending_subscriptions for select to authenticated using(private.is_platform_admin() or private.lending_can_access(institution_id));
create policy lending_subscriptions_platform_manage on public.lending_subscriptions for all to authenticated using(private.is_platform_admin()) with check(private.is_platform_admin());

grant insert,select on public.lending_applications to authenticated;
grant select on public.lending_institutions,public.lending_domains,public.lending_members,public.lending_loan_products,public.lending_loans,public.lending_repayments,public.lending_notifications,public.lending_subscription_plans,public.lending_subscriptions to authenticated;
grant select,insert,update,delete on public.lending_branches,public.lending_staff_profiles,public.lending_borrowers,public.lending_inspections,public.lending_kyc_submissions,public.lending_documents to authenticated;
grant insert,update on public.lending_loans to authenticated;
grant insert on public.lending_repayments,public.lending_audit_logs to authenticated;
grant update on public.lending_notifications to authenticated;
grant usage,select on sequence public.lending_audit_logs_id_seq to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('lending-kyc','lending-kyc',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf']) on conflict(id) do nothing;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('lending-documents','lending-documents',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']) on conflict(id) do nothing;
insert into public.platform_services(code,name,description,category,active)
values('money-lending','Money Lending Platform','Multi-tenant lending management for approved financial institutions.','financial_services',true)
on conflict(code) do update set name=excluded.name,description=excluded.description,active=true,updated_at=now();
-- No loan interest/fee defaults are seeded; each institution must configure lawful product terms.
