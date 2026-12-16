-- Store tenant EFRIS credentials through Supabase Vault, never as client-readable values.
begin;

alter table public.business_suite_efris_credentials
  rename column encrypted_payload to vault_secret_id;
alter table public.business_suite_efris_credentials
  alter column vault_secret_id type uuid using vault_secret_id::uuid;
alter table public.business_suite_efris_credentials
  alter column key_version set default 'supabase-vault-v1';

create or replace function public.business_suite_efris_store_credentials(
  p_tenant_id uuid,
  p_connection_id uuid,
  p_credentials jsonb
) returns uuid
language plpgsql
security definer
set search_path = public, vault, pg_temp
as $$
declare
  v_secret_id uuid;
  v_secret_text text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service role required';
  end if;
  if p_credentials is null or jsonb_typeof(p_credentials) <> 'object' or p_credentials = '{}'::jsonb then
    raise exception 'credentials payload must be a non-empty JSON object';
  end if;
  if not exists (
    select 1 from public.business_suite_efris_connections
    where tenant_id = p_tenant_id and id = p_connection_id
  ) then
    raise exception 'EFRIS connection not found for tenant';
  end if;

  v_secret_text := p_credentials::text;
  select vault_secret_id into v_secret_id
  from public.business_suite_efris_credentials
  where tenant_id = p_tenant_id and connection_id = p_connection_id
  for update;

  if v_secret_id is null then
    v_secret_id := vault.create_secret(
      v_secret_text,
      'business-suite-efris-' || p_tenant_id::text || '-' || p_connection_id::text,
      'Encrypted EFRIS credentials for one Business Suite tenant connection',
      null
    );
    insert into public.business_suite_efris_credentials(
      tenant_id, connection_id, vault_secret_id, key_version, rotated_at, updated_at
    ) values (
      p_tenant_id, p_connection_id, v_secret_id, 'supabase-vault-v1', now(), now()
    );
  else
    perform vault.update_secret(
      v_secret_id,
      v_secret_text,
      'business-suite-efris-' || p_tenant_id::text || '-' || p_connection_id::text,
      'Encrypted EFRIS credentials for one Business Suite tenant connection',
      null
    );
    update public.business_suite_efris_credentials
      set key_version = 'supabase-vault-v1', rotated_at = now(), updated_at = now()
      where tenant_id = p_tenant_id and connection_id = p_connection_id;
  end if;
  return v_secret_id;
end;
$$;

create or replace function public.business_suite_efris_read_credentials(
  p_tenant_id uuid,
  p_connection_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public, vault, pg_temp
as $$
declare
  v_secret_id uuid;
  v_secret_text text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service role required';
  end if;
  select vault_secret_id into v_secret_id
  from public.business_suite_efris_credentials
  where tenant_id = p_tenant_id and connection_id = p_connection_id;
  if v_secret_id is null then
    return null;
  end if;
  select decrypted_secret into v_secret_text
  from vault.decrypted_secrets
  where id = v_secret_id;
  if v_secret_text is null then
    raise exception 'EFRIS credential secret could not be decrypted';
  end if;
  return v_secret_text::jsonb;
end;
$$;

revoke all on function public.business_suite_efris_store_credentials(uuid,uuid,jsonb) from public, anon, authenticated;
revoke all on function public.business_suite_efris_read_credentials(uuid,uuid) from public, anon, authenticated;
grant execute on function public.business_suite_efris_store_credentials(uuid,uuid,jsonb) to service_role;
grant execute on function public.business_suite_efris_read_credentials(uuid,uuid) to service_role;

commit;