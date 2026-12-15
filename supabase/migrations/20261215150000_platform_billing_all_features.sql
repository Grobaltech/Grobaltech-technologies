-- Generalise central platform billing from school-only to every Grobaltech feature.
-- Existing school_id columns are retained for backwards compatibility.
alter table public.platform_subscription_plans
  add column if not exists feature_key text;

alter table public.platform_subscriptions
  alter column school_id drop not null,
  add column if not exists tenant_id uuid references public.grobaltech_tenants(id) on delete restrict,
  add column if not exists feature_key text,
  add column if not exists subscribed_amount numeric(14,2),
  add column if not exists subscribed_currency_code text;

alter table public.platform_invoices
  alter column school_id drop not null,
  add column if not exists tenant_id uuid references public.grobaltech_tenants(id) on delete restrict,
  add column if not exists feature_key text;

alter table public.platform_payment_transactions
  add column if not exists tenant_id uuid references public.grobaltech_tenants(id) on delete restrict,
  add column if not exists feature_key text;

update public.platform_subscriptions set feature_key = 'school_management' where school_id is not null and feature_key is null;
update public.platform_invoices set feature_key = 'school_management' where school_id is not null and feature_key is null;
update public.platform_payment_transactions set feature_key = 'school_management' where school_id is not null and feature_key is null;
update public.platform_subscription_plans set feature_key = 'school_management' where feature_key is null;

create index if not exists platform_subscription_plans_feature_active_idx
  on public.platform_subscription_plans(feature_key, active);
create index if not exists platform_subscriptions_tenant_period_idx
  on public.platform_subscriptions(tenant_id, created_at desc);
create index if not exists platform_invoices_tenant_date_idx
  on public.platform_invoices(tenant_id, issued_at desc);
create index if not exists platform_payments_tenant_date_idx
  on public.platform_payment_transactions(tenant_id, created_at desc);
create unique index if not exists platform_subscriptions_one_live_per_tenant_idx
  on public.platform_subscriptions(tenant_id)
  where tenant_id is not null and status in ('trialing','active','past_due');

alter table public.platform_subscriptions
  add constraint platform_subscriptions_tenant_or_school_check
  check (tenant_id is not null or school_id is not null) not valid;
alter table public.platform_invoices
  add constraint platform_invoices_tenant_or_school_check
  check (tenant_id is not null or school_id is not null) not valid;

create or replace function public.platform_activate_tenant_subscription(
  p_application_id uuid,
  p_plan_id uuid,
  p_billing_interval text,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_payment_transaction_id uuid default null
)
returns table(tenant_id uuid, subscription_id uuid)
language plpgsql
security definer
set search_path = public, private, auth
as $$
declare
  v_app public.grobaltech_applications%rowtype;
  v_tenant public.grobaltech_tenants%rowtype;
  v_plan public.platform_subscription_plans%rowtype;
  v_payment public.platform_payment_transactions%rowtype;
  v_subscription_id uuid;
