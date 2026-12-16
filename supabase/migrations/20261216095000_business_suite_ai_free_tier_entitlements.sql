begin;
create table if not exists public.business_suite_ai_entitlements (
 tenant_id uuid primary key references public.grobaltech_tenants(id) on delete cascade,
 plan_code text not null default 'free', plan_name text not null default 'Free',
 monthly_prompt_limit integer not null default 100 check (monthly_prompt_limit >= 0),
 enabled boolean not null default true, upgrade_available boolean not null default true,
 effective_from timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.business_suite_ai_usage (
 tenant_id uuid not null references public.grobaltech_tenants(id) on delete cascade,
 period_start date not null, prompts_used integer not null default 0 check (prompts_used >= 0),
 input_tokens bigint not null default 0 check (input_tokens >= 0),
 output_tokens bigint not null default 0 check (output_tokens >= 0),
 estimated_cost_usd numeric(14,6) not null default 0 check (estimated_cost_usd >= 0),
 last_used_at timestamptz, updated_at timestamptz not null default now(),
 primary key (tenant_id, period_start)
);
insert into public.business_suite_ai_entitlements(tenant_id)
select id from public.grobaltech_tenants where feature_key='business_suite'
on conflict (tenant_id) do nothing;
create or replace function public.business_suite_ai_create_free_entitlement()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.feature_key='business_suite' then
  insert into public.business_suite_ai_entitlements(tenant_id) values(new.id) on conflict do nothing;
 end if;
 return new;
end; $$;
drop trigger if exists business_suite_ai_entitlement_on_tenant on public.grobaltech_tenants;
create trigger business_suite_ai_entitlement_on_tenant after insert on public.grobaltech_tenants
for each row execute function public.business_suite_ai_create_free_entitlement();
alter table public.business_suite_ai_entitlements enable row level security;
alter table public.business_suite_ai_usage enable row level security;
drop policy if exists business_suite_ai_entitlements_read on public.business_suite_ai_entitlements;
create policy business_suite_ai_entitlements_read on public.business_suite_ai_entitlements for select to authenticated
using (exists(select 1 from public.grobaltech_tenants t where t.id=tenant_id and
(t.owner_user_id=(select auth.uid()) or exists(select 1 from public.business_suite_members m where m.tenant_id=t.id and m.user_id=(select auth.uid()) and m.active=true))));
drop policy if exists business_suite_ai_usage_read on public.business_suite_ai_usage;
create policy business_suite_ai_usage_read on public.business_suite_ai_usage for select to authenticated
using (exists(select 1 from public.grobaltech_tenants t where t.id=tenant_id and
(t.owner_user_id=(select auth.uid()) or exists(select 1 from public.business_suite_members m where m.tenant_id=t.id and m.user_id=(select auth.uid()) and m.active=true))));
create or replace function public.business_suite_ai_reserve_prompt(p_tenant_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_limit integer; v_enabled boolean;
 v_period date:=date_trunc('month',now() at time zone 'UTC')::date; v_used integer;
begin
 if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not exists(select 1 from public.grobaltech_tenants t where t.id=p_tenant_id and t.feature_key='business_suite' and t.status='active'
 and (t.owner_user_id=v_uid or exists(select 1 from public.business_suite_members m where m.tenant_id=t.id and m.user_id=v_uid and m.active=true)))
 then raise exception 'Business Suite access denied' using errcode='42501'; end if;
 select monthly_prompt_limit,enabled into v_limit,v_enabled from public.business_suite_ai_entitlements where tenant_id=p_tenant_id for update;
 if not found or v_enabled is not true then raise exception 'AI entitlement is not active' using errcode='42501'; end if;
 insert into public.business_suite_ai_usage(tenant_id,period_start,prompts_used,last_used_at)
 values(p_tenant_id,v_period,1,now())
 on conflict(tenant_id,period_start) do update set prompts_used=public.business_suite_ai_usage.prompts_used+1,last_used_at=now(),updated_at=now()
 where public.business_suite_ai_usage.prompts_used < v_limit returning prompts_used into v_used;
 if v_used is null then
  select prompts_used into v_used from public.business_suite_ai_usage where tenant_id=p_tenant_id and period_start=v_period;
  return jsonb_build_object('allowed',false,'planCode','free','limit',v_limit,'used',coalesce(v_used,0),'remaining',greatest(v_limit-coalesce(v_used,0),0),'periodStart',v_period);
 end if;
 return jsonb_build_object('allowed',true,'planCode',(select plan_code from public.business_suite_ai_entitlements where tenant_id=p_tenant_id),
 'limit',v_limit,'used',v_used,'remaining',greatest(v_limit-v_used,0),'periodStart',v_period);
end; $$;
revoke all on function public.business_suite_ai_reserve_prompt(uuid) from public,anon;
grant execute on function public.business_suite_ai_reserve_prompt(uuid) to authenticated;
revoke all on public.business_suite_ai_entitlements from anon,authenticated;
grant select on public.business_suite_ai_entitlements to authenticated;
revoke all on public.business_suite_ai_usage from anon,authenticated;
grant select on public.business_suite_ai_usage to authenticated;
commit;