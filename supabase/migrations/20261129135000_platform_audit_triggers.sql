-- Keep platform record timestamps current and capture non-sensitive administrative changes.
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.touch_updated_at() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'platform_profile','platform_staff','platform_services','platform_leads',
    'platform_subscription_plans','platform_subscriptions','platform_invoices',
    'platform_payment_transactions','platform_support_tickets','platform_settings'
  ] loop
    execute format('drop trigger if exists touch_updated_at on public.%I', t);
    execute format(
      'create trigger touch_updated_at before update on public.%I for each row execute function private.touch_updated_at()',
      t
    );
  end loop;
end $$;

create or replace function private.write_platform_audit_log()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_row jsonb;
  new_row jsonb;
  entity_key text;
  old_safe jsonb;
  new_safe jsonb;
begin
  if tg_op <> 'INSERT' then old_row := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then new_row := to_jsonb(new); end if;

  entity_key := coalesce(
    new_row ->> 'id', new_row ->> 'user_id', new_row ->> 'key',
    new_row ->> 'invoice_number', old_row ->> 'id',
    old_row ->> 'user_id', old_row ->> 'key', old_row ->> 'invoice_number'
  );

  case tg_table_name
    when 'platform_profile' then
      old_safe := jsonb_strip_nulls(jsonb_build_object('legal_name',old_row->'legal_name','trading_name',old_row->'trading_name','country',old_row->'country','currency_code',old_row->'currency_code'));
      new_safe := jsonb_strip_nulls(jsonb_build_object('legal_name',new_row->'legal_name','trading_name',new_row->'trading_name','country',new_row->'country','currency_code',new_row->'currency_code'));
    when 'platform_staff' then
      old_safe := jsonb_strip_nulls(jsonb_build_object('role',old_row->'role','active',old_row->'active'));
      new_safe := jsonb_strip_nulls(jsonb_build_object('role',new_row->'role','active',new_row->'active'));
    when 'platform_leads' then
      old_safe := jsonb_strip_nulls(jsonb_build_object('status',old_row->'status','assigned_to',old_row->'assigned_to','service_id',old_row->'service_id'));
      new_safe := jsonb_strip_nulls(jsonb_build_object('status',new_row->'status','assigned_to',new_row->'assigned_to','service_id',new_row->'service_id'));
    when 'platform_support_tickets' then
      old_safe := jsonb_strip_nulls(jsonb_build_object('status',old_row->'status','priority',old_row->'priority','assigned_to',old_row->'assigned_to'));
      new_safe := jsonb_strip_nulls(jsonb_build_object('status',new_row->'status','priority',new_row->'priority','assigned_to',new_row->'assigned_to'));
    when 'platform_settings' then
      old_safe := jsonb_strip_nulls(jsonb_build_object('key',old_row->'key','is_secret',old_row->'is_secret'));
      new_safe := jsonb_strip_nulls(jsonb_build_object('key',new_row->'key','is_secret',new_row->'is_secret'));
    when 'platform_payment_transactions' then
      old_safe := jsonb_strip_nulls(jsonb_build_object('status',old_row->'status','provider',old_row->'provider','amount',old_row->'amount','currency_code',old_row->'currency_code'));
      new_safe := jsonb_strip_nulls(jsonb_build_object('status',new_row->'status','provider',new_row->'provider','amount',new_row->'amount','currency_code',new_row->'currency_code'));
    else
      old_safe := jsonb_strip_nulls(jsonb_build_object('status',old_row->'status','active',old_row->'active','amount',old_row->'amount','currency_code',old_row->'currency_code','plan_id',old_row->'plan_id'));
      new_safe := jsonb_strip_nulls(jsonb_build_object('status',new_row->'status','active',new_row->'active','amount',new_row->'amount','currency_code',new_row->'currency_code','plan_id',new_row->'plan_id'));
  end case;

  insert into public.platform_audit_logs
    (actor_user_id, action, entity_type, entity_id, old_values, new_values)
  values
    ((select auth.uid()), lower(tg_op), tg_table_name, entity_key,
     case when tg_op = 'INSERT' then null else old_safe end,
     case when tg_op = 'DELETE' then null else new_safe end);
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function private.write_platform_audit_log() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'platform_profile','platform_staff','platform_services','platform_leads',
    'platform_subscription_plans','platform_subscriptions','platform_invoices',
    'platform_payment_transactions','platform_support_tickets','platform_settings'
  ] loop
    execute format('drop trigger if exists platform_audit_change on public.%I', t);
    execute format(
      'create trigger platform_audit_change after insert or update or delete on public.%I for each row execute function private.write_platform_audit_log()',
      t
    );
  end loop;
end $$;
