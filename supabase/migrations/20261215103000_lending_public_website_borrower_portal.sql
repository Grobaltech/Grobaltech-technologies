-- Public website and borrower self-service access for each lending institution.
create table if not exists public.lending_public_sites (
 id uuid primary key default gen_random_uuid(),
 institution_id uuid not null unique references public.lending_institutions(id) on delete cascade,
 tenant_id uuid not null unique references public.grobaltech_tenants(id) on delete cascade,
 slug text not null unique,
 headline text,
 tagline text,
 about_text text,
 website_status text not null default 'published' check (website_status in ('draft','published','suspended')),
 show_loan_products boolean not null default true,
 borrower_portal_enabled boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists lending_public_sites_slug_idx on public.lending_public_sites(slug);
alter table public.lending_public_sites enable row level security;
drop policy if exists "Lending institution members can read public site settings" on public.lending_public_sites;
create policy "Lending institution members can read public site settings" on public.lending_public_sites
 for select to authenticated using (private.lending_can_access(institution_id));
drop policy if exists "Lending directors manage public site settings" on public.lending_public_sites;
create policy "Lending directors manage public site settings" on public.lending_public_sites
 for all to authenticated using (private.lending_is_member(institution_id,array['director']::text[]))
 with check (private.lending_is_member(institution_id,array['director']::text[]));
grant select,insert,update on public.lending_public_sites to authenticated;
create or replace view public.lending_public_site_directory as
 select s.slug,s.headline,s.tagline,s.about_text,s.show_loan_products,s.borrower_portal_enabled,
        i.id as institution_id,i.name as institution_name,i.country,i.district,i.physical_address,i.contact_email,i.contact_phone,
        b.logo_url,b.primary_color,b.secondary_color,b.accent_color,b.font_family
 from public.lending_public_sites s
 join public.lending_institutions i on i.id=s.institution_id
 left join public.lending_branding b on b.institution_id=i.id
 where s.website_status='published' and i.status='active';
create or replace view public.lending_public_loan_products as
 select p.id,p.institution_id,p.name,p.description,p.min_amount,p.max_amount,p.currency_code,p.term_days,p.interest_method,p.interest_rate,p.repayment_frequency
 from public.lending_loan_products p
 join public.lending_public_sites s on s.institution_id=p.institution_id
 join public.lending_institutions i on i.id=p.institution_id
 where p.active=true and s.website_status='published' and s.show_loan_products=true and i.status='active';
grant select on public.lending_public_site_directory,public.lending_public_loan_products to anon,authenticated;

alter table public.lending_borrowers add column if not exists user_id uuid references auth.users(id) on delete set null;
create unique index if not exists lending_borrowers_user_institution_uidx on public.lending_borrowers(institution_id,user_id) where user_id is not null;
drop policy if exists "Borrowers can view their own borrower profile" on public.lending_borrowers;
create policy "Borrowers can view their own borrower profile" on public.lending_borrowers
 for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists "Borrowers can view their own loans" on public.lending_loans;
create policy "Borrowers can view their own loans" on public.lending_loans
 for select to authenticated using (exists(select 1 from public.lending_borrowers b where b.id=borrower_id and b.institution_id=lending_loans.institution_id and b.user_id=(select auth.uid())));
drop policy if exists "Borrowers can view their own instalments" on public.lending_loan_installments;
create policy "Borrowers can view their own instalments" on public.lending_loan_installments
 for select to authenticated using (exists(select 1 from public.lending_loans l join public.lending_borrowers b on b.id=l.borrower_id and b.institution_id=l.institution_id where l.id=loan_id and l.institution_id=lending_loan_installments.institution_id and b.user_id=(select auth.uid())));
drop policy if exists "Borrowers can view their own repayments" on public.lending_repayments;
create policy "Borrowers can view their own repayments" on public.lending_repayments
 for select to authenticated using (exists(select 1 from public.lending_loans l join public.lending_borrowers b on b.id=l.borrower_id and b.institution_id=l.institution_id where l.id=loan_id and l.institution_id=lending_repayments.institution_id and b.user_id=(select auth.uid())));

create or replace function public.lending_link_borrower_account(p_institution_id uuid)
returns uuid language plpgsql security definer set search_path=public,auth as $$
declare v_user_id uuid:=auth.uid(); v_email text; v_confirmed timestamptz; v_borrower_id uuid; v_count integer;
begin
 if v_user_id is null then raise exception 'Sign in before linking your borrower account'; end if;
 select email,email_confirmed_at into v_email,v_confirmed from auth.users where id=v_user_id;
 if v_email is null or v_confirmed is null then raise exception 'Verify your email address before linking your borrower account'; end if;
 select count(*),(array_agg(id))[1] into v_count,v_borrower_id from public.lending_borrowers
 where institution_id=p_institution_id and lower(email)=lower(v_email) and user_id is null;
 if v_count=0 then
   select id into v_borrower_id from public.lending_borrowers where institution_id=p_institution_id and user_id=v_user_id;
   if v_borrower_id is null then raise exception 'No borrower record matches your verified email. Contact the institution to register or update your borrower record.'; end if;
   return v_borrower_id;
 end if;
 if v_count>1 then raise exception 'More than one borrower record matches this email. Contact the institution to resolve the duplicate records.'; end if;
 update public.lending_borrowers set user_id=v_user_id,updated_at=now() where id=v_borrower_id and institution_id=p_institution_id and user_id is null;
 return v_borrower_id;
end; $$;
revoke all on function public.lending_link_borrower_account(uuid) from public,anon;
grant execute on function public.lending_link_borrower_account(uuid) to authenticated;

-- Preserve the same permanent tenant identity and provision public pages for existing approved lenders.
insert into public.lending_public_sites(institution_id,tenant_id,slug,headline,tagline,website_status)
 select i.id,t.id,t.slug,i.name,'Responsible lending, made accessible.','published'
 from public.lending_institutions i
 join public.lending_applications la on la.id=i.application_id
 join public.grobaltech_applications ga on ga.source_record_id=la.id::text and ga.feature_key='money_lending'
 join public.grobaltech_tenants t on t.application_id=ga.id and t.status='active'
 where i.status='active'
 on conflict(institution_id) do update set tenant_id=excluded.tenant_id,slug=excluded.slug,updated_at=now();
