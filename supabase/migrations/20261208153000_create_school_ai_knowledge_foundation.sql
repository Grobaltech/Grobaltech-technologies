create schema if not exists extensions;
create extension if not exists vector with schema extensions;

create table if not exists public.school_ai_knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  scope_type text not null check (scope_type in ('national', 'school')),
  school_id uuid null references public.schools(id) on delete cascade,
  title text not null,
  description text,
  source_type text not null default 'document' check (source_type in ('curriculum', 'policy', 'syllabus', 'assessment', 'handbook', 'website', 'faq', 'teacher_resource', 'document')),
  audience text not null default 'all' check (audience in ('all', 'staff', 'teachers', 'learners', 'guardians', 'leadership', 'public')),
  language_code text not null default 'en',
  source_uri text,
  storage_path text,
  content_hash text,
  status text not null default 'draft' check (status in ('draft', 'processing', 'published', 'archived', 'failed')),
  created_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_ai_knowledge_scope_check check (
    (scope_type = 'national' and school_id is null) or
    (scope_type = 'school' and school_id is not null)
  )
);
create unique index if not exists school_ai_knowledge_sources_scope_hash_uidx
  on public.school_ai_knowledge_sources (coalesce(school_id, '00000000-0000-0000-0000-000000000000'::uuid), content_hash)
  where content_hash is not null;
create index if not exists school_ai_knowledge_sources_scope_status_idx
  on public.school_ai_knowledge_sources (scope_type, school_id, status, audience);

create table if not exists public.school_ai_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.school_ai_knowledge_sources(id) on delete cascade,
  school_id uuid null references public.schools(id) on delete cascade,
  scope_type text not null check (scope_type in ('national', 'school')),
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  token_count integer,
  embedding extensions.vector(1536),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint school_ai_knowledge_chunks_scope_check check (
    (scope_type = 'national' and school_id is null) or
    (scope_type = 'school' and school_id is not null)
  ),
  unique (source_id, chunk_index)
);
create index if not exists school_ai_knowledge_chunks_school_idx
  on public.school_ai_knowledge_chunks (school_id, scope_type);
create index if not exists school_ai_knowledge_chunks_source_idx
  on public.school_ai_knowledge_chunks (source_id);

create table if not exists public.school_ai_feedback (
  id uuid primary key default gen_random_uuid(),
  school_id uuid null references public.schools(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  capability text not null,
  rating smallint not null check (rating between 1 and 5),
  feedback_text text,
  suggested_correction text,
  review_status text not null default 'pending' check (review_status in ('pending', 'reviewed', 'approved', 'rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists school_ai_feedback_review_idx
  on public.school_ai_feedback (review_status, created_at desc);
create index if not exists school_ai_feedback_school_idx
  on public.school_ai_feedback (school_id, created_at desc);

create table if not exists public.school_ai_curated_examples (
  id uuid primary key default gen_random_uuid(),
  scope_type text not null check (scope_type in ('national', 'school')),
  school_id uuid null references public.schools(id) on delete cascade,
  capability text not null,
  prompt text not null,
  ideal_response text not null,
  source_feedback_id uuid references public.school_ai_feedback(id) on delete set null,
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint school_ai_curated_examples_scope_check check (
    (scope_type = 'national' and school_id is null) or
    (scope_type = 'school' and school_id is not null)
  )
);
create index if not exists school_ai_curated_examples_scope_idx
  on public.school_ai_curated_examples (scope_type, school_id, capability, approval_status);

alter table public.school_ai_knowledge_sources enable row level security;
alter table public.school_ai_knowledge_chunks enable row level security;
alter table public.school_ai_feedback enable row level security;
alter table public.school_ai_curated_examples enable row level security;
revoke all on public.school_ai_knowledge_sources from anon, authenticated;
revoke all on public.school_ai_knowledge_chunks from anon, authenticated;
revoke all on public.school_ai_feedback from anon, authenticated;
revoke all on public.school_ai_curated_examples from anon, authenticated;
grant all on public.school_ai_knowledge_sources to service_role;
grant all on public.school_ai_knowledge_chunks to service_role;
grant all on public.school_ai_feedback to service_role;
grant all on public.school_ai_curated_examples to service_role;

create or replace function public.match_school_ai_knowledge(
  query_embedding extensions.vector(1536),
  match_school_id uuid,
  match_audience text default 'all',
  match_count integer default 8,
  min_similarity double precision default 0.25
)
returns table (chunk_id uuid, source_id uuid, title text, content text, scope_type text, similarity double precision)
language sql stable set search_path = public, extensions
as $$
  select c.id, c.source_id, s.title, c.content, c.scope_type,
    (1 - (c.embedding <=> query_embedding))::double precision as similarity
  from public.school_ai_knowledge_chunks c
  join public.school_ai_knowledge_sources s on s.id = c.source_id
  where s.status = 'published' and c.embedding is not null
    and ((c.scope_type = 'national' and c.school_id is null)
      or (c.scope_type = 'school' and c.school_id = match_school_id))
    and (s.audience = 'all' or s.audience = match_audience or match_audience = 'all')
    and 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit greatest(1, least(match_count, 20));
$$;
revoke all on function public.match_school_ai_knowledge(extensions.vector, uuid, text, integer, double precision) from public, anon, authenticated;
grant execute on function public.match_school_ai_knowledge(extensions.vector, uuid, text, integer, double precision) to service_role;