begin
  if coalesce(auth.role(),'') <> 'service_role' and not exists (
    select 1 from public.platform_admins pa
    where pa.user_id = auth.uid() and pa.active = true
  ) then raise exception 'Platform administrator access is required.' using errcode = '42501'; end if;

  if p_billing_interval not in ('monthly','quarterly','annually','one_time') then
    raise exception 'Unsupported billing interval.';
  end if;
  if p_period_start is null or (p_billing_interval <> 'one_time' and (p_period_end is null or p_period_end <= p_period_start)) then
    raise exception 'A valid billing period is required.';
  end if;

  select * into v_app from public.grobaltech_applications
  where id = p_application_id for update;
  if not found then raise exception 'Feature application was not found.'; end if;
  if v_app.status <> 'approved' then raise exception 'Only approved applications can be activated.'; end if;

  select * into v_tenant from public.grobaltech_tenants
  where application_id = p_application_id for update;
  if not found then raise exception 'Provision the tenant before activating its subscription.'; end if;
  if v_tenant.status in ('suspended','closed') then raise exception 'This tenant is not eligible for activation.'; end if;

  select * into v_plan from public.platform_subscription_plans
  where id = p_plan_id and active = true for share;
  if not found then raise exception 'An active subscription plan is required.'; end if;
  if v_plan.feature_key is not null and v_plan.feature_key <> v_tenant.feature_key then
    raise exception 'The selected plan does not apply to this platform feature.';
  end if;
  if v_plan.billing_interval <> p_billing_interval then
    raise exception 'The selected billing interval does not match the subscription plan.';
  end if;

  if p_payment_transaction_id is not null then
    select * into v_payment from public.platform_payment_transactions
      where id = p_payment_transaction_id for update;
    if not found or v_payment.status <> 'succeeded' or v_payment.tenant_id <> v_tenant.id
      or v_payment.feature_key <> v_tenant.feature_key or v_payment.currency_code <> v_plan.currency_code then
      raise exception 'The supplied payment is not a successful payment for this tenant and feature.';
    end if;
  elsif v_plan.amount > 0 and coalesce(v_plan.trial_days,0) = 0 then
    raise exception 'A successful payment transaction is required before activating this paid plan.';
  end if;

  select id into v_subscription_id from public.platform_subscriptions
  where platform_subscriptions.tenant_id = v_tenant.id
    and status in ('trialing','active','past_due')
  limit 1;
  if v_subscription_id is not null then
    raise exception 'This tenant already has a live subscription.';
  end if;

  insert into public.platform_subscriptions
    (tenant_id, feature_key, plan_id, status, starts_at, current_period_start,
     current_period_end, trial_ends_at, subscribed_amount, subscribed_currency_code, metadata)
  values
    (v_tenant.id, v_tenant.feature_key, v_plan.id,
     case when coalesce(v_plan.trial_days,0) > 0 then 'trialing'::public.platform_subscription_status else 'active'::public.platform_subscription_status end,
     p_period_start, p_period_start, p_period_end,
     case when coalesce(v_plan.trial_days,0) > 0 then p_period_start + make_interval(days => v_plan.trial_days) else null end,
     v_plan.amount, v_plan.currency_code,
     jsonb_build_object('locked_amount',v_plan.amount,'locked_currency',v_plan.currency_code,'billing_interval',p_billing_interval,'payment_transaction_id',p_payment_transaction_id))
  returning id into v_subscription_id;

  update public.grobaltech_tenants set status = 'active', updated_at = now()
  where id = v_tenant.id;
  return query select v_tenant.id, v_subscription_id;
end;
$$;

create or replace function public.platform_reject_feature_application(p_application_id uuid, p_reason text)
returns boolean
language plpgsql
security definer
set search_path = public, private, auth
as $$
begin
  if not exists (select 1 from public.platform_admins pa where pa.user_id = auth.uid() and pa.active = true) then
    raise exception 'Platform administrator access is required.' using errcode = '42501';
  end if;
  if nullif(trim(p_reason),'') is null then raise exception 'A rejection reason is required.'; end if;
  update public.grobaltech_applications
    set status = 'rejected',
        details = coalesce(details,'{}'::jsonb) || jsonb_build_object('rejection_reason',trim(p_reason)),
        updated_at = now()
  where id = p_application_id and status in ('pending','under_review');
  if not found then raise exception 'Application not found or cannot be rejected.'; end if;
  return true;
end;
$$;

create or replace function public.platform_close_tenant(p_tenant_id uuid, p_confirmation_slug text)
returns table(tenant_id uuid)
language plpgsql
security definer
set search_path = public, private, auth
as $$
declare v_tenant public.grobaltech_tenants%rowtype;
begin
  if not exists (select 1 from public.platform_admins pa where pa.user_id = auth.uid() and pa.active = true and pa.role = 'super_admin') then
    raise exception 'Only a Grobaltech Super Admin can close a tenant.' using errcode = '42501';
  end if;
  select * into v_tenant from public.grobaltech_tenants where id = p_tenant_id for update;
  if not found then raise exception 'Tenant not found.'; end if;
  if p_confirmation_slug <> v_tenant.slug then raise exception 'Tenant slug confirmation does not match.'; end if;
  update public.grobaltech_tenants set status = 'closed', updated_at = now() where id = v_tenant.id;
  update public.platform_subscriptions set status = 'cancelled', cancelled_at = now(), updated_at = now()
    where platform_subscriptions.tenant_id = v_tenant.id and status in ('trialing','active','past_due');
  update public.grobaltech_applications set status = 'cancelled', updated_at = now()
    where id = v_tenant.application_id and status <> 'cancelled';
  return query select v_tenant.id;
end;
$$;

revoke all on function public.platform_activate_tenant_subscription(uuid,uuid,text,timestamptz,timestamptz,uuid) from public;
revoke all on function public.platform_reject_feature_application(uuid,text) from public;
revoke all on function public.platform_close_tenant(uuid,text) from public;
grant execute on function public.platform_activate_tenant_subscription(uuid,uuid,text,timestamptz,timestamptz,uuid) to authenticated, service_role;
grant execute on function public.platform_reject_feature_application(uuid,text) to authenticated;
grant execute on function public.platform_close_tenant(uuid,text) to authenticated;
