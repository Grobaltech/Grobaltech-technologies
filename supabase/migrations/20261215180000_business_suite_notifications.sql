-- Business Suite notification templates, provider settings, logs and usage.
create table if not exists public.business_suite_notification_templates (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 name text not null,
 channel text not null check(channel in ('sms','email','both')),
 trigger_event text,
 is_auto_trigger boolean not null default false,
 sms_content text,
 email_subject text,
 email_body text,
 is_active boolean not null default true,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists bs_notification_templates_trigger_idx on public.business_suite_notification_templates(tenant_id,trigger_event) where is_active and is_auto_trigger;

create table if not exists public.business_suite_sms_settings (
 tenant_id uuid primary key references public.grobaltech_tenants(id) on delete cascade,
 provider text not null default 'none' check(provider in ('none','websms_lk','twilio','generic_http')),
 is_enabled boolean not null default false,
 credentials jsonb not null default '{}'::jsonb,
 daily_limit integer,
 monthly_limit integer,
 updated_at timestamptz not null default now()
);

create table if not exists public.business_suite_notification_logs (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 channel text not null check(channel in ('sms','email')),
 status text not null check(status in ('pending','sent','delivered','failed')),
 recipient_type text,
 recipient_id uuid,
 recipient_name text,
 recipient_contact text not null,
 template_id uuid references public.business_suite_notification_templates(id) on delete set null,
 subject text,
 content text not null,
 entity_type text,
 entity_id uuid,
 entity_reference text,
 provider text,
 provider_message_id text,
 provider_response jsonb,
 error_message text,
 cost numeric(14,4),
 segments integer,
 sent_by uuid references auth.users(id) on delete set null,
 sent_at timestamptz,
 delivered_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists bs_notification_logs_usage_idx on public.business_suite_notification_logs(tenant_id,channel,created_at desc);
create index if not exists bs_notification_logs_dedupe_idx on public.business_suite_notification_logs(tenant_id,template_id,recipient_contact,sent_at desc);

create table if not exists public.business_suite_notification_usage (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 channel text not null check(channel in ('sms','email')),
 period_month date not null,
 sent_count integer not null default 0,
 failed_count integer not null default 0,
 total_cost numeric(14,4) not null default 0,
 unique(tenant_id,channel,period_month)
);

alter table public.business_suite_notification_templates enable row level security;
alter table public.business_suite_sms_settings enable row level security;
alter table public.business_suite_notification_logs enable row level security;
alter table public.business_suite_notification_usage enable row level security;

drop policy if exists "Business Suite notification templates read" on public.business_suite_notification_templates;
create policy "Business Suite notification templates read" on public.business_suite_notification_templates for select to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','supervisor','accountant','cashier']));
drop policy if exists "Business Suite notification templates manage" on public.business_suite_notification_templates;
create policy "Business Suite notification templates manage" on public.business_suite_notification_templates for all to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager'])) with check(private.has_business_suite_access(tenant_id,array['owner','admin','manager']));
drop policy if exists "Business Suite SMS settings read" on public.business_suite_sms_settings;
create policy "Business Suite SMS settings read" on public.business_suite_sms_settings for select to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager']));
drop policy if exists "Business Suite SMS settings manage" on public.business_suite_sms_settings;
create policy "Business Suite SMS settings manage" on public.business_suite_sms_settings for all to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin'])) with check(private.has_business_suite_access(tenant_id,array['owner','admin']));
drop policy if exists "Business Suite notification logs read" on public.business_suite_notification_logs;
create policy "Business Suite notification logs read" on public.business_suite_notification_logs for select to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','supervisor','accountant']));
drop policy if exists "Business Suite notification usage read" on public.business_suite_notification_usage;
create policy "Business Suite notification usage read" on public.business_suite_notification_usage for select to authenticated using(private.has_business_suite_access(tenant_id,array['owner','admin','manager','accountant']));
