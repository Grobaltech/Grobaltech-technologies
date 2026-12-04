create table if not exists public.social_oauth_states (
  state_hash text primary key,
  workspace_id uuid not null references public.social_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.social_oauth_states enable row level security;
revoke all on public.social_oauth_states from public, anon, authenticated;
grant all on public.social_oauth_states to service_role;
create index if not exists social_oauth_states_public_expiry_idx on public.social_oauth_states(expires_at);

create table if not exists public.social_connection_secrets (
  connection_id uuid primary key references public.social_connections(id) on delete cascade,
  access_token_ciphertext text not null,
  refresh_token_ciphertext text,
  encryption_key_version text not null default 'v1',
  updated_at timestamptz not null default now()
);
alter table public.social_connection_secrets enable row level security;
revoke all on public.social_connection_secrets from public, anon, authenticated;
grant all on public.social_connection_secrets to service_role;
