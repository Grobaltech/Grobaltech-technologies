# Platform email transport

The `platform-send-email` Supabase Edge Function is the trusted Resend transport for platform and Business Suite system mail.

## Actions and authorization

- `system`: active `platform_admins` super administrators only.
- `staff_invite`: active Business Suite workspace owner or active owner/admin/manager member only.
- Custom OTP delivery is intentionally not supported. Use Supabase Auth `signInWithOtp` and `verifyOtp`.

The function requires the caller's Supabase access token and keeps `RESEND_API_KEY` server-side. Set `SYSTEM_EMAIL_FROM` to an address on a verified Grobaltech sending domain and optionally set `SYSTEM_EMAIL_NAME`.

This function is not deployed and its required Resend secrets are not configured by this source change. Confirm the live `grobaltech_tenants.feature_key` value and `business_suite_members` status/role column names against the deployed schema before applying it.
