create or replace function public.business_suite_ai_settle_usage(
 p_tenant_id uuid, p_period_start date, p_success boolean,
 p_input_tokens bigint default 0, p_output_tokens bigint default 0
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_used integer; v_limit integer;
begin
 if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not exists(select 1 from public.grobaltech_tenants t where t.id=p_tenant_id
  and t.feature_key='business_suite' and t.status='active'
  and (t.owner_user_id=v_uid or exists(select 1 from public.business_suite_members m
   where m.tenant_id=t.id and m.user_id=v_uid and m.active=true)))
 then raise exception 'Business Suite access denied' using errcode='42501'; end if;
 if p_success then
  update public.business_suite_ai_usage set
   input_tokens=input_tokens+greatest(coalesce(p_input_tokens,0),0),
   output_tokens=output_tokens+greatest(coalesce(p_output_tokens,0),0),updated_at=now()
  where tenant_id=p_tenant_id and period_start=p_period_start returning prompts_used into v_used;
 else
  update public.business_suite_ai_usage set prompts_used=greatest(prompts_used-1,0),updated_at=now()
  where tenant_id=p_tenant_id and period_start=p_period_start returning prompts_used into v_used;
 end if;
 select monthly_prompt_limit into v_limit from public.business_suite_ai_entitlements where tenant_id=p_tenant_id;
 return jsonb_build_object('used',coalesce(v_used,0),'limit',coalesce(v_limit,100),
  'remaining',greatest(coalesce(v_limit,100)-coalesce(v_used,0),0),'periodStart',p_period_start);
end; $$;
revoke all on function public.business_suite_ai_settle_usage(uuid,date,boolean,bigint,bigint) from public,anon;
grant execute on function public.business_suite_ai_settle_usage(uuid,date,boolean,bigint,bigint) to authenticated;