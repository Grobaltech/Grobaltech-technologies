do $$
begin
  if not exists(select 1 from vault.secrets where name='social-publisher-token-encryption-key') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32),'base64'),
      'social-publisher-token-encryption-key',
      'AES-256-GCM key for encrypting Social Publisher Facebook Page tokens'
    );
  end if;
end $$;

create or replace function public.get_social_token_encryption_key()
returns text
language sql
security definer
set search_path = ''
as $$
  select decrypted_secret
  from vault.decrypted_secrets
  where name='social-publisher-token-encryption-key'
  limit 1
$$;
revoke all on function public.get_social_token_encryption_key() from public, anon, authenticated;
grant execute on function public.get_social_token_encryption_key() to service_role;
