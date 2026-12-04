-- Social Media Publisher: shared Grobaltech Supabase project, isolated tenant data.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.social_applications (
  id uuid primary key default gen_random_uuid(),
  organisation_name text not null,
  contact_name text not null,
  email text not null,
  phone text not null,
  website_url text,
  country text not null default 'Uganda',
  channels text[] not null default array['facebook']::text[],
  monthly_volume text,
  message text,
  status text not null default 'pending' check (status in ('pending','reviewing','approved','rejected','more_info')),
  review_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.social_workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  application_id uuid unique references public.social_applications(id) on delete set null,
  status text not null default 'pending_activation' check (status in ('pending_activation','active','suspended','closed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.social_workspace_members (
  workspace_id uuid not null references public.social_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','editor','publisher','viewer')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (workspace_id,user_id)
);

create table if not exists public.social_subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  amount numeric(14,2) not null default 0 check (amount >= 0),
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  duration_days integer not null default 30 check (duration_days between 1 and 3660),
  limits jsonb not null default '{}'::jsonb,
  features jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.social_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.social_workspaces(id) on delete restrict,
  plan_id uuid not null references public.social_subscription_plans(id) on delete restrict,
  status text not null default 'pending_payment' check (status in ('pending_payment','trialing','active','past_due','expired','suspended','cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  payment_reference text,
  payment_confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index if not exists social_subscriptions_workspace_status_idx on public.social_subscriptions(workspace_id,status,ends_at desc);

create table if not exists public.social_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.social_workspaces(id) on delete cascade,
  provider text not null check (provider in ('facebook','instagram','threads','linkedin','x')),
  provider_account_id text,
  account_name text,
  status text not null default 'not_connected' check (status in ('not_connected','connected','expired','revoked','disconnected','needs_reauth')),
  token_expires_at timestamptz,
  connected_by uuid references auth.users(id) on delete set null,
  connected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id,provider,provider_account_id)
);

-- Credentials are deliberately kept outside the exposed public schema.
create table if not exists private.social_connection_secrets (
  connection_id uuid primary key references public.social_connections(id) on delete cascade,
  access_token_ciphertext text not null,
  refresh_token_ciphertext text,
  encryption_key_version text not null default 'v1',
  updated_at timestamptz not null default now()
);
revoke all on private.social_connection_secrets from public, anon, authenticated;

create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.social_workspaces(id) on delete cascade,
  connection_id uuid references public.social_connections(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  title text,
  message text not null,
  media_path text,
  media_url text,
  status text not null default 'draft' check (status in ('draft','scheduled','publishing','published','failed','cancelled')),
  scheduled_for timestamptz,
  published_at timestamptz,
  provider_post_id text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists social_posts_workspace_created_idx on public.social_posts(workspace_id,created_at desc);
create index if not exists social_posts_schedule_idx on public.social_posts(status,scheduled_for) where status='scheduled';

create table if not exists public.social_publish_history (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.social_workspaces(id) on delete cascade,
  post_id uuid references public.social_posts(id) on delete set null,
  provider text not null,
  action text not null,
  status text not null,
  provider_post_id text,
  response_summary jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists social_publish_history_workspace_idx on public.social_publish_history(workspace_id,created_at desc);

create table if not exists public.social_audit_logs (
  id bigint generated always as identity primary key,
  workspace_id uuid references public.social_workspaces(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists social_audit_workspace_idx on public.social_audit_logs(workspace_id,created_at desc);

create or replace function private.social_workspace_role(p_workspace_id uuid)
returns text
language sql stable security definer
set search_path = ''
as $$
  select swm.role
  from public.social_workspace_members swm
  join public.social_workspaces sw on sw.id=swm.workspace_id
  where swm.workspace_id=p_workspace_id
    and swm.user_id=(select auth.uid())
    and swm.active=true
    and sw.status='active'
  limit 1
$$;

create or replace function private.social_has_active_subscription(p_workspace_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.social_subscriptions s
    where s.workspace_id=p_workspace_id
      and s.status in ('trialing','active')
      and (s.ends_at is null or s.ends_at > now())
  )
$$;

revoke all on function private.social_workspace_role(uuid) from public, anon;
revoke all on function private.social_has_active_subscription(uuid) from public, anon;
grant execute on function private.social_workspace_role(uuid) to authenticated;
grant execute on function private.social_has_active_subscription(uuid) to authenticated;

alter table public.social_applications enable row level security;
alter table public.social_workspaces enable row level security;
alter table public.social_workspace_members enable row level security;
alter table public.social_subscription_plans enable row level security;
alter table public.social_subscriptions enable row level security;
alter table public.social_connections enable row level security;
alter table public.social_posts enable row level security;
alter table public.social_publish_history enable row level security;
alter table public.social_audit_logs enable row level security;

drop policy if exists "social public application intake" on public.social_applications;
create policy "social public application intake" on public.social_applications
  for insert to anon, authenticated with check (
    status='pending' and reviewed_by is null and reviewed_at is null
  );
drop policy if exists "social platform admins manage applications" on public.social_applications;
create policy "social platform admins manage applications" on public.social_applications
  for all to authenticated using (private.is_platform_admin())
  with check (private.is_platform_admin());

drop policy if exists "social workspace members read workspace" on public.social_workspaces;
create policy "social workspace members read workspace" on public.social_workspaces
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.social_workspace_members m
      where m.workspace_id=id and m.user_id=(select auth.uid()) and m.active=true
    )
  );
drop policy if exists "social platform admins manage workspaces" on public.social_workspaces;
create policy "social platform admins manage workspaces" on public.social_workspaces
  for all to authenticated using (private.is_platform_admin())
  with check (private.is_platform_admin());

drop policy if exists "social members read own workspace members" on public.social_workspace_members;
create policy "social members read own workspace members" on public.social_workspace_members
  for select to authenticated using (
    private.is_platform_admin() or workspace_id in (
      select m.workspace_id from public.social_workspace_members m
      where m.user_id=(select auth.uid()) and m.active=true
    )
  );
drop policy if exists "social platform admins manage members" on public.social_workspace_members;
create policy "social platform admins manage members" on public.social_workspace_members
  for all to authenticated using (private.is_platform_admin())
  with check (private.is_platform_admin());

drop policy if exists "social plans visible when active" on public.social_subscription_plans;
create policy "social plans visible when active" on public.social_subscription_plans
  for select to anon, authenticated using (active=true or private.is_platform_admin());
drop policy if exists "social platform admins manage plans" on public.social_subscription_plans;
create policy "social platform admins manage plans" on public.social_subscription_plans
  for all to authenticated using (private.is_platform_admin())
  with check (private.is_platform_admin());

drop policy if exists "social subscriptions workspace read" on public.social_subscriptions;
create policy "social subscriptions workspace read" on public.social_subscriptions
  for select to authenticated using (
    private.is_platform_admin() or workspace_id in (
      select m.workspace_id from public.social_workspace_members m
      where m.user_id=(select auth.uid()) and m.active=true
    )
  );
drop policy if exists "social platform admins manage subscriptions" on public.social_subscriptions;
create policy "social platform admins manage subscriptions" on public.social_subscriptions
  for all to authenticated using (private.is_platform_admin())
  with check (private.is_platform_admin());

drop policy if exists "social connections workspace read" on public.social_connections;
create policy "social connections workspace read" on public.social_connections
  for select to authenticated using (
    private.is_platform_admin() or workspace_id in (
      select m.workspace_id from public.social_workspace_members m
      where m.user_id=(select auth.uid()) and m.active=true
    )
  );
drop policy if exists "social platform admins manage connections" on public.social_connections;
create policy "social platform admins manage connections" on public.social_connections
  for all to authenticated using (private.is_platform_admin())
  with check (private.is_platform_admin());

drop policy if exists "social posts workspace read" on public.social_posts;
create policy "social posts workspace read" on public.social_posts
  for select to authenticated using (
    private.is_platform_admin() or workspace_id in (
      select m.workspace_id from public.social_workspace_members m
      where m.user_id=(select auth.uid()) and m.active=true
    )
  );
drop policy if exists "social members create posts" on public.social_posts;
create policy "social members create posts" on public.social_posts
  for insert to authenticated with check (
    created_by=(select auth.uid())
    and private.social_workspace_role(workspace_id) in ('owner','admin','editor','publisher')
    and private.social_has_active_subscription(workspace_id)
  );
drop policy if exists "social editors update drafts" on public.social_posts;
create policy "social editors update drafts" on public.social_posts
  for update to authenticated using (
    private.social_workspace_role(workspace_id) in ('owner','admin','editor')
    and status in ('draft','failed','scheduled')
    and private.social_has_active_subscription(workspace_id)
  ) with check (
    private.social_workspace_role(workspace_id) in ('owner','admin','editor')
    and private.social_has_active_subscription(workspace_id)
  );
drop policy if exists "social editors delete drafts" on public.social_posts;
create policy "social editors delete drafts" on public.social_posts
  for delete to authenticated using (
    private.social_workspace_role(workspace_id) in ('owner','admin','editor')
    and status in ('draft','failed','scheduled')
  );

drop policy if exists "social history workspace read" on public.social_publish_history;
create policy "social history workspace read" on public.social_publish_history
  for select to authenticated using (
    private.is_platform_admin() or workspace_id in (
      select m.workspace_id from public.social_workspace_members m
      where m.user_id=(select auth.uid()) and m.active=true
    )
  );
drop policy if exists "social audit workspace read" on public.social_audit_logs;
create policy "social audit workspace read" on public.social_audit_logs
  for select to authenticated using (
    private.is_platform_admin() or workspace_id in (
      select m.workspace_id from public.social_workspace_members m
      where m.user_id=(select auth.uid()) and m.active=true
    )
  );

grant insert on public.social_applications to anon, authenticated;
grant select, insert, update, delete on public.social_workspaces,
  public.social_workspace_members, public.social_subscription_plans,
  public.social_subscriptions, public.social_connections, public.social_posts,
  public.social_publish_history, public.social_audit_logs to authenticated;
grant usage, select on sequence public.social_audit_logs_id_seq to authenticated;

-- Starter plans are inactive until Grobaltech configures pricing and duration.
insert into public.social_subscription_plans(code,name,description,amount,currency_code,duration_days,active,limits,features)
values
 ('starter','Starter','For individuals and small teams',0,'UGX',30,false,'{"channels":1,"team_members":1}'::jsonb,'{"drafts":true,"publishing":true,"scheduling":true}'::jsonb),
 ('growth','Growth','For growing organisations',0,'UGX',30,false,'{"channels":3,"team_members":5}'::jsonb,'{"drafts":true,"publishing":true,"scheduling":true,"team":true}'::jsonb),
 ('business','Business','For larger publishing teams',0,'UGX',30,false,'{"channels":10,"team_members":20}'::jsonb,'{"drafts":true,"publishing":true,"scheduling":true,"team":true,"reports":true}'::jsonb)
on conflict (code) do nothing;
