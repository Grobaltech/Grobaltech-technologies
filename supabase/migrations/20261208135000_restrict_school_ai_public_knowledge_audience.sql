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
    and (
      (match_audience = 'public' and s.audience = 'public')
      or (
        match_audience <> 'public'
        and (
          s.audience = 'all'
          or s.audience = match_audience
          or (s.audience = 'staff' and match_audience in ('teachers', 'leadership', 'staff'))
          or (s.audience = 'teachers' and match_audience = 'leadership')
        )
      )
    )
    and 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit greatest(1, least(match_count, 20));
$$;
revoke all on function public.match_school_ai_knowledge(extensions.vector, uuid, text, integer, double precision) from public, anon, authenticated;
grant execute on function public.match_school_ai_knowledge(extensions.vector, uuid, text, integer, double precision) to service_role;

