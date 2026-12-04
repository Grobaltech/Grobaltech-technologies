grant all privileges on table
  public.social_applications,
  public.social_workspaces,
  public.social_workspace_members,
  public.social_subscription_plans,
  public.social_subscriptions,
  public.social_connections,
  public.social_posts,
  public.social_publish_history,
  public.social_audit_logs,
  public.social_connection_secrets,
  public.social_oauth_states
to service_role;
grant usage, select on sequence public.social_audit_logs_id_seq to service_role;
