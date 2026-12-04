create table if not exists private.social_oauth_states (
  state_hash text primary key,
  workspace_id uuid not null references public.social_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
revoke all on private.social_oauth_states from public, anon, authenticated;
create index if not exists social_oauth_states_expiry_idx on private.social_oauth_states(expires_at);
