-- Grobaltech corporate operations layer.
-- This is separate from school-owned academic/financial records, but shares the central database.
-- All operational records are restricted to trusted platform administrators for this foundation phase.

create type public.platform_staff_role as enum
  ('operations','finance','support','sales','technical');
create type public.platform_lead_status as enum
  ('new','contacted','qualified','converted','closed');
create type public.platform_subscription_status as enum
  ('trialing','active','past_due','suspended','cancelled','expired');
create type public.platform_invoice_status as enum
  ('draft','issued','partially_paid','paid','overdue','void');
create type public.platform_payment_status as enum
  ('pending','succeeded','failed','refunded','cancelled');
create type public.platform_ticket_status as enum
  ('open','in_progress','waiting_on_customer','resolved','closed');
create type public.platform_ticket_priority as enum ('low','normal','high','urgent');

create table public.platform_profile (
  id boolean primary key default true check (id = true),
  legal_name text not null default 'Grobaltech Technologies',
  trading_name text not null default 'Grobaltech Technologies',
  email text,
  phone text,
  website_url text,
  country text not null default 'Uganda',
  address text,
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

create table public.platform_staff (
  user_id uuid primary key references auth.users(id) on delete restrict,
  role public.platform_staff_role not null,
  display_name text not null,
  phone text,
  active boolean not null default true,
  invited_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_services (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  category text not null default 'technology',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_leads (
  id uuid primary key default gen_random_uuid(),
  organisation_name text,
  contact_name text not null,
  email text,
  phone text,
  service_id uuid references public.platform_services(id) on delete set null,
  source text not null default 'website',
  message text,
  status public.platform_lead_status not null default 'new',
  assigned_to uuid references public.platform_staff(user_id) on delete set null,
  next_follow_up_at timestamptz,
  converted_school_id uuid references public.schools(id) on delete set null,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);
create index platform_leads_status_created_idx
  on public.platform_leads (status, created_at desc);
create index platform_leads_assigned_idx
  on public.platform_leads (assigned_to, status);

create table public.platform_subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  billing_interval text not null default 'monthly'
    check (billing_interval in ('monthly','quarterly','annually','one_time')),
  amount numeric(14,2) not null check (amount >= 0),
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  trial_days integer not null default 0 check (trial_days between 0 and 365),
  features jsonb not null default '{}'::jsonb,
  limits jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_subscriptions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  plan_id uuid not null references public.platform_subscription_plans(id) on delete restrict,
  status public.platform_subscription_status not null default 'trialing',
  starts_at timestamptz not null default now(),
  current_period_start timestamptz,
  current_period_end timestamptz,
  trial_ends_at timestamptz,
  cancelled_at timestamptz,
  external_subscription_ref text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  check (current_period_end is null or current_period_start is null
    or current_period_end > current_period_start)
);
create unique index platform_subscriptions_one_live_per_school_idx
  on public.platform_subscriptions (school_id)
  where status in ('trialing','active','past_due');

create table public.platform_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  school_id uuid not null references public.schools(id) on delete restrict,
  subscription_id uuid references public.platform_subscriptions(id) on delete set null,
  issued_at timestamptz not null default now(),
  due_at timestamptz,
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(14,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  amount_paid numeric(14,2) not null default 0 check (amount_paid >= 0),
  status public.platform_invoice_status not null default 'draft',
  line_items jsonb not null default '[]'::jsonb,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (amount_paid <= total_amount)
);
create index platform_invoices_school_date_idx
  on public.platform_invoices (school_id, issued_at desc);
create index platform_invoices_status_due_idx
  on public.platform_invoices (status, due_at);

create table public.platform_payment_transactions (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references public.platform_invoices(id) on delete restrict,
  school_id uuid references public.schools(id) on delete restrict,
  provider text not null,
  provider_transaction_ref text,
  idempotency_key text not null unique,
  amount numeric(14,2) not null check (amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status public.platform_payment_status not null default 'pending',
  paid_at timestamptz,
  raw_provider_payload jsonb not null default '{}'::jsonb,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index platform_payment_provider_ref_idx
  on public.platform_payment_transactions (provider, provider_transaction_ref)
  where provider_transaction_ref is not null;
create index platform_payments_school_date_idx
  on public.platform_payment_transactions (school_id, created_at desc);

create table public.platform_support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number bigint generated always as identity unique,
  school_id uuid references public.schools(id) on delete set null,
  requester_user_id uuid references auth.users(id) on delete set null,
  requester_name text not null,
  requester_email text,
  subject text not null,
  description text not null,
  category text not null default 'general',
  priority public.platform_ticket_priority not null default 'normal',
  status public.platform_ticket_status not null default 'open',
  assigned_to uuid references public.platform_staff(user_id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_email is not null or requester_user_id is not null)
);
create index platform_tickets_queue_idx
  on public.platform_support_tickets (status, priority, created_at);
create index platform_tickets_school_idx
  on public.platform_support_tickets (school_id, created_at desc);

create table public.platform_audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  school_id uuid references public.schools(id) on delete set null,
  old_values jsonb,
  new_values jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);
create index platform_audit_logs_created_idx
  on public.platform_audit_logs (created_at desc);
create index platform_audit_logs_entity_idx
  on public.platform_audit_logs (entity_type, entity_id, created_at desc);

create table public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  description text,
  is_secret boolean not null default false,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

-- Every corporate operations table is protected independently of school membership.
do $$
declare t text;
begin
  foreach t in array array[
    'platform_profile','platform_staff','platform_services','platform_leads',
    'platform_subscription_plans','platform_subscriptions','platform_invoices',
    'platform_payment_transactions','platform_support_tickets',
    'platform_audit_logs','platform_settings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "platform administrators manage" on public.%I for all to authenticated using (private.is_platform_admin()) with check (private.is_platform_admin())',
      t
    );
  end loop;
end $$;

grant usage on type public.platform_staff_role, public.platform_lead_status,
  public.platform_subscription_status, public.platform_invoice_status,
  public.platform_payment_status, public.platform_ticket_status,
  public.platform_ticket_priority to authenticated;

grant select, insert, update, delete on
  public.platform_profile, public.platform_staff, public.platform_services,
  public.platform_leads, public.platform_subscription_plans,
  public.platform_subscriptions, public.platform_invoices,
  public.platform_payment_transactions, public.platform_support_tickets,
  public.platform_audit_logs, public.platform_settings
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Seed the single Grobaltech organisation profile; no credentials or secrets are stored here.
insert into public.platform_profile (id, legal_name, trading_name, country)
values (true, 'Grobaltech Technologies', 'Grobaltech Technologies', 'Uganda')
on conflict (id) do nothing;
