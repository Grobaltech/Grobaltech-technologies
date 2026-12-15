create or replace function public.business_suite_record_notification_usage(p_tenant_id uuid,p_channel text,p_success boolean)
returns void language plpgsql security definer set search_path=public as $$
begin
 if p_channel not in ('sms','email') then raise exception 'Invalid notification channel'; end if;
 insert into public.business_suite_notification_usage(tenant_id,channel,period_month,sent_count,failed_count)
 values(p_tenant_id,p_channel,date_trunc('month',now())::date,case when p_success then 1 else 0 end,case when p_success then 0 else 1 end)
 on conflict(tenant_id,channel,period_month) do update set
 sent_count=business_suite_notification_usage.sent_count+excluded.sent_count,
 failed_count=business_suite_notification_usage.failed_count+excluded.failed_count;
end; $$;
revoke all on function public.business_suite_record_notification_usage(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.business_suite_record_notification_usage(uuid,text,boolean) to service_role;
