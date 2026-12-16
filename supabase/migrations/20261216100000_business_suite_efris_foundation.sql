-- Provider-independent URA EFRIS foundation for Business Suite.
-- Credentials are encrypted server-side and are never readable by tenant clients.
begin;

alter table public.business_suite_items
  add column if not exists tax_category text not null default 'standard_rated',
  add column if not exists efris_product_code text,
  add column if not exists tax_classification_source text not null default 'manual',
  add column if not exists tax_classification_reviewed_at timestamptz;

alter table public.business_suite_items
  drop constraint if exists business_suite_items_tax_category_check;
alter table public.business_suite_items
  add constraint business_suite_items_tax_category_check
  check (tax_category in ('standard_rated','zero_rated','exempt','out_of_scope','unclassified')) not valid;

alter table public.business_suite_purchases
  add column if not exists supplier_tin text,
  add column if not exists efris_fdn text,
  add column if not exists efris_verification_code text,
  add column if not exists efris_invoice_status text not null default 'not_checked',
  add column if not exists efris_verified_at timestamptz,
  add column if not exists input_vat_status text not null default 'pending_review',
  add column if not exists input_vat_claim_period text,
  add column if not exists supporting_document_path text;

alter table public.business_suite_purchases
  drop constraint if exists business_suite_purchases_efris_invoice_status_check;
alter table public.business_suite_purchases
  add constraint business_suite_purchases_efris_invoice_status_check
  check (efris_invoice_status in ('not_checked','verified','not_found','mismatch','rejected','manual_review')) not valid;
alter table public.business_suite_purchases
  drop constraint if exists business_suite_purchases_input_vat_status_check;
alter table public.business_suite_purchases
  add constraint business_suite_purchases_input_vat_status_check
  check (input_vat_status in ('pending_review','eligible','ineligible','claimed','reversed')) not valid;

create table if not exists public.business_suite_efris_connections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  branch_id uuid references public.business_suite_branches(id) on delete set null,
  provider_key text not null default 'ura_direct',
  provider_name text,
  environment text not null default 'sandbox',
  tin text not null,
  device_number text,
  status text not null default 'not_configured',
  provider_base_url text,
  provider_metadata jsonb not null default '{}'::jsonb,
  last_tested_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_suite_efris_connections_provider_check check (provider_key in ('ura_direct','accredited_provider')),
  constraint business_suite_efris_connections_environment_check check (environment in ('sandbox','production')),
  constraint business_suite_efris_connections_status_check check (status in ('not_configured','pending_authorisation','connected','suspended'))
);
create unique index if not exists business_suite_efris_connections_tenant_uq
  on public.business_suite_efris_connections(tenant_id);
create unique index if not exists business_suite_efris_connections_tenant_id_uq
  on public.business_suite_efris_connections(tenant_id,id);

-- Ciphertext only. A server-side integration function owns encryption/decryption keys.
create table if not exists public.business_suite_efris_credentials (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  connection_id uuid not null,
  encrypted_payload text not null,
  key_version text not null,
  rotated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_suite_efris_credentials_connection_fk
    foreign key (tenant_id,connection_id)
    references public.business_suite_efris_connections(tenant_id,id) on delete cascade
);
create unique index if not exists business_suite_efris_credentials_connection_uq
  on public.business_suite_efris_credentials(tenant_id,connection_id);

create table if not exists public.business_suite_efris_documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  connection_id uuid not null,
  branch_id uuid references public.business_suite_branches(id) on delete set null,
  source_table text,
  source_id uuid,
  document_type text not null,
  idempotency_key text not null,
  provider_key text not null,
  status text not null default 'queued',
  fiscal_document_number text,
  verification_code text,
  verification_qr text,
  request_payload jsonb not null default '{}'::jsonb,
  response_payload jsonb,
  attempt_count integer not null default 0,
  last_error text,
  submitted_at timestamptz,
  accepted_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_suite_efris_documents_connection_fk
    foreign key (tenant_id,connection_id)
    references public.business_suite_efris_connections(tenant_id,id) on delete restrict,
  constraint business_suite_efris_documents_type_check
    check (document_type in ('sales_invoice','sales_receipt','credit_note','debit_note','stock_adjustment')),
  constraint business_suite_efris_documents_status_check
    check (status in ('queued','processing','submitted','rejected','failed','cancelled'))
);
create unique index if not exists business_suite_efris_documents_idempotency_uq
  on public.business_suite_efris_documents(tenant_id,idempotency_key);
create unique index if not exists business_suite_efris_documents_tenant_id_uq
  on public.business_suite_efris_documents(tenant_id,id);
create index if not exists business_suite_efris_documents_status_idx
  on public.business_suite_efris_documents(tenant_id,status,created_at desc);

create table if not exists public.business_suite_efris_document_attempts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
  document_id uuid not null,
  attempt_number integer not null,
  provider_key text not null,
  outcome text not null,
  response_code text,
  response_message text,
  sanitized_response jsonb,
  attempted_at timestamptz not null default now(),
  constraint business_suite_efris_attempt_document_fk
    foreign key (tenant_id,document_id)
    references public.business_suite_efris_documents(tenant_id,id) on delete cascade,
  constraint business_suite_efris_attempt_outcome_check
    check (outcome in ('accepted','rejected','transport_error','validation_error'))
);
create index if not exists business_suite_efris_attempts_document_idx
  on public.business_suite_efris_document_attempts(tenant_id,document_id,attempt_number desc);

alter table public.business_suite_efris_connections enable row level security;
alter table public.business_suite_efris_credentials enable row level security;
alter table public.business_suite_efris_documents enable row level security;
alter table public.business_suite_efris_document_attempts enable row level security;

drop policy if exists business_suite_efris_connections_read on public.business_suite_efris_connections;
drop policy if exists business_suite_efris_connections_insert on public.business_suite_efris_connections;
drop policy if exists business_suite_efris_connections_update on public.business_suite_efris_connections;
drop policy if exists business_suite_efris_connections_delete on public.business_suite_efris_connections;
create policy business_suite_efris_connections_read on public.business_suite_efris_connections
  for select to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_efris_connections_insert on public.business_suite_efris_connections
  for insert to authenticated with check (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_efris_connections_update on public.business_suite_efris_connections
  for update to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']))
  with check (private.has_business_suite_access(tenant_id,array['owner','admin']));
create policy business_suite_efris_connections_delete on public.business_suite_efris_connections
  for delete to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));

-- No authenticated or anon policy is deliberately defined for credential ciphertext.
revoke all on public.business_suite_efris_credentials from anon, authenticated;
grant all on public.business_suite_efris_credentials to service_role;

drop policy if exists business_suite_efris_documents_read on public.business_suite_efris_documents;
create policy business_suite_efris_documents_read on public.business_suite_efris_documents
  for select to authenticated using (private.has_business_suite_access(tenant_id));

drop policy if exists business_suite_efris_attempts_read on public.business_suite_efris_document_attempts;
create policy business_suite_efris_attempts_read on public.business_suite_efris_document_attempts
  for select to authenticated using (private.has_business_suite_access(tenant_id));

grant select,insert,update,delete on public.business_suite_efris_connections to authenticated;
grant select on public.business_suite_efris_documents to authenticated;
grant select on public.business_suite_efris_document_attempts to authenticated;

commit;