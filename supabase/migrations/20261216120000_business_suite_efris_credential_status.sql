alter table public.business_suite_efris_connections
  add column if not exists credentials_configured_at timestamptz;