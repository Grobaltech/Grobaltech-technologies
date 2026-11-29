-- Cover the corporate operations foreign keys and narrow identity-sequence grants.
create index if not exists platform_profile_updated_by_idx
  on public.platform_profile (updated_by) where updated_by is not null;
create index if not exists platform_staff_invited_by_idx
  on public.platform_staff (invited_by) where invited_by is not null;
create index if not exists platform_leads_service_idx
  on public.platform_leads (service_id) where service_id is not null;
create index if not exists platform_leads_converted_school_idx
  on public.platform_leads (converted_school_id) where converted_school_id is not null;
create index if not exists platform_subscriptions_plan_idx
  on public.platform_subscriptions (plan_id);
create index if not exists platform_invoices_subscription_idx
  on public.platform_invoices (subscription_id) where subscription_id is not null;
create index if not exists platform_invoices_created_by_idx
  on public.platform_invoices (created_by) where created_by is not null;
create index if not exists platform_payments_invoice_idx
  on public.platform_payment_transactions (invoice_id) where invoice_id is not null;
create index if not exists platform_tickets_requester_idx
  on public.platform_support_tickets (requester_user_id) where requester_user_id is not null;
create index if not exists platform_tickets_assignee_idx
  on public.platform_support_tickets (assigned_to) where assigned_to is not null;
create index if not exists platform_audit_actor_idx
  on public.platform_audit_logs (actor_user_id) where actor_user_id is not null;
create index if not exists platform_audit_school_idx
  on public.platform_audit_logs (school_id) where school_id is not null;
create index if not exists platform_settings_updated_by_idx
  on public.platform_settings (updated_by) where updated_by is not null;

revoke all on all sequences in schema public from authenticated;
grant usage, select on sequence
  public.platform_audit_logs_id_seq,
  public.platform_support_tickets_ticket_number_seq
  to authenticated;
