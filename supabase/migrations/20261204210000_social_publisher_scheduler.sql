create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create or replace function public.verify_social_scheduler_signature(
  p_timestamp bigint,
  p_body text,
  p_signature text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
  v_expected text;
begin
  if p_timestamp is null or p_signature is null or p_body is null then
    return false;
  end if;
  if abs(extract(epoch from now())::bigint - p_timestamp) > 300 then
    return false;
  end if;
  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name = 'social-publisher-cron-hmac'
  limit 1;
  if v_secret is null then
    return false;
  end if;
  v_expected := encode(
    extensions.hmac(
      convert_to(p_timestamp::text || '.' || p_body, 'UTF8'),
      convert_to(v_secret, 'UTF8'),
      'sha256'
    ),
    'hex'
  );
  return lower(v_expected) = lower(p_signature);
end;
$$;
revoke all on function public.verify_social_scheduler_signature(bigint,text,text) from public, anon, authenticated;
grant execute on function public.verify_social_scheduler_signature(bigint,text,text) to service_role;

create or replace function public.claim_social_due_posts(p_limit integer default 20)
returns setof public.social_posts
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.social_posts
  set status='failed',
      error_message='Scheduled publishing timed out. Review this post and retry.',
      updated_at=now()
  where status='publishing'
    and updated_at < now() - interval '10 minutes';

  return query
  with due as (
    select p.id
    from public.social_posts p
    where p.status='scheduled'
      and p.scheduled_for <= now()
    order by p.scheduled_for asc
    limit greatest(1, least(coalesce(p_limit,20),100))
    for update skip locked
  )
  update public.social_posts p
  set status='publishing', updated_at=now()
  from due
  where p.id=due.id
  returning p.*;
end;
$$;
revoke all on function public.claim_social_due_posts(integer) from public, anon, authenticated;
grant execute on function public.claim_social_due_posts(integer) to service_role;
